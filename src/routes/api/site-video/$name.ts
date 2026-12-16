import { createFileRoute } from "@tanstack/react-router";
import { serveSiteVideo } from "@/lib/site-video.server";

export const Route = createFileRoute("/api/site-video/$name")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        return serveSiteVideo(params.name, request, {
          isPublished: async (name) => {
            const { data, error } = name.startsWith("review-")
              ? await supabaseAdmin
                  .from("reviews")
                  .select("id")
                  .eq("kind", "video")
                  .eq("media_path", name)
                  .limit(1)
              : await supabaseAdmin
                  .from("site_videos")
                  .select("id")
                  .eq("file_path", name)
                  .eq("published", true)
                  .limit(1);
            return !error && Boolean(data?.length);
          },
          open: async (name, incoming) => {
            const { data, error } = await supabaseAdmin.storage
              .from("site-videos")
              .createSignedUrl(name, 30);
            if (error || !data) return null;
            const headers = new Headers();
            const range = incoming.headers.get("Range");
            if (range) headers.set("Range", range);
            return fetch(data.signedUrl, { headers, signal: incoming.signal });
          },
        });
      },
    },
  },
});
