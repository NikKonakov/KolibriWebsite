/**
 * Rules for the editable content in content/*.json, the files the school
 * edits in Pages CMS (.pages.yml). validateContent() checks them before
 * every build (scripts/check-content.mjs):
 * - an error means the page would be broken or unsafe: the build stops, and
 *   Vercel keeps the last good version of the site online;
 * - a warning means the page works but looks worse: it is only listed.
 *
 * Pages CMS checks most of these rules itself before it saves (required
 * fields, list sizes, lengths, patterns), so an editor rarely meets an error.
 * pages-config.spec.mjs keeps the forms and these rules in step.
 *
 * Pure functions, no file access: all of it is unit-tested (content.spec.mjs).
 */
import { cardText, collapseBlankLines, MAX_TEXT } from "./news.mjs";
import {
  PHOTO_LIBRARY,
  baseName,
  isPhotoFile,
  libraryPath,
  photoFileName,
} from "./photos.mjs";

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

/**
 * The Pages CMS form that edits each file (its label in .pages.yml), in the
 * order of the page, as the forms are listed. Every message starts with it,
 * so whoever reads the build log knows where to fix.
 */
export const FORMS = {
  "hero.json": "Главный экран",
  "why-us.json": "Почему выбирают нас",
  "programs.json": "Направления и библиотека",
  "levels.json": "Уровни классов",
  "gallery.json": "Фотогалерея",
  "announcements.json": "Объявления",
  "reviews.json": "Отзывы родителей",
  "site.json": "Контакты и ссылки",
};

/** An email address; the contacts form uses the same pattern. */
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A phone number with the country code: "+", then 10 to 15 digits with
 * spaces, brackets, dots or dashes between them, e.g. "+1 (403) 614-0284".
 * The call and WhatsApp links use its digits. The contacts form uses the
 * same pattern.
 */
export const PHONE = /^\+(?:[ ().-]*[0-9]){10,15}[ ().-]*$/;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

// --- Rule builders: each describes one kind of field. ---
// `warn` (optional) returns a problem that leaves the page working, e.g. a
// text the page cuts short; it is listed as a warning. A list's or an
// object's `warn` also gets the check's context (the photos in the library).

/**
 * Text in Russian and English. English is required too, except where the
 * page can show the whole item in Russian instead (announcements). A text
 * longer than `max` (the form's maxlength) is an error, unless the page
 * cuts it to fit anyway (`cutToFit`, a news card): then only `warn` lists it.
 */
const localized = (
  max,
  { requireEnglish = true, cutToFit = false, warn } = {},
) => ({
  type: "localized",
  max,
  requireEnglish,
  cutToFit,
  warn,
});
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
/**
 * A photo from content/photos/, written by Pages CMS as "/photos/<file>".
 * `missing` says what the page does without the file, when it can leave the
 * photo out: then a photo the build has no web copy of (gone from the
 * library, renamed or moved into a folder there) is only a warning. Without
 * it (the hero photo) the page would show a broken image: an error.
 */
const photo = ({ required = true, missing } = {}) => ({
  type: "photo",
  required,
  missing,
});
const choice = (values) => ({ type: "choice", values });
/** A calendar day, "YYYY-MM-DD". */
const day = () => ({ type: "date" });
const object = (fields, { warn } = {}) => ({ type: "object", fields, warn });
const list = (item, min, max, { warn } = {}) => ({
  type: "list",
  item,
  min,
  max,
  warn,
});

const fact = object({ value: localized(40), label: localized(60) });
const card = (titleMax, textMax) =>
  object({
    icon: choice(ICON_NAMES),
    title: localized(titleMax),
    text: localized(textMax),
  });

// --- Warnings: the page still works. ---

const isBlank = (value) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && !value.trim());

/**
 * Phones show the gallery two abreast, so an odd number of photos leaves the
 * last one alone in its row. Photos gone from the library don't count: the
 * page leaves them out, and hides the gallery when none are left.
 */
function oddCount(items, { photos }) {
  const shown = items.filter((item) =>
    photos.has(photoFileName(item.photo)),
  ).length;
  if (shown === 0) {
    return `has no photo left in the «${PHOTO_LIBRARY}» library, so the page hides the gallery; upload the photos again`;
  }
  return shown % 2
    ? `has ${shown} ${shown === 1 ? "photo" : "photos"} to show, an odd number: on phones the last one sits alone in its row; add or remove a photo`
    : undefined;
}

