import {
  buildCourierParcel,
  parseCourierBooking,
  type CourierBooking,
  type CourierOrder,
} from "./courier";

const STEADFAST_URL = "https://portal.packzy.com/api/v1/create_order";

export type CourierResult =
  | ({ ok: true } & CourierBooking)
  /** rejected: Steadfast said no, nothing was booked. unknown: no clear answer, a parcel may exist. */
  | { ok: false; reason: "not_configured" | "rejected" | "unknown" };

export function courierConfigured(): boolean {
  return Boolean(process.env["STEADFAST_API_KEY"] && process.env["STEADFAST_SECRET_KEY"]);
}

export async function bookSteadfastParcel(order: CourierOrder): Promise<CourierResult> {
  const apiKey = process.env["STEADFAST_API_KEY"];
  const secretKey = process.env["STEADFAST_SECRET_KEY"];
  if (!apiKey || !secretKey) return { ok: false, reason: "not_configured" };

  let response: Response;
  try {
    response = await fetch(STEADFAST_URL, {
      method: "POST",
      headers: {
        "Api-Key": apiKey,
        "Secret-Key": secretKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(buildCourierParcel(order)),
      signal: AbortSignal.timeout(15000),
    });
  } catch (error) {
    console.error("Steadfast request failed", error instanceof Error ? error.message : error);
    return { ok: false, reason: "unknown" };
  }

  const text = await response.text();
  let body: unknown = null;
  try {
    body = JSON.parse(text);
  } catch {
    body = null;
  }
  const booking = parseCourierBooking(body);
  if (response.ok && booking) return { ok: true, ...booking };
  console.error(`Steadfast booking failed [${response.status}]: ${text.slice(0, 500)}`);
  // A clear refusal (bad keys, invalid data, duplicate invoice) books nothing; anything else is unclear.
  const refused = response.status >= 400 && response.status < 500;
  return { ok: false, reason: refused || (response.ok && body !== null) ? "rejected" : "unknown" };
}
