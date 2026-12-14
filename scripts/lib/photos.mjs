/**
 * Pure helpers for the photo step (scripts/process-photos.mjs) and the content
 * check (scripts/lib/content.mjs). No file access here, so all of it is
 * unit-tested (photos.spec.mjs).
 *
 * Photos live in content/photos/ (Pages CMS uploads them there) and content
 * refers to them as "/photos/<file>". The build turns each one into
 * public/photos/<name>.webp and a square public/photos/<name>-thumb.webp.
 */

/** Public folder in content paths, e.g. "/photos/concert.jpg". */
export const PHOTO_URL = "/photos";

/** Name of the photo library in Pages CMS (.pages.yml), used in messages. */
export const PHOTO_LIBRARY = "Фото";

/** Longest side of a full-size photo, in pixels. */
export const MAX_SIZE = 1600;

/**
 * Side of the square thumbnail shown in the gallery grid, in pixels. A photo
 * shorter than this on either side is enlarged for it and looks blurry.
 */
export const THUMB_SIZE = 600;

/**
 * Bigger uploads are refused: no phone photo comes close. The photo form
 * (maxsize in .pages.yml) has the same limit, so Pages CMS refuses them first.
 */
export const MAX_INPUT_BYTES = 20 * 1024 * 1024;

/**
 * Allowed photo file names: letters, digits, "_" and "-", then one of the
 * extensions Pages CMS accepts. No spaces, dots or slashes in the name, so a
 * name can never point outside the photo folder.
 */
const PHOTO_FILE = /^[A-Za-z0-9][A-Za-z0-9_-]*\.(jpe?g|png|webp)$/i;

/**
 * True when `file` is a photo file name the build can process.
 * Names ending in "-thumb" are refused: they would clash with the generated
 * thumbnail of another photo.
 * @param {string} file
 */
export function isPhotoFile(file) {
  return PHOTO_FILE.test(file) && !/-thumb\.[a-z]+$/i.test(file);
}

/**
 * Reads a content path and returns where it points in the photo library,
 * usable or not: "/photos/2026/Ёлка.jpg" → "2026/Ёлка.jpg". Null when the
 * path is outside the library.
 * @param {unknown} value
 * @returns {string | null}
 */
export function libraryPath(value) {
  if (typeof value !== "string" || !value.startsWith(PHOTO_URL + "/")) {
    return null;
  }
  return value.slice(PHOTO_URL.length + 1);
}

/**
 * Reads a content path ("/photos/concert.jpg") and returns the file name
 * ("concert.jpg"), or null when the path is outside the photo folder or the
 * name isn't allowed.
 * @param {unknown} value
 * @returns {string | null}
 */
export function photoFileName(value) {
  const file = libraryPath(value);
  return file !== null && isPhotoFile(file) ? file : null;
}

/**
 * Name of the processed files for a source file: "concert.jpg" → "concert".
 * @param {string} file
 */
export function baseName(file) {
  return file.replace(/\.[^.]+$/, "");
}

/**
 * Public paths of the two processed files for a source file name.
 * @param {string} file e.g. "concert.jpg"
 * @returns {{ src: string, thumb: string }}
 */
export function outputPaths(file) {
  const base = baseName(file);
  return {
    src: `${PHOTO_URL}/${base}.webp`,
    thumb: `${PHOTO_URL}/${base}-thumb.webp`,
  };
}

/**
 * True when a source photo can be used as it is: already WebP, small enough,
 * upright, and carrying no metadata (no GPS location, camera data or colour
 * profile). Copying such a file avoids losing quality to a second compression.
 * @param {{ format?: string, width?: number, height?: number, orientation?: number,
 *   exif?: unknown, xmp?: unknown, icc?: unknown, iptc?: unknown }} meta
 *   what sharp's metadata() reports for the file
 */
export function isReadyToServe(meta) {
  return (
    meta.format === "webp" &&
    (meta.width ?? Infinity) <= MAX_SIZE &&
    (meta.height ?? Infinity) <= MAX_SIZE &&
    (meta.orientation ?? 1) === 1 &&
    !meta.exif &&
    !meta.xmp &&
    !meta.icc &&
    !meta.iptc
  );
}
