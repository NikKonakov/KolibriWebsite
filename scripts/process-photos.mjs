/**
 * Second build step: prepares every photo in content/photos/ for the web.
 *
 * For each photo it writes, into public/photos/:
 * - <name>.webp: at most 1600 px on the longest side, turned upright;
 * - <name>-thumb.webp: a 600×600 square for the gallery grid. A hand-made
 *   square in content/thumbs/<name>.webp is used when there is one; otherwise
 *   the crop centres on the most interesting part of the photo (usually faces).
 *
 * Both files carry no metadata: phone photos store the GPS location where
 * they were taken, and photos of children must never publish it. The uploads
 * themselves stay in content/photos/ as they were, public in the repository:
 * the README and the gallery form ask editors to turn location off.
 *
 * It also writes client/content/photos.generated.json (sizes and paths), which
 * the site reads to show each photo. Files that are already web-ready are
 * copied unchanged; files already processed in an earlier run are skipped.
 * A photo that can't be read, or one over 20 MB, stops the build, so a
 * broken upload never replaces the live site. A photo under 600 px on its
 * shorter side only gets a warning: the site shows it, a little blurry.
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {
  MAX_INPUT_BYTES,
  MAX_SIZE,
  PHOTO_LIBRARY,
  THUMB_SIZE,
  baseName,
  isPhotoFile,
  isReadyToServe,
  outputPaths,
  PHOTO_URL,
} from "./lib/photos.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE_DIR = path.join(ROOT, "content/photos");
const THUMB_DIR = path.join(ROOT, "content/thumbs");
const OUT_DIR = path.join(ROOT, "public/photos");
const MANIFEST = path.join(ROOT, "client/content/photos.generated.json");

const megabytes = (bytes) => Math.round(bytes / (1024 * 1024));

/** Modification time of a file in ms, or 0 when it doesn't exist. */
async function modifiedAt(file) {
  try {
    return (await fs.stat(file)).mtimeMs;
  } catch {
    return 0;
  }
}

/** Writes the full-size web version of one photo. */
async function writeFullSize(source, meta, target) {
  if (isReadyToServe(meta)) {
    await fs.copyFile(source, target);
    return;
  }
  // rotate() with no angle turns the photo upright using its EXIF data;
  // the output keeps no metadata, because sharp drops it unless asked.
  await sharp(source)
    .rotate()
    .resize({
      width: MAX_SIZE,
      height: MAX_SIZE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 80 })
    .toFile(target);
}

/** Writes the square thumbnail: the hand-made one, or an automatic crop. */
async function writeThumbnail(source, handMade, target) {
  if (await modifiedAt(handMade)) {
    const meta = await sharp(handMade).metadata();
    const square = meta.width === THUMB_SIZE && meta.height === THUMB_SIZE;
    if (square && isReadyToServe(meta)) {
      await fs.copyFile(handMade, target);
    } else {
      await sharp(handMade)
        .rotate()
        .resize(THUMB_SIZE, THUMB_SIZE, { fit: "cover" })
        .webp({ quality: 80 })
        .toFile(target);
    }
    return;
  }
  await sharp(source)
    .rotate()
    .resize(THUMB_SIZE, THUMB_SIZE, {
      fit: "cover",
      position: sharp.strategy.attention,
    })
    .webp({ quality: 78 })
    .toFile(target);
}

/**
 * Processes one photo (unless its outputs are newer than its sources) and
 * returns its manifest entry: public paths and the full-size dimensions.
 * A photo too small for a sharp gallery square only adds a warning: the
 * site still shows it.
 */
async function processPhoto(file, warnings) {
  const source = path.join(SOURCE_DIR, file);
  const handMade = path.join(THUMB_DIR, `${baseName(file)}.webp`);
  const { src, thumb } = outputPaths(file);
  const fullTarget = path.join(OUT_DIR, path.basename(src));
  const thumbTarget = path.join(OUT_DIR, path.basename(thumb));

  const { size } = await fs.stat(source);
  if (size > MAX_INPUT_BYTES) {
    throw new Error(
      `it is ${megabytes(size)} MB; the limit is ${megabytes(MAX_INPUT_BYTES)} MB`,
    );
  }

  const meta = await sharp(source).metadata();
  if (Math.min(meta.width ?? 0, meta.height ?? 0) < THUMB_SIZE) {
    warnings.push(
      `«${PHOTO_LIBRARY}» (content/photos/${file}): ${meta.width}×${meta.height} px, under ${THUMB_SIZE} px on the shorter side, so it looks blurry in the gallery; upload a larger version`,
    );
  }

  const sourceTime = await modifiedAt(source);
  if ((await modifiedAt(fullTarget)) < sourceTime) {
    await writeFullSize(source, meta, fullTarget);
  }
  const thumbSources = Math.max(sourceTime, await modifiedAt(handMade));
  if ((await modifiedAt(thumbTarget)) < thumbSources) {
    await writeThumbnail(source, handMade, thumbTarget);
  }

  const { width, height } = await sharp(fullTarget).metadata();
  return { src, thumb, width, height };
}

/** Processes all photos, removes outputs of deleted ones, writes the manifest. */
async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const files = (await fs.readdir(SOURCE_DIR)).filter(isPhotoFile).sort();

  const manifest = {};
  const warnings = [];
  for (const file of files) {
    try {
      manifest[`${PHOTO_URL}/${file}`] = await processPhoto(file, warnings);
    } catch (err) {
      throw new Error(
        `«${PHOTO_LIBRARY}» (content/photos/${file}): could not be prepared (${err.message}); replace or delete the file`,
      );
    }
  }

  // A photo deleted, renamed or moved in Pages CMS must leave the site too,
  // not stay online through the web copies of an earlier build.
  const expected = new Set(
    Object.values(manifest).flatMap((p) =>
      [p.src, p.thumb].map((u) => path.basename(u)),
    ),
  );
  for (const file of await fs.readdir(OUT_DIR)) {
    if (!expected.has(file)) await fs.rm(path.join(OUT_DIR, file));
  }

  await fs.writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
  if (warnings.length) {
    console.warn(`Photos: ${warnings.length} warning(s):`);
    for (const w of warnings) console.warn(`  - ${w}`);
  }
  console.log(`Photos: ${files.length} ready in public/photos/.`);
}

await main();
