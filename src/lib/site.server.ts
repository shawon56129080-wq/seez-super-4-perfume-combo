import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { parseImages, type SiteSettings } from "./site";

import { parseContent } from "./site-content";

/** Reads the public site settings row. Throws when it cannot be read. */
export function createPublicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured");

  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      // Opaque sb_ keys are not JWTs: send only apikey, not the default Authorization bearer.
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export async function readSiteSettings(): Promise<SiteSettings> {
  const client = createPublicClient();
  const { data, error } = await client
    .from("site_settings")
    .select("price_taka, images, content, pixel_id")
    .eq("id", true)
    .single();
  if (error) throw new Error(`site settings read failed: ${error.message}`);
  return {
    priceTaka: data.price_taka,
    images: parseImages(data.images),
    content: parseContent(data.content),
    pixelId: data.pixel_id,
  };
}
