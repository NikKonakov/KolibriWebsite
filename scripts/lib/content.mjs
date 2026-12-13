/**
 * Rules for the editable content in content/*.json, the files the school
 * edits in Pages CMS (.pages.yml). validateContent() checks them before
 * every build (scripts/check-content.mjs): a mistake fails the build, so
 * Vercel keeps the last good version of the site online.
 *
 * Pure functions, no file access: all of it is unit-tested (content.spec.mjs).
 * Keep the limits here and the maxlength options in .pages.yml in step.
 */
import { baseName, isPhotoFile, photoFileName } from "./photos.mjs";

/** Icons a card can use (client/lib/icons.ts draws them; .pages.yml lists them). */
export const ICON_NAMES = [
  "book-open",
  "drama",
  "search",
  "library-big",
  "users",
  "graduation-cap",
  "user",
  "lightbulb",
  "star",
  "heart",
  "music",
  "palette",
  "globe",
  "pencil",
];

/** Badge colours of a class level. */
export const TONES = ["orange", "teal"];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS = /^[+\d\s().-]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// --- Rule builders: each describes one kind of field. ---

/** Text in Russian (required) and English (optional, may wait for a translation). */
const localized = (max) => ({ type: "localized", max });
/** One-language text, e.g. an address line. */
const plain = (max, { required = true } = {}) => ({
  type: "plain",
  max,
  required,
});
const email = () => ({ type: "email" });
const phone = () => ({ type: "phone" });
/** A web link; only https:// is allowed. */
const httpsUrl = ({ required = true } = {}) => ({ type: "url", required });
/** A photo from content/photos/, written by Pages CMS as "/photos/<file>". */
const photo = ({ required = true } = {}) => ({ type: "photo", required });
const choice = (values) => ({ type: "choice", values });
/** A calendar day, "YYYY-MM-DD". */
const day = () => ({ type: "date" });
const object = (fields) => ({ type: "object", fields });
const list = (item, min, max) => ({ type: "list", item, min, max });

const fact = object({ value: localized(40), label: localized(60) });
const card = (titleMax, textMax) =>
  object({
    icon: choice(ICON_NAMES),
    title: localized(titleMax),
    text: localized(textMax),
  });

/** What each content file must contain. */
export const SCHEMA = {
  "site.json": object({
    phone: phone(),
    whatsapp: phone(),
    email: email(),
    address: object({
      street: plain(80),
      unit: plain(80, { required: false }),
      city: plain(60),
      region: plain(30),
      postalCode: plain(12),
    }),
    links: object({
      facebook: httpsUrl(),
      instagram: httpsUrl({ required: false }),
      google: httpsUrl(),
      library: httpsUrl(),
    }),
    seo: object({ title: localized(100), description: localized(300) }),
  }),
  "hero.json": object({
    title: localized(100),
    lead: localized(300),
    photo: photo(),
    photoAlt: localized(150),
    facts: object({
      schedule: fact,
      ages: fact,
      levels: fact,
      area: localized(40),
    }),
  }),
  "programs.json": object({
    // At most 5: with the library card, 7 cards can't fill rows of 2 or 3.
    items: list(card(60, 300), 1, 5),
    library: object({ title: localized(60), text: localized(300) }),
  }),
  "levels.json": object({
    items: list(
      object({
        badge: localized(4),
        title: localized(60),
        text: localized(300),
        tone: choice(TONES),
      }),
      1,
      6,
    ),
  }),
  "reviews.json": object({
    items: list(object({ name: localized(60), review: localized(600) }), 0, 12),
  }),
  "gallery.json": object({
    // Two at least: one photo would sit alone in the two-column phone grid.
    items: list(object({ photo: photo(), alt: localized(150) }), 2, 40),
  }),
  "announcements.json": object({
    items: list(
      object({
        date: day(),
        title: localized(100),
        text: localized(600),
        photo: photo({ required: false }),
        link: httpsUrl({ required: false }),
      }),
      0,
      10,
    ),
  }),
};

/** Number of characters as people count them (an emoji is one). */
const length = (text) => [...text].length;

const isBlank = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && !value.trim());

