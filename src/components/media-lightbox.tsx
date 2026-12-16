import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";

/** A 9:16 frame as tall as the screen allows, leaving room for the close button and a caption. */
export const VIDEO_FRAME_CLASS =
  "aspect-[9/16] h-[min(calc(100dvh-9rem),calc((100vw-2rem)*16/9))] shrink-0 overflow-hidden rounded-xl bg-black";

/** Full-screen view shared by review photos, review videos and the video gallery. */
export function Lightbox({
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
