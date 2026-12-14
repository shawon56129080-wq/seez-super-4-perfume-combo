import { createFileRoute } from "@tanstack/react-router";
import { mediaNameSchema } from "@/lib/site-content";

export const Route = createFileRoute("/api/site-video/$name")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const parsed = mediaNameSchema.safeParse(params.name);
        if (!parsed.success || !/\.(mp4|webm)$/.test(parsed.data))
          return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: video } = await supabaseAdmin
          .from("site_videos")
          .select("id")
          .eq("file_path", parsed.data)
          .eq("published", true)
          .limit(1);
        if (!video?.length) return new Response("Not found", { status: 404 });
        const { data, error } = await supabaseAdmin.storage
          .from("site-videos")
          .createSignedUrl(parsed.data, 300);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(null, {
          status: 302,
          headers: { Location: data.signedUrl, "Cache-Control": "no-store" },
        });
      },
    },
  },
});
