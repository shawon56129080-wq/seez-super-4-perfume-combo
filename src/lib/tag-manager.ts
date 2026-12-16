import { canTrack, onConsentChange } from "./consent";

const SCRIPT_ID = "google-tag-manager";
const CONTAINER_ID = "GTM-WRMQWLGZ";
const CONTAINER_URL = `https://www.googletagmanager.com/gtm.js?id=${CONTAINER_ID}`;

type TagManagerWindow = Window & { dataLayer?: Array<Record<string, unknown>> };

async function ensureTagManager(): Promise<boolean> {
  if (!(await canTrack("advertising")) || !(await canTrack("advertising"))) return false;
  if (document.getElementById(SCRIPT_ID)) return true;

  const w = window as TagManagerWindow;
  const layer = (w.dataLayer ??= []);
  if (!layer.some((entry) => entry["event"] === "gtm.js")) {
    layer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  }

  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = CONTAINER_URL;
  document.head.appendChild(script);
  return true;
}

export function startTagManager() {
  let stopped = false;
  async function sync() {
    if (!(await canTrack("advertising"))) return;
    if (!stopped) await ensureTagManager();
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
