/** Rules for the admin order list: what can go to the courier, bulk picks, colours and age. */
import type { OrderStatus } from "./site";

export type AdminOrder = {
  id: string;
  status: string;
  created_at: string;
  courier_consignment_id: string | null;
  courier_status: string | null;
};

/** An order can go to the courier once: not cancelled, not booked and not mid-booking. */
export function isCancelledStatus(status: string): boolean {
  const normalized = status.trim().toLocaleLowerCase();
  return normalized === "cancelled" || normalized === "বাতিল";
}

export function canSendToCourier(order: AdminOrder): boolean {
  return (
    !isCancelledStatus(order.status) &&
    !order.courier_consignment_id &&
    order.courier_status !== "sending"
  );
}

export const BULK_PICK_SIZES = [10, 20, 30] as const;

/** The first `count` orders, in list order, that can still go to the courier. */
export function pickForCourier(orders: readonly AdminOrder[], count: number): string[] {
  return orders
    .filter(canSendToCourier)
    .slice(0, Math.max(0, count))
    .map((order) => order.id);
}

export function filterOrders<
  T extends {
    id: string;
    customer_name: string;
    phone: string;
    address: string;
    status: string;
    courier_consignment_id: string | null;
    courier_tracking_code: string | null;
  },
>(orders: readonly T[], search: string, status: string | null): T[] {
  const query = search.trim().toLocaleLowerCase();
  return orders.filter((order) => {
    if (status && order.status !== status) return false;
    if (!query) return true;
    return [
      order.customer_name,
      order.phone,
      order.id,
      order.status,
      order.address,
      order.courier_consignment_id ?? "",
      order.courier_tracking_code ?? "",
    ].some((value) => value.toLocaleLowerCase().includes(query));
  });
}

export function selectVisibleOrders(
  visibleIds: readonly string[],
  selectedIds: readonly string[],
  action: "all" | "invert" | "first",
  count = visibleIds.length,
): string[] {
  const selected = new Set(selectedIds);
  if (action === "all") {
    for (const id of visibleIds) selected.add(id);
  } else if (action === "invert") {
    for (const id of visibleIds) {
      if (selected.has(id)) selected.delete(id);
      else selected.add(id);
    }
  } else {
    for (const id of visibleIds) selected.delete(id);
    for (const id of visibleIds.slice(0, Math.max(0, count))) selected.add(id);
  }
  return [...selected];
}

/** Orders older than this many days are removed for good by the nightly clean-up. */
export const ORDER_KEEP_DAYS = 3;

/** One colour per order status, as full class names so Tailwind keeps them. */
export const ORDER_STATUS_TONES: Record<OrderStatus, string> = {
  new: "border-status-new text-status-new bg-status-new/10",
  confirmed: "border-status-confirmed text-status-confirmed bg-status-confirmed/10",
  shipped: "border-status-shipped text-status-shipped bg-status-shipped/10",
  delivered: "border-status-delivered text-status-delivered bg-status-delivered/10",
  cancelled: "border-status-cancelled text-status-cancelled bg-status-cancelled/10",
};

export const ORDER_STATUS_EDGES: Record<OrderStatus, string> = {
  new: "border-l-status-new",
  confirmed: "border-l-status-confirmed",
  shipped: "border-l-status-shipped",
  delivered: "border-l-status-delivered",
  cancelled: "border-l-status-cancelled",
};