/** The last words of `text`, about 40 characters, on one line. */
function lastWords(text) {
  const chars = [...text.replace(/\s+/g, " ")];
  if (chars.length <= 40) return chars.join("");
  const end = chars.slice(-40).join("");
  return "…" + end.replace(/^\S*\s/, "");
}

/**
 * A news card shows about five lines; the page cuts a longer announcement
 * as it cuts a Facebook post (cardText in scripts/lib/news.mjs).
 */
function cutOnCard(text) {
  const shown = cardText(text);
  return shown === collapseBlankLines(text)
    ? undefined
    : `is longer than a news card shows (5 lines of about 36 characters; a line break starts a new line), so the card ends at «${lastWords(shown)}»; shorten it`;
}

/** How the build wants photo names; the photo step skips any other. */
const NAME_RULE = `Latin letters, digits, "-" or "_", with .jpg, .png or .webp`;

/**
 * Why the build has no web copy of `file`, a path in the photo library, and
 * how to fix that; undefined when it has one. Pages CMS lets editors
 * delete, rename and move library photos, and doesn't update the content
 * that uses them.
 * @param {string} file e.g. "concert.jpg" or "2026/concert.jpg"
 * @param {Set<string>} photos names in content/photos/
 */
function photoTrouble(file, photos) {
  if (file.includes("/")) {
    return {
      why: `which is in a folder of the «${PHOTO_LIBRARY}» library, and the build doesn't look inside folders`,
      fix: "move it out of the folder, then choose it again",
    };
  }
  if (!isPhotoFile(file)) {
    return {
      why: "a name the build can't use",
      fix: `rename it in the «${PHOTO_LIBRARY}» library to ${NAME_RULE}, then choose it again`,
    };
  }
  if (!photos.has(file)) {
    return {
      why: `which is not in the «${PHOTO_LIBRARY}» library (content/photos)`,
      fix: "choose another photo or upload it again",
    };
  }
  return undefined;
}

/** An announcement appears in English only with both its texts translated. */
function halfTranslated(item) {
  const [title, text] = [item.title, item.text].map((t) => !isBlank(t?.en));
  return title !== text
    ? "has English in only one of the title and the text; fill in both, or neither (the English page then shows it in Russian)"
    : undefined;
}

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
  "why-us.json": object({ items: list(card(40, 300), 1, 8) }),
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
    items: list(
      object({
        photo: photo({ missing: "the page leaves this photo out" }),
        alt: localized(150),
      }),
      2,
      40,
      { warn: oddCount },
    ),
  }),
  "announcements.json": object({
    items: list(
      object(
        {
          date: day(),
          title: localized(100, { requireEnglish: false }),
          text: localized(MAX_TEXT, {
            requireEnglish: false,
            cutToFit: true,
            warn: cutOnCard,
          }),
          photo: photo({
            required: false,
            missing: "the card shows no photo",
          }),
          link: httpsUrl({ required: false }),
        },
        { warn: halfTranslated },
      ),
      0,
      10,
    ),
  }),
};

/** Number of characters as people count them (an emoji is one). */
const length = (text) => [...text].length;

const entries = (count) => `${count} ${count === 1 ? "entry" : "entries"}`;

