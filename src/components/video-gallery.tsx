import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { useRef, useState } from "react";
import { Lightbox, VIDEO_FRAME_CLASS } from "@/components/media-lightbox";
import { Button } from "@/components/ui/button";

type Video = { id: string; title: string; file_path: string; thumbnail_path: string };

export function VideoGallery({ videos }: { videos: Video[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Video | null>(null);
  function move(direction: number) {
    const el = track.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * el.clientWidth, behavior: reduced ? "instant" : "smooth" });
  }
  return (
    <div className="dark">
      <h2 className="text-center font-display text-3xl font-bold">ভিডিও</h2>
      {videos.length > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <Button variant="outline" size="icon" aria-label="আগের ভিডিও" onClick={() => move(-1)}>
            <ChevronLeft />
          </Button>
          <p className="text-sm text-muted-foreground">সোয়াইপ করে ভিডিও দেখুন</p>
          <Button variant="outline" size="icon" aria-label="পরের ভিডিও" onClick={() => move(1)}>
            <ChevronRight />
          </Button>
        </div>
      )}
      <div
        ref={track}
        data-testid="video-gallery"
        className="mx-auto mt-6 flex max-w-3xl snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-3 [scrollbar-width:none]"
      >
        {videos.map((v) => (
          <article
            key={v.id}
            className="w-[min(65vw,220px)] shrink-0 snap-start rounded-2xl border border-border bg-card p-2 text-card-foreground"
          >
            <div className="relative aspect-[9/16] overflow-hidden rounded-xl bg-background">
              <button
                type="button"
                aria-label={`${v.title} ভিডিও চালান`}
                onClick={() => setOpen(v)}
                className="relative flex size-full items-center justify-center"
              >
                {v.thumbnail_path && (
                  <img
                    src={`/api/site-video-thumbnail/${v.thumbnail_path}`}
                    alt={v.title}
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
            </div>
            <h3 className="truncate px-1 pt-3 pb-1 text-center text-sm font-semibold">{v.title}</h3>
          </article>
        ))}
      </div>
      {open && (
        <Lightbox title={open.title} onClose={() => setOpen(null)}>
          <div className={VIDEO_FRAME_CLASS}>
            <video
              controls
              autoPlay
              playsInline
              preload="auto"
              src={`/api/site-video/${open.file_path}`}
              {...(open.thumbnail_path
                ? { poster: `/api/site-video-thumbnail/${open.thumbnail_path}` }
                : {})}
              className="size-full object-contain"
            />
          </div>
          <p className="text-center text-sm font-semibold text-white">{open.title}</p>
        </Lightbox>
      )}
    </div>
  );
}
