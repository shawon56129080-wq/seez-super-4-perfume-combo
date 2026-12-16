import { createFileRoute } from "@tanstack/react-router";
import { serveSiteVideo } from "@/lib/site-video.server";

export const Route = createFileRoute("/api/site-video/$name")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        // Signing starts alongside the publication check to cut the wait before the first frame;
        // the link is used only after that check passes and never leaves the server.
        let signed: ReturnType<ReturnType<typeof supabaseAdmin.storage.from>["createSignedUrl"]>;
        return serveSiteVideo(params.name, request, {
          isPublished: async (name) => {
            signed = supabaseAdmin.storage.from("site-videos").createSignedUrl(name, 30);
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
          open: async (_name, incoming) => {
            const { data, error } = await signed;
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
