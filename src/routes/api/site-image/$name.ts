import { createFileRoute } from "@tanstack/react-router";
import { mediaNameSchema } from "@/lib/site-content";
import { readSiteSettings } from "@/lib/site.server";

export const Route = createFileRoute("/api/site-image/$name")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params }) => {
        const parsed = mediaNameSchema.safeParse(params.name);
        if (!parsed.success || !/\.(jpg|png|webp)$/.test(parsed.data))
          return new Response("Not found", { status: 404 });
        const settings = await readSiteSettings();
        const { gallery = [], ...slots } = settings.images;
        let active = Object.values(slots).includes(parsed.data) || gallery.includes(parsed.data);
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        if (!active) {
          const { data } = await supabaseAdmin
            .from("products")
            .select("id")
            .eq("image_path", parsed.data)
            .eq("published", true)
            .limit(1);
          active = Boolean(data?.length);
        }
        if (!active && parsed.data.startsWith("review-")) {
          const { data } = await supabaseAdmin
            .from("reviews")
            .select("id")
            .or(`media_path.eq.${parsed.data},thumbnail_path.eq.${parsed.data}`)
            .limit(1);
          active = Boolean(data?.length);
        }
        if (!active) return new Response("Not found", { status: 404 });
        const { data, error } = await supabaseAdmin.storage
          .from("site-images")
          .download(parsed.data);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(data, {
          headers: {
            "Content-Type": data.type,
            "Cache-Control": "public, max-age=60",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
