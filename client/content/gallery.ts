import type { Lang } from "@/i18n/detect";
import { galleryContent, localize } from "./editable";
import { hasPhoto, photoFile, type PhotoFile } from "./photos";

/**
 * A "School life" photo: full-size version for the pop-up, square thumbnail
 * for the grid, and a description in both languages for screen readers and
 * the pop-up caption.
 */
export interface Photo extends PhotoFile {
  alt: Record<Lang, string>;
}

/**
 * Gallery photos in the order chosen in Pages CMS (content/gallery.json),
 * without any whose file is gone from content/photos/.
 * To add one: Pages CMS → «Фотогалерея» → add an item and upload a photo
 * (or put the file in content/photos/ and add an entry to the JSON file).
 */
export const gallery: Photo[] = galleryContent.items
  .filter((item) => hasPhoto(item.photo))
  .map((item) => ({
    ...photoFile(item.photo),
    alt: { ru: localize(item.alt, "ru"), en: localize(item.alt, "en") },
  }));
