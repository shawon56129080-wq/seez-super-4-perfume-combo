import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";

import { toBnDigits } from "@/lib/order";

/** The hero photos, swiped sideways on touch and stepped with arrows or dots elsewhere. */
export function HeroGallery({ urls, alt }: { urls: string[]; alt: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const many = urls.length > 1;

  function go(next: number) {
    const el = track.current;
    if (!el) return;
    const target = Math.max(0, Math.min(urls.length - 1, next));
    el.scrollTo({ left: target * el.clientWidth, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div
        ref={track}
        data-testid="hero-gallery"
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl border border-border [scrollbar-width:none] md:aspect-[4/5] md:rounded-3xl"
      >
        {urls.map((url, i) => (
          <img
            key={url}
            src={url}
            alt={many ? `${alt} — ছবি ${toBnDigits(i + 1)}` : alt}
            width={509}
            height={684}
            {...(i === 0
              ? { fetchPriority: "high" as const, loading: "eager" as const }
              : { loading: "lazy" as const })}
            className="h-full w-full shrink-0 snap-center object-cover"
          />
        ))}
      </div>
      {many && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            aria-label="আগের ছবি"
            className="absolute top-1/2 left-3 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground backdrop-blur-sm transition-opacity disabled:opacity-0"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            disabled={index === urls.length - 1}
            aria-label="পরের ছবি"
            className="absolute top-1/2 right-3 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-background/85 text-foreground backdrop-blur-sm transition-opacity disabled:opacity-0"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>
          <div className="absolute right-4 bottom-4 flex items-center gap-0.5 rounded-full bg-background/85 px-2 py-1 backdrop-blur-sm">
            {urls.map((url, i) => (
              <button
                key={url}
                type="button"
                onClick={() => go(i)}
                aria-label={`ছবি ${toBnDigits(i + 1)}`}
                aria-current={i === index}
                className="flex size-5 items-center justify-center"
              >
                <span
                  className={`block h-1.5 rounded-full transition-all ${i === index ? "w-4 bg-brand" : "w-1.5 bg-foreground/50"}`}
                />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
