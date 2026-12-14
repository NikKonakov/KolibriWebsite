/**
 * First build step: checks content/*.json, the files the school edits in
 * Pages CMS, and the photo folder before anything is built.
 *
 * - Errors (a missing text, a broken link, a list too long, a hero photo
 *   that isn't there) mean a broken or unsafe page: the build stops with a
 *   list of what to fix, and Vercel keeps the last good version online.
 * - Warnings (an odd number of photos, an announcement too long for its
 *   card, a gallery photo deleted, renamed or moved in the library, a file
 *   the site doesn't use) are only listed: the page still works, the build
 *   goes on.
 *
 * Each message starts with the Pages CMS form to fix it in. Run it on its
 * own with `pnpm check-content`. The rules are in scripts/lib/content.mjs.
 */
import fs from "node:fs/promises";
import path from "node:path";
import {
  SCHEMA,
  unusedFiles,
  unusedSquares,
  validateContent,
} from "./lib/content.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const CONTENT_DIR = path.join(ROOT, "content");

/** Reads and parses one content file: undefined if missing, Error if broken. */
async function readJson(name) {
  let text;
  try {
    text = await fs.readFile(path.join(CONTENT_DIR, name), "utf8");
  } catch {
    return undefined;
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    return err instanceof Error ? err : new Error(String(err));
  }
}

/**
 * Names in a folder of content/, or none when the folder doesn't exist. A
 * folder's name ends in "/": Pages CMS can make folders in the photo
 * library, and the build doesn't look inside them.
 */
async function list(folder) {
  try {
    const entries = await fs.readdir(path.join(CONTENT_DIR, folder), {
      withFileTypes: true,
    });
    return entries.map((entry) =>
      entry.isDirectory() ? `${entry.name}/` : entry.name,
    );
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

const files = {};
for (const name of Object.keys(SCHEMA)) files[name] = await readJson(name);
const photos = await list("photos");

const { errors, warnings } = validateContent(files, photos);
warnings.push(
  ...unusedFiles(await list(".")),
  ...unusedSquares({ photos, thumbs: await list("thumbs") }),
);

if (warnings.length) {
  console.warn(
    `Content: ${warnings.length} warning(s); warnings don't stop the build:`,
  );
  for (const w of warnings) console.warn(`  - ${w}`);
}
if (errors.length) {
  console.error(`Content check failed with ${errors.length} problem(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  console.error(
    "Fix them in Pages CMS (or in content/*.json) and save again; the live site stays as it was.",
  );
  process.exit(1);
}
console.log(
  warnings.length ? "Content: no errors." : "Content: all files are valid.",
);
