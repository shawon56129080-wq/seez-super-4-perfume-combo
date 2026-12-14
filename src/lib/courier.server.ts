import {
  buildCourierParcel,
  isBalanceAnswer,
  parseCourierBooking,
  type CourierBooking,
  type CourierOrder,
} from "./courier";

const STEADFAST_URL = "https://portal.packzy.com/api/v1/create_order";
const STEADFAST_BALANCE_URL = "https://portal.packzy.com/api/v1/get_balance";

export type CourierResult =
  | ({ ok: true } & CourierBooking)
  /** rejected: Steadfast said no, nothing was booked. unknown: no clear answer, a parcel may exist. */
  | { ok: false; reason: "not_configured" | "rejected" | "unknown" };

export type CourierKeys = { apiKey: string; secretKey: string };

/** Keys the owner saved in the admin panel, else project secrets. Never sent to the browser. */
export async function courierKeys(): Promise<CourierKeys | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("courier_settings")
    .select("api_key, secret_key")
    .eq("id", true)
    .maybeSingle();
  if (error) console.error("courier keys not read", error.message);
  if (data?.api_key && data.secret_key) return { apiKey: data.api_key, secretKey: data.secret_key };
  const apiKey = process.env["STEADFAST_API_KEY"];
  const secretKey = process.env["STEADFAST_SECRET_KEY"];
  return apiKey && secretKey ? { apiKey, secretKey } : null;
}

export async function courierConfigured(): Promise<boolean> {
  return (await courierKeys()) !== null;
}

/** Asks Steadfast for the account balance: a harmless call that proves the keys work. */
export async function checkSteadfastKeys(keys: CourierKeys): Promise<"ok" | "refused" | "unknown"> {
  try {
    const response = await fetch(STEADFAST_BALANCE_URL, {
      headers: { "Api-Key": keys.apiKey, "Secret-Key": keys.secretKey, Accept: "application/json" },
      signal: AbortSignal.timeout(15000),
    });
    const text = await response.text();
    let body: unknown = null;
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
    if (response.ok && isBalanceAnswer(body)) return "ok";
    console.error(`Steadfast key check failed [${response.status}]: ${text.slice(0, 300)}`);
    return response.status >= 500 ? "unknown" : "refused";
  } catch (error) {
    console.error("Steadfast key check failed", error instanceof Error ? error.message : error);
    return "unknown";
  }
}

export async function bookSteadfastParcel(order: CourierOrder): Promise<CourierResult> {
  const keys = await courierKeys();
  if (!keys) return { ok: false, reason: "not_configured" };
  const { apiKey, secretKey } = keys;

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
