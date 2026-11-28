/**
 * Web versions of the content photos, prepared at build time by
 * scripts/process-photos.mjs: a full-size WebP (at most 1600 px), a 600×600
 * thumbnail and the dimensions, listed in photos.generated.json.
 * Content refers to a photo by its upload path ("/photos/concert.jpg");
 * photoFile() turns that into what the page shows.
 */
export interface PhotoFile {
  /** Full-size photo, e.g. "/photos/concert.webp". */
  src: string;
  /** 600×600 square for grids, e.g. "/photos/concert-thumb.webp". */
  thumb: string;
  width?: number;
  height?: number;
}

/** Missing until the photo step has run (e.g. in unit tests): then empty. */
const generated = import.meta.glob<Record<string, PhotoFile>>(
  "./photos.generated.json",
  { eager: true, import: "default" },
);
const manifest: Record<string, PhotoFile> = Object.values(generated)[0] ?? {};

/**
 * Paths and size of a content photo. Before the photo step has run, it
 * falls back to the upload path, without a size.
 */
export function photoFile(path: string): PhotoFile {
  return manifest[path] ?? { src: path, thumb: path };
}
