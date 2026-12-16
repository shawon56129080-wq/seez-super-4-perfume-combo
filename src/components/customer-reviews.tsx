import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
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
            <PhotoReviews photos={photos} />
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

const cardClass =
  "group relative block aspect-[9/16] w-[min(60vw,220px)] shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card text-left text-card-foreground hover:border-brand focus-visible:border-brand focus-visible:outline-hidden";

/** The whole picture stays visible inside the 9:16 frame; a soft copy of it fills the spare room. */
function FramedImage({ src, alt }: { src: string; alt: string }) {
  return (
    <>
      <img
        src={src}
        alt=""
        aria-hidden="true"
        loading="lazy"
        width={540}
        height={960}
        className="absolute inset-0 size-full scale-110 object-cover opacity-50 blur-xl"
      />
      <img
        src={src}
        alt={alt}
        loading="lazy"
        width={540}
        height={960}
        className="absolute inset-0 size-full object-contain"
      />
    </>
  );
}

function CardText({ review }: { review: Review }) {
  if (!review.caption && !review.customer_name) return null;
  return (
    <span className="absolute inset-x-0 bottom-0 block bg-linear-to-t from-black/90 via-black/60 to-transparent px-3 pt-10 pb-3">
      {review.caption && (
        <span className="line-clamp-2 text-sm leading-snug text-white">{review.caption}</span>
      )}
      {review.customer_name && (
        <span className="mt-1 block truncate text-xs font-semibold text-brand">
          — {review.customer_name}
        </span>
      )}
    </span>
  );
}

function Lightbox({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/90" />
        <DialogPrimitive.Content
          data-testid="review-lightbox"
          aria-describedby={undefined}
          className="dark fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 p-4 text-foreground focus:outline-hidden"
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
          <DialogPrimitive.Close
            aria-label="বন্ধ করুন"
            className="absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-full border border-brand/60 bg-black/70 text-brand hover:bg-brand hover:text-brand-foreground"
          >
            <X className="size-6" aria-hidden="true" />
          </DialogPrimitive.Close>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

function ReviewText({ review }: { review: Review }) {
  if (!review.caption && !review.customer_name) return null;
  return (
    <div className="max-h-[22dvh] w-full max-w-md overflow-y-auto text-center">
      {review.caption && (
        <p className="text-sm leading-relaxed whitespace-pre-line text-white">{review.caption}</p>
      )}
      {review.customer_name && (
        <p className="mt-1 text-sm font-semibold text-brand">— {review.customer_name}</p>
      )}
    </div>
  );
}

function PhotoReviews({ photos }: { photos: Review[] }) {
  const [open, setOpen] = useState<Review | null>(null);
  const altFor = (r: Review) =>
    r.customer_name ? `${r.customer_name}-এর রিভিউ` : "গ্রাহকের রিভিউ";
  return (
    <>
      <Slider label="ছবি" testId="photo-reviews" many={photos.length > 1}>
        {photos.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-label={`${altFor(r)} বড় করে দেখুন`}
            onClick={() => setOpen(r)}
            className={cardClass}
          >
            <FramedImage src={`/api/site-image/${r.media_path}`} alt={altFor(r)} />
            <CardText review={r} />
          </button>
        ))}
      </Slider>
      {open && (
        <Lightbox title={altFor(open)} onClose={() => setOpen(null)}>
          <img
            src={`/api/site-image/${open.media_path}`}
            alt={altFor(open)}
            className="max-h-[calc(100dvh-9rem)] max-w-full rounded-xl object-contain"
          />
          <ReviewText review={open} />
        </Lightbox>
      )}
    </>
  );
}

function VideoReviews({ videos }: { videos: Review[] }) {
  const [open, setOpen] = useState<Review | null>(null);
  const labelFor = (r: Review) => r.caption || r.customer_name || "গ্রাহকের ভিডিও রিভিউ";
  // A pasted link is framed only here, after the visitor's click, and only through reviewEmbedUrl.
  const embed = open && !open.media_path ? reviewEmbedUrl(open.video_url) : null;
  return (
    <>
      <Slider label="ভিডিও" testId="video-reviews" many={videos.length > 1}>
        {videos.map((r) => (
          <button
            key={r.id}
            type="button"
            aria-label={`${labelFor(r)} চালান`}
            onClick={() => setOpen(r)}
            className={cardClass}
          >
            {r.thumbnail_path && (
              <FramedImage src={`/api/site-image/${r.thumbnail_path}`} alt="" />
            )}
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-14 items-center justify-center rounded-full border border-brand/60 bg-background/75 text-brand group-hover:bg-brand group-hover:text-brand-foreground">
                <Play className="size-6" aria-hidden="true" />
              </span>
            </span>
            <CardText review={r} />
          </button>
        ))}
      </Slider>
      {open && (
        <Lightbox title={labelFor(open)} onClose={() => setOpen(null)}>
          <div className="aspect-[9/16] h-[min(calc(100dvh-9rem),calc((100vw-2rem)*16/9))] shrink-0 overflow-hidden rounded-xl bg-black">
            {embed ? (
              <iframe
                src={embed}
                title={labelFor(open)}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
                className="size-full border-0"
              />
            ) : (
              <video
                controls
                autoPlay
                playsInline
                preload="auto"
                src={`/api/site-video/${open.media_path}`}
                {...(open.thumbnail_path
                  ? { poster: `/api/site-image/${open.thumbnail_path}` }
                  : {})}
                className="size-full object-contain"
              />
            )}
          </div>
          <ReviewText review={open} />
        </Lightbox>
      )}
    </>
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