/** True for an existing calendar day written as "YYYY-MM-DD" (not "2026-02-30"). */
function isRealDate(value) {
  if (typeof value !== "string" || !ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

/**
 * Checks one value against its rule and records problems.
 * `at` is the human-readable location, e.g. "items[2].title".
 */
function check(value, rule, at, ctx) {
  const fail = (problem) => ctx.errors.push(`${ctx.file}: ${at} ${problem}`);

  switch (rule.type) {
    case "localized": {
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        fail("must have a Russian and an English text");
        return;
      }
      if (isBlank(value.ru)) fail("needs the Russian text");
      for (const lang of ["ru", "en"]) {
        const text = value[lang];
        if (isBlank(text)) continue;
        if (typeof text !== "string") fail(`(${lang}) must be text`);
        else if (length(text) > rule.max) {
          fail(
            `(${lang}) is ${length(text)} characters long; the limit is ${rule.max}`,
          );
        }
      }
      if (isBlank(value.en) && !isBlank(value.ru)) {
        ctx.warnings.push(
          `${ctx.file}: ${at} has no English text yet (the English page shows the Russian one)`,
        );
      }
      return;
    }
    case "plain":
      if (isBlank(value)) {
        if (rule.required) fail("is required");
      } else if (typeof value !== "string") fail("must be text");
      else if (length(value) > rule.max) {
        fail(`is ${length(value)} characters long; the limit is ${rule.max}`);
      }
      return;
    case "email":
      if (typeof value !== "string" || !EMAIL.test(value.trim())) {
        fail("must be an email address, e.g. name@example.com");
      }
      return;
    case "phone": {
      const digits = typeof value === "string" ? value.replace(/\D/g, "") : "";
      if (
        typeof value !== "string" ||
        !PHONE_CHARS.test(value) ||
        digits.length < 10 ||
        digits.length > 15
      ) {
        fail(
          "must be a phone number with the country code, e.g. +1 (403) 614-0284",
        );
      }
      return;
    }
    case "url":
      if (isBlank(value)) {
        if (rule.required) fail("is required");
        return;
      }
      try {
        if (new URL(value).protocol !== "https:")
          fail("must start with https://");
      } catch {
        fail("must be a full web address starting with https://");
      }
      return;
    case "photo": {
      if (isBlank(value)) {
        if (rule.required) fail("needs a photo");
        return;
      }
      const file = photoFileName(value);
      if (!file) fail("must be a photo from the photo library (/photos/…)");
      else if (!ctx.photos.has(file))
        fail(`refers to a photo that is not in content/photos: ${file}`);
      return;
    }
    case "choice":
      if (!rule.values.includes(value))
        fail(`must be one of: ${rule.values.join(", ")}`);
      return;
    case "date":
      if (!isRealDate(value)) fail("must be a date like 2026-09-06");
      return;
    case "object":
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        fail("is missing or has the wrong shape");
        return;
      }
      for (const [key, fieldRule] of Object.entries(rule.fields)) {
        check(value[key], fieldRule, at ? `${at}.${key}` : key, ctx);
      }
      return;
    case "list":
      if (!Array.isArray(value)) {
        fail("must be a list");
        return;
      }
      if (value.length < rule.min) fail(`needs at least ${rule.min} entries`);
      if (value.length > rule.max)
        fail(`has ${value.length} entries; the limit is ${rule.max}`);
      value.forEach((item, i) =>
        check(item, rule.item, `${at}[${i + 1}]`, ctx),
      );
      return;
    default:
      throw new Error(`Unknown rule type: ${rule.type}`);
  }
}

/**
 * Finds problems in the photo folder itself: names the build would skip, and
 * two files that would produce the same web photo ("a.jpg" and "a.png").
 * @param {string[]} files names in content/photos/
 * @returns {string[]} problems
 */
export function checkPhotoFolder(files) {
  const problems = [];
  const seen = new Map();
  for (const file of files) {
    if (file.startsWith(".")) continue;
    if (!isPhotoFile(file)) {
      problems.push(
        `content/photos/${file}: unusable name; use letters, digits, "-" or "_" and a .jpg, .png or .webp file`,
      );
      continue;
    }
    const key = baseName(file).toLowerCase();
    if (seen.has(key)) {
      problems.push(
        `content/photos/${file}: same name as ${seen.get(key)}; rename one of them`,
      );
    }
    seen.set(key, file);
  }
  return problems;
}

/**
 * Checks every content file.
 * @param {Record<string, unknown>} files parsed JSON by file name ("hero.json");
 *   a missing file is undefined, an unreadable one an Error
 * @param {string[]} photoFiles names in content/photos/
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function validateContent(files, photoFiles) {
  const errors = checkPhotoFolder(photoFiles);
  const warnings = [];
  const photos = new Set(photoFiles);
  for (const [name, rule] of Object.entries(SCHEMA)) {
    const file = `content/${name}`;
    const data = files[name];
    if (data === undefined) {
      errors.push(`${file}: file is missing`);
    } else if (data instanceof Error) {
      errors.push(`${file}: not valid JSON (${data.message})`);
    } else {
      check(data, rule, "", { file, errors, warnings, photos });
    }
  }
  return { errors, warnings };
}
