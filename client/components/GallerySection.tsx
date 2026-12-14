import { useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Section from "./Section";
import { useI18n } from "@/i18n/LanguageContext";
import { gallery } from "@/content/gallery";
import { GRIDS, gridClass, lastPhotoClass } from "@/lib/grid";

const arrowClass = "rounded-full p-2 text-kolibri-ink hover:bg-kolibri-chip";

/**
 * "School life": photo thumbnails that open a full-size viewer with
 * previous/next buttons and arrow keys. Radix keeps focus inside the open
 * viewer, closes it on Esc or a click outside, and announces it as a dialog.
 */
export default function GallerySection() {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  // Kept after closing, to return focus to the photo's thumbnail.
  const [index, setIndex] = useState(0);
  const thumbnails = useRef<(HTMLButtonElement | null)[]>([]);
  const count = gallery.length;
  const current = gallery[index];
  const step = (delta: number) => setIndex((i) => (i + delta + count) % count);
  const lastClass = lastPhotoClass(count);
  // Photos gone from the library are left out (client/content/gallery.ts);
  // with none left, no heading over an empty grid.
  if (count === 0) return null;

  return (
    <Section id="gallery" tone="white" title={t.gallery.heading}>
      <ul className={gridClass(count, GRIDS.gallery)}>
        {gallery.map((photo, i) => (
          <li key={i} className={i === count - 1 ? lastClass : undefined}>
            <button
              ref={(el) => {
                thumbnails.current[i] = el;
              }}
              type="button"
              onClick={() => {
                setIndex(i);
                setOpen(true);
              }}
              className="group block w-full overflow-hidden rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-kolibri-teal focus-visible:ring-offset-2"
            >
              <img
                src={photo.thumb}
                alt={photo.alt[lang]}
                width={600}
                height={600}
                loading="lazy"
                decoding="async"
                className="aspect-square w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-kolibri-ink/80" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed left-1/2 top-1/2 z-50 flex w-[calc(100%-2rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-[20px] bg-white p-3 shadow-xl sm:p-4"
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") step(-1);
              if (event.key === "ArrowRight") step(1);
            }}
            // Radix returns focus to a trigger button, and the viewer has none:
            // focus fell to <body>. Return it to the thumbnail of the photo
            // last shown, so keyboard users continue from there.
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              thumbnails.current[index]?.focus();
            }}
          >
            <Dialog.Title className="sr-only">{t.gallery.heading}</Dialog.Title>
            <img
              src={current.src}
              alt={current.alt[lang]}
              width={current.width}
              height={current.height}
              className="max-h-[75vh] w-full rounded-lg object-contain"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label={t.gallery.prev}
                className={arrowClass}
              >
                <ChevronLeft aria-hidden="true" className="h-6 w-6" />
              </button>
              <p className="flex flex-1 flex-wrap items-baseline justify-center gap-x-3 text-center text-sm">
                <span>{current.alt[lang]}</span>
                <span className="whitespace-nowrap text-kolibri-muted">
                  {index + 1} / {count}
                </span>
              </p>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label={t.gallery.next}
                className={arrowClass}
              >
                <ChevronRight aria-hidden="true" className="h-6 w-6" />
              </button>
            </div>
            <Dialog.Close className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full bg-white text-kolibri-ink shadow-[0_2px_10px_rgba(31,51,70,0.35)] hover:bg-kolibri-chip focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kolibri-teal sm:right-3 sm:top-3">
              <X aria-hidden="true" className="h-6 w-6" />
              <span className="sr-only">{t.closeLabel}</span>
            </Dialog.Close>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </Section>
  );
}
