import { canTrack, onConsentChange } from "./consent";
type PixelFunction = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: PixelFunction;
  loaded?: boolean;
  version?: string;
};
function globals() {
  return window as unknown as { fbq?: PixelFunction; _fbq?: PixelFunction };
}
let activeId = "";
let sentPage = "";
const sentOrders = new Set<string>();
export function validPixelId(id: string) {
  return /^\d{5,30}$/.test(id);
}
async function ensurePixel(id: string) {
  if (!validPixelId(id) || !(await canTrack("advertising"))) return false;
  if (!(await canTrack("advertising"))) return false;
  const w = globals();
  if (!w.fbq) {
    const fbq = ((...args: unknown[]) => {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, args);
      else fbq.queue.push(args);
    }) as PixelFunction;
    fbq.queue = [];
    fbq.push = fbq;
    fbq.loaded = true;
    fbq.version = "2.0";
    w.fbq = fbq;
    w._fbq = fbq;
    const script = document.createElement("script");
    script.defer = true;
    script.src = "https://connect.facebook.net/en_US/fbevents.js";
    document.head.appendChild(script);
  }
  if (activeId !== id) {
    w.fbq("init", id, {}, { agent: "lovable" });
    activeId = id;
  }
  w.fbq("consent", "grant");
  return true;
}
export function startPixel(id: string) {
  let stopped = false;
  async function sync() {
    if (!(await canTrack("advertising"))) {
      globals().fbq?.("consent", "revoke");
      return;
    }
    if (stopped || !(await ensurePixel(id))) return;
    if (sentPage !== id) {
      globals().fbq?.("trackSingle", id, "PageView");
      sentPage = id;
    }
  }
  void sync();
  const off = onConsentChange(() => {
    void sync();
  });
  return () => {
    stopped = true;
    off();
  };
}
export async function trackPurchase(pixelId: string, eventId: string, value: number) {
  if (sentOrders.has(eventId) || !(await ensurePixel(pixelId))) return;
  globals().fbq?.(
    "trackSingle",
    pixelId,
    "Purchase",
    { value, currency: "BDT" },
    { eventID: eventId },
  );
  sentOrders.add(eventId);
}
