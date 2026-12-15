import { createFileRoute } from "@tanstack/react-router";
import { serveSiteVideoThumbnail } from "@/lib/site-video.server";

export const Route = createFileRoute("/api/site-video-thumbnail/$name")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        return serveSiteVideoThumbnail(params.name, request, {
          isPublished: async (name) => {
            const { data, error } = await supabaseAdmin
              .from("site_videos")
              .select("id")
              .eq("thumbnail_path", name)
              .eq("published", true)
              .limit(1);
            return !error && Boolean(data?.length);
          },
          open: async (name) => {
            const { data, error } = await supabaseAdmin.storage.from("site-images").download(name);
            return error || !data
              ? null
              : new Response(data, { headers: { "Content-Type": "image/jpeg" } });
          },
        });
      },
    },
  },
});
