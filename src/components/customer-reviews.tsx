import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { reviewEmbedUrl, type Review } from "@/lib/reviews";

const tabClass =
  "h-10 rounded-full px-5 text-sm font-semibold text-muted-foreground data-[state=active]:bg-brand data-[state=active]:text-brand-foreground";

/** Photo and video reviews in two tabs, each a sideways swipe row. Media loads only when needed. */
export function CustomerReviews({ reviews }: { reviews: Review[] }) {
  const photos = reviews.filter((r) => r.kind === "photo" && r.media_path);
  const videos = reviews.filter(
    (r) => r.kind === "video" && (r.media_path || reviewEmbedUrl(r.video_url)),
  );
  if (photos.length === 0 && videos.length === 0) return null;
  return (
    <div className="dark" data-testid="customer-reviews">
      <p className="text-center text-xs font-semibold tracking-[0.28em] text-muted-foreground uppercase">
        Real Customers
      </p>
      <h2 className="mt-3 text-center font-display text-3xl font-bold md:text-4xl">
        Customer <span className="text-brand">Reviews</span>
      </h2>
      <Tabs defaultValue={photos.length > 0 ? "photo" : "video"} className="mt-6">
        <div className="flex justify-center">
          <TabsList className="h-auto gap-1 rounded-full border border-border bg-card p-1">
            {photos.length > 0 && (
              <TabsTrigger value="photo" className={tabClass}>
                Photo Reviews
              </TabsTrigger>
            )}
            {videos.length > 0 && (
              <TabsTrigger value="video" className={tabClass}>
                Video Reviews
              </TabsTrigger>
            )}
          </TabsList>
        </div>
        {photos.length > 0 && (
          <TabsContent value="photo" className="mt-6">
            <Slider label="ছবি" testId="photo-reviews" many={photos.length > 1}>
              {photos.map((r) => (
                <figure
                  key={r.id}
                  className="w-[min(72vw,260px)] shrink-0 snap-start rounded-2xl border border-border bg-card p-2 text-card-foreground"
                >
                  <img
                    src={`/api/site-image/${r.media_path}`}
                    alt={r.customer_name ? `${r.customer_name}-এর রিভিউ` : "গ্রাহকের রিভিউ"}
                    loading="lazy"
                    width={520}
                    height={650}
                    className="aspect-[4/5] w-full rounded-xl bg-background object-cover"
                  />
                  {(r.caption || r.customer_name) && (
                    <figcaption className="px-2 pt-3 pb-2">
                      {r.caption && (
                        <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
                          {r.caption}
                        </p>
                      )}
                      {r.customer_name && (
                        <p className="mt-2 text-sm font-semibold text-brand">— {r.customer_name}</p>
                      )}
                    </figcaption>
                  )}
                </figure>
              ))}
            </Slider>
          </TabsContent>
        )}
        {videos.length > 0 && (
          <TabsContent value="video" className="mt-6">
            <VideoReviews videos={videos} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

function VideoReviews({ videos }: { videos: Review[] }) {
  const [playing, setPlaying] = useState<string | null>(null);
  return (
    <Slider label="ভিডিও" testId="video-reviews" many={videos.length > 1}>
      {videos.map((r) => {
        const embed = r.media_path ? null : reviewEmbedUrl(r.video_url);
        const label = r.caption || r.customer_name || "গ্রাহকের ভিডিও রিভিউ";
        return (
          <article
            key={r.id}
            className="w-[min(65vw,220px)] shrink-0 snap-start rounded-2xl border border-border bg-card p-2 text-card-foreground"
          >
            <div className="relative aspect-[9/16] overflow-hidden rounded-xl bg-background">
              {playing !== r.id ? (
                <button
                  type="button"
                  aria-label={`${label} চালান`}
                  onClick={() => setPlaying(r.id)}
                  className="relative flex size-full items-center justify-center"
                >
                  {r.thumbnail_path && (
                    <img
                      src={`/api/site-image/${r.thumbnail_path}`}
                      alt=""
                      loading="lazy"
                      width={540}
                      height={960}
                      className="absolute inset-0 size-full object-cover"
                    />
                  )}
                  <span className="relative flex size-14 items-center justify-center rounded-full border border-brand/60 bg-background/75 text-brand">
                    <Play className="size-6" />
                  </span>
                </button>
              ) : embed ? (
                <iframe
                  src={embed}
                  title={label}
                  allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="size-full border-0"
                />
              ) : (
                <video
                  controls
                  autoPlay
                  preload="none"
                  playsInline
                  src={`/api/site-video/${r.media_path}`}
                  {...(r.thumbnail_path ? { poster: `/api/site-image/${r.thumbnail_path}` } : {})}
                  className="size-full object-contain"
                />
              )}
            </div>
            {(r.caption || r.customer_name) && (
              <div className="px-1 pt-3 pb-1 text-center">
                {r.caption && <h3 className="truncate text-sm font-semibold">{r.caption}</h3>}
                {r.customer_name && <p className="truncate text-xs text-brand">{r.customer_name}</p>}
              </div>
            )}
          </article>
        );
      })}
    </Slider>
  );
}

function Slider({
  label,
  testId,
  many,
  children,
}: {
  label: string;
  testId: string;
  many: boolean;
  children: ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null);
  function move(direction: number) {
    const el = track.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: direction * el.clientWidth * 0.8,
      behavior: reduced ? "instant" : "smooth",
    });
  }
  const arrow =
    "flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground hover:border-brand hover:text-brand";
  return (
    <div>
      <div
        ref={track}
        data-testid={testId}
        className="mx-auto flex max-w-3xl snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:none]"
      >
        {children}
      </div>
      {many && (
        <div className="mt-3 flex items-center justify-center gap-3">
          <button type="button" aria-label={`আগের ${label}`} onClick={() => move(-1)} className={arrow}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <p className="text-sm text-muted-foreground">সোয়াইপ করে দেখুন</p>
          <button type="button" aria-label={`পরের ${label}`} onClick={() => move(1)} className={arrow}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
