import { mediaNameSchema } from "./site-content";

type VideoAccess = {
  isPublished: (name: string) => Promise<boolean>;
  open: (name: string, request: Request) => Promise<Response | null>;
};

/** Check publication on every request; never disclose a reusable storage URL. */
export async function serveSiteVideo(name: string, request: Request, access: VideoAccess) {
  return servePublishedMedia(name, request, access, /\.(mp4|webm)$/);
}

export async function serveSiteVideoThumbnail(name: string, request: Request, access: VideoAccess) {
  return servePublishedMedia(name, request, access, /^video-.*\.jpg$/);
}

async function servePublishedMedia(
  name: string,
  request: Request,
  access: VideoAccess,
  extension: RegExp,
) {
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  const notFound = () => new Response("Not found", { status: 404, headers });
  const parsed = mediaNameSchema.safeParse(name);
  if (!parsed.success || !extension.test(parsed.data)) return notFound();
  if (!(await access.isPublished(parsed.data))) return notFound();
  const upstream = await access.open(parsed.data, request);
  if (!upstream || ![200, 206, 416].includes(upstream.status)) return notFound();
  const responseHeaders = new Headers(headers);
  for (const key of ["Content-Type", "Content-Length", "Content-Range", "Accept-Ranges"]) {
    const value = upstream.headers.get(key);
    if (value) responseHeaders.set(key, value);
  }
  // Tell players they may jump ahead without downloading everything in between.
  if (upstream.status !== 416) responseHeaders.set("Accept-Ranges", "bytes");
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}
