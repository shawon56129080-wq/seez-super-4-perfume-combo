/** Steadfast Courier booking rules shared by the admin screen and the server. */

export type CourierOrder = {
  id: string;
  customer_name: string;
  phone: string;
  address: string;
  quantity: number;
  total_taka: number;
};

export type CourierBooking = { consignmentId: string; trackingCode: string };

/** The reference Steadfast shows for a parcel; matches the short order number in the admin panel. */
export function courierInvoice(orderId: string): string {
  return `SEEZ-${orderId.slice(0, 8).toUpperCase()}`;
}

/** The parcel Steadfast is asked to collect: cash on delivery is exactly the stored order total. */
export function buildCourierParcel(order: CourierOrder) {
  return {
    invoice: courierInvoice(order.id),
    recipient_name: order.customer_name.slice(0, 100),
    recipient_phone: order.phone,
    recipient_address: order.address.slice(0, 250),
    cod_amount: order.total_taka,
    item_description: `SEEZ Super 4 Combo x ${order.quantity}`,
  };
}

/** Reads Steadfast's answer; null unless it confirms a created parcel with its ID. */
export function parseCourierBooking(body: unknown): CourierBooking | null {
  if (typeof body !== "object" || body === null) return null;
  const record = body as Record<string, unknown>;
  if (Number(record["status"]) !== 200) return null;
  const consignment = record["consignment"];
  if (typeof consignment !== "object" || consignment === null) return null;
  const details = consignment as Record<string, unknown>;
  const id = details["consignment_id"];
  if (typeof id !== "number" && typeof id !== "string") return null;
  const consignmentId = String(id).trim();
  if (!consignmentId) return null;
  const code = details["tracking_code"];
  return { consignmentId, trackingCode: typeof code === "string" ? code.trim() : "" };
}

export function courierTrackingUrl(trackingCode: string): string {
  return `https://steadfast.com.bd/t/${encodeURIComponent(trackingCode)}`;
}

/** Steadfast's balance answer; only a working key pair gets one. */
export function isBalanceAnswer(body: unknown): boolean {
  if (typeof body !== "object" || body === null) return false;
  const record = body as Record<string, unknown>;
  return Number(record["status"]) === 200 && "current_balance" in record;
}