const isRecord = (value) =>
  typeof value === "object" && value !== null && !Array.isArray(value);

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
  const where = `${ctx.form}: ${at || "the file"}`;
  const fail = (problem) => ctx.errors.push(`${where} ${problem}`);
  const warn = (problem) => ctx.warnings.push(`${where} ${problem}`);
  /** Runs `rule.warn` only on a value without errors: those come first. */
  const warnIfValid = (errorsBefore) => {
    const problem =
      ctx.errors.length === errorsBefore && rule.warn?.(value, ctx);
    if (problem) warn(problem);
  };
  const tooLong = (text) =>
    `has ${length(text)} characters; shorten it to ${rule.max}`;

  switch (rule.type) {
    case "localized": {
      if (!isRecord(value)) {
        fail("is not a text in Russian and English; enter it in the form");
        return;
      }
      if (isBlank(value.ru)) fail("has no Russian text; fill it in");
      if (rule.requireEnglish && isBlank(value.en)) {
        fail("has no English text; add the translation");
      }
      for (const lang of ["ru", "en"]) {
        const text = value[lang];
        if (isBlank(text)) continue;
        if (typeof text !== "string") {
          fail(`(${lang}) is not text; enter it in the form`);
        } else if (length(text) > rule.max && !rule.cutToFit) {
          fail(`(${lang}) ${tooLong(text)}`);
        } else {
          const problem = rule.warn?.(text.trim());
          if (problem) warn(`(${lang}) ${problem}`);
        }
      }
      return;
    }
    case "plain":
      if (isBlank(value)) {
        if (rule.required) fail("is empty; fill it in");
      } else if (typeof value !== "string") {
        fail("is not text; enter it in the form");
      } else if (length(value) > rule.max) fail(tooLong(value));
      return;
    case "email":
      if (typeof value !== "string" || !EMAIL.test(value.trim())) {
        fail("is not an email address; write it like name@example.com");
      }
      return;
    case "phone":
      if (typeof value !== "string" || !PHONE.test(value)) {
        fail(
          "is not a phone number with the country code; write it like +1 (403) 614-0284",
        );
      }
      return;
    case "url":
      if (isBlank(value)) {
        if (rule.required) {
          fail("is empty; paste the full link, starting with https://");
        }
        return;
      }
      // Trimmed like the page trims it (siteFacts, news.ts): the form lets a
      // pasted link keep a no-break space or BOM around it, which new URL()
      // would reject while the page shows a working link.
      try {
        if (new URL(value.trim()).protocol !== "https:") {
          fail(
            "does not start with https://; copy the link from the browser's address bar",
          );
        }
      } catch {
        fail(
          "is not a web address; copy the full link from the browser's address bar",
        );
      }
      return;
    case "photo": {
      if (isBlank(value)) {
        if (rule.required) fail("has no photo; choose one");
        return;
      }
      const file = libraryPath(value);
      if (file === null) {
        fail(
          `is not a photo from the «${PHOTO_LIBRARY}» library; choose it again`,
        );
        return;
      }
      const trouble = photoTrouble(file, ctx.photos);
      if (!trouble) return;
      if (rule.missing) {
        warn(
          `uses ${file}, ${trouble.why}, so ${rule.missing}; ${trouble.fix}`,
        );
      } else {
        fail(`uses ${file}, ${trouble.why}; ${trouble.fix}`);
      }
      return;
    }
    case "choice":
      if (!rule.values.includes(value)) {
        fail(
          `must be one of: ${rule.values.join(", ")}; choose one in the form`,
        );
      }
      return;
    case "date":
      if (!isRealDate(value)) {
        fail("is not a date; pick one in the form (e.g. 2026-09-06)");
      }
      return;
    case "object": {
      if (!isRecord(value)) {
        fail(
          "is missing or has the wrong shape; restore it from the file's history on GitHub",
        );
        return;
      }
      const errorsBefore = ctx.errors.length;
      for (const [key, fieldRule] of Object.entries(rule.fields)) {
        check(value[key], fieldRule, at ? `${at}.${key}` : key, ctx);
      }
      warnIfValid(errorsBefore);
      return;
    }
    case "list": {
      if (!Array.isArray(value)) {
        fail("is not a list; restore it from the file's history on GitHub");
        return;
      }
      const errorsBefore = ctx.errors.length;
      if (value.length < rule.min) {
        fail(
          `has ${entries(value.length)}, fewer than ${rule.min}; add ${rule.min - value.length}`,
        );
      }
      if (value.length > rule.max) {
        fail(
          `has ${entries(value.length)}, more than ${rule.max}; delete ${value.length - rule.max}`,
        );
      }
      value.forEach((item, i) =>
        check(item, rule.item, `${at}[${i + 1}]`, ctx),
      );
      warnIfValid(errorsBefore);
      return;
    }
    default:
      throw new Error(`Unknown rule type: ${rule.type}`);
  }
}

/**
 * Keys in `value` that `rule` doesn't describe, e.g. ["subtitle",
 * "items[2].note"]. The forms never write them, but they keep any that are
 * already there (merge in .pages.yml), so a field removed from the forms
 * must also be deleted from the file by hand.
 * @returns {string[]} their locations
 */
export function unknownKeys(value, rule, at = "") {
  const inside = (key) => (at ? `${at}.${key}` : key);
  if (rule.type === "list" && Array.isArray(value)) {
    return value.flatMap((item, i) =>
      unknownKeys(item, rule.item, `${at}[${i + 1}]`),
    );
  }
  if (!isRecord(value)) return [];
  if (rule.type === "localized") {
    return Object.keys(value)
      .filter((key) => key !== "ru" && key !== "en")
      .map(inside);
  }
  if (rule.type !== "object") return [];
  return Object.entries(value).flatMap(([key, child]) =>
    Object.hasOwn(rule.fields, key)
      ? unknownKeys(child, rule.fields[key], inside(key))
      : [inside(key)],
  );
}

