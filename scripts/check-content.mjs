/**
 * Build step 1 of 6 (see "build" in package.json): checks the editable content in
 * content/*.json and the photo folder before anything is built.
 *
 * - Mistakes (a missing Russian text, a broken link, a photo that isn't
 *   there, a text over its length limit) stop the build with a list of what
 *   to fix. Vercel then keeps the last good version of the site online.
 * - Texts without an English version are only listed: the English page shows
 *   the Russian text until someone adds a translation.
 *
 * Run it on its own with `pnpm check-content`. The rules are in
 * scripts/lib/content.mjs.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { SCHEMA, validateContent } from "./lib/content.mjs";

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

const files = {};
for (const name of Object.keys(SCHEMA)) files[name] = await readJson(name);
const photoFiles = await fs.readdir(path.join(CONTENT_DIR, "photos"));

const { errors, warnings } = validateContent(files, photoFiles);

if (warnings.length) {
  console.warn(`Content: ${warnings.length} text(s) still need English:`);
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
console.log("Content: all files are valid.");
