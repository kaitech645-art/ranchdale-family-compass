import { assetUrl } from "@/lib/site-links";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";

import framePhoto from "@/assets/back-to-school-frame.jpg.asset.json";
import prayerPhoto from "@/assets/morning-prayer-classroom.jpg.asset.json";
import meetingPhoto from "@/assets/parent-teacher-meeting.jpg.asset.json";
import writingPhoto from "@/assets/pupils-writing-classroom.jpg.asset.json";
import playgroundPhoto from "@/assets/pupils-playground-smiles.jpg.asset.json";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { Reveal, SectionHeading } from "./primitives";

// Real school photos only. Order and spans are chosen so the grid has no gaps
// on phones (2 columns) and larger screens (3 columns).
const photos = [
  { src: assetUrl(writingPhoto), alt: "Pupils concentrating on their writing", w: 715, h: 402, span: "col-span-2" },
  { src: assetUrl(framePhoto), alt: "Back to school celebration", w: 715, h: 950, span: "row-span-2" },
  { src: assetUrl(meetingPhoto), alt: "Teacher meeting with a parent", w: 715, h: 950, span: "row-span-2" },
  { src: assetUrl(prayerPhoto), alt: "Morning prayer in the classroom", w: 715, h: 536, span: "" },
  { src: assetUrl(playgroundPhoto), alt: "Two smiling Ranchdale pupils on the playground", w: 720, h: 960, span: "md:col-span-2" },
];

export function Gallery() {
  const [index, setIndex] = useState<number | null>(null);
  const open = index !== null;

  const go = useCallback(
    (dir: 1 | -1) => setIndex((i) => (i === null ? i : (i + dir + photos.length) % photos.length)),
    [],
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, go]);

  const current = index !== null ? photos[index] : null;

  return (
    <section id="gallery" className="py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <SectionHeading eyebrow="Gallery" title="Life at Ranchdale" intro="Tap any photo to view it larger." />

        <Reveal className="grid auto-rows-[9rem] grid-cols-2 gap-3 sm:auto-rows-[12rem] md:grid-cols-3 md:gap-4">
          {photos.map((p, i) => (
            <button
              key={p.alt}
              type="button"
              onClick={() => setIndex(i)}
              className={cn(
                "group relative overflow-hidden rounded-2xl bg-muted shadow-soft focus:outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
                p.span,
              )}
              aria-label={`View photo: ${p.alt}`}
            >
              <img
                src={p.src}
                alt={p.alt}
                width={p.w}
                height={p.h}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-ink/50 text-ink-foreground opacity-0 transition-opacity group-hover:opacity-100">
                <Expand className="h-4 w-4" />
              </span>
            </button>
          ))}
        </Reveal>
      </div>

      <Dialog open={open} onOpenChange={(o) => !o && setIndex(null)}>
        <DialogContent className="max-w-[min(64rem,calc(100vw-1rem))] border-none bg-ink p-0 text-ink-foreground shadow-lift sm:rounded-3xl [&>button:last-child]:hidden">
          <DialogTitle className="sr-only">{current?.alt ?? "Photo"}</DialogTitle>
          {current && (
            <figure className="relative">
              <img
                src={current.src}
                alt={current.alt}
                className="max-h-[78vh] w-full rounded-t-lg object-contain sm:rounded-t-3xl"
              />
              <figcaption className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="min-w-0 truncate">{current.alt}</span>
                <span className="shrink-0 text-ink-muted">
                  {(index ?? 0) + 1} / {photos.length}
                </span>
              </figcaption>
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-ink/60 backdrop-blur hover:bg-ink"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-ink/60 backdrop-blur hover:bg-ink"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => setIndex(null)}
                aria-label="Close"
                className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full bg-ink/60 backdrop-blur hover:bg-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </figure>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