const visible = (names) => names.filter((name) => !name.startsWith("."));

/**
 * Files in content/ the site doesn't use: anything but the files in SCHEMA
 * and the two photo folders. No form creates them: they are left over from
 * older versions of the site or were added by hand.
 * @param {string[]} entries names in content/; a folder's may end in "/"
 * @returns {string[]} warnings
 */
export function unusedFiles(entries) {
  const used = new Set([...Object.keys(SCHEMA), "photos", "thumbs"]);
  return visible(entries)
    .filter((name) => !used.has(name.replace(/\/$/, "")))
    .map((name) => `content/${name} is not used by the site; delete it`);
}

/**
 * Hand-made squares (content/thumbs/) that belong to no photo in the
 * library. Deleting, renaming or moving a photo in Pages CMS leaves its
 * square behind, and editors can't remove it there: Pages CMS doesn't show
 * content/thumbs/. It does no harm, as the photo step reads only the squares
 * of the photos it finds, so it stays a warning for whoever looks after the
 * repository.
 * @param {{ photos: string[], thumbs: string[] }} folders names in
 *   content/photos/ and content/thumbs/
 * @returns {string[]} warnings
 */
export function unusedSquares({ photos, thumbs }) {
  const photoNames = new Set(photos.filter(isPhotoFile).map(baseName));
  return visible(thumbs)
    .filter(
      (name) => !(name.endsWith(".webp") && photoNames.has(baseName(name))),
    )
    .map(
      (name) =>
        `content/thumbs/${name}: no photo in the «${PHOTO_LIBRARY}» library has this square, so the site doesn't use it; it does no harm, delete it on GitHub when convenient`,
    );
}

/**
 * Checks the photo folder itself. A name the build can't use only means the
 * file is skipped: a warning, as is a folder, which the build doesn't look
 * into (content that uses such a photo gets its own message). Two files
 * that would produce the same web photo ("a.jpg" and "a.png") are an error:
 * one would replace the other on the page.
 * @param {string[]} files names in content/photos/; a folder's ends in "/"
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function checkPhotoFolder(files) {
  const errors = [];
  const warnings = [];
  const seen = new Map();
  const where = (file) => `«${PHOTO_LIBRARY}» (content/photos/${file})`;
  for (const file of visible(files)) {
    if (file.endsWith("/")) {
      warnings.push(
        `${where(file.slice(0, -1))}: the build doesn't look inside folders, so the site can't show the photos in this one; move them out of it, to the top level of the library`,
      );
      continue;
    }
    if (!isPhotoFile(file)) {
      warnings.push(
        `${where(file)}: the build skips this file because of its name; rename it to ${NAME_RULE}`,
      );
      continue;
    }
    const key = baseName(file).toLowerCase();
    if (seen.has(key)) {
      errors.push(
        `${where(file)}: same name as ${seen.get(key)} apart from the extension or capitals, so one would replace the other; rename or delete one of them`,
      );
    }
    seen.set(key, file);
  }
  return { errors, warnings };
}

/**
 * Checks every content file.
 * @param {Record<string, unknown>} files parsed JSON by file name ("hero.json");
 *   a missing file is undefined, an unreadable one an Error
 * @param {string[]} photoFiles names in content/photos/; a folder's ends in "/"
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function validateContent(files, photoFiles) {
  const { errors, warnings } = checkPhotoFolder(photoFiles);
  const photos = new Set(photoFiles);
  for (const [name, rule] of Object.entries(SCHEMA)) {
    const form = `«${FORMS[name]}» (content/${name})`;
    const data = files[name];
    if (data === undefined) {
      errors.push(
        `${form}: the file is missing; restore it from its history on GitHub`,
      );
    } else if (data instanceof Error) {
      errors.push(
        `${form}: not valid JSON (${data.message}); fix it, or restore the file from its history on GitHub`,
      );
    } else {
      check(data, rule, "", { form, errors, warnings, photos });
      for (const key of unknownKeys(data, rule)) {
        warnings.push(
          `${form}: ${key} is not used by the site; delete it from the file`,
        );
      }
    }
  }
  return { errors, warnings };
}
