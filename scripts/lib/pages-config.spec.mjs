import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { EMAIL, FORMS, PHONE, SCHEMA, TONES } from "./content.mjs";
import {
  MAX_INPUT_BYTES,
  PHOTO_LIBRARY,
  PHOTO_URL,
  isPhotoFile,
} from "./photos.mjs";

// Pages CMS refuses to save what its form rules forbid; the build refuses
// what SCHEMA forbids. Where only SCHEMA has a rule, an editor saves a
// mistake that stops the build, and never sees why. So the forms in
// .pages.yml must match SCHEMA field by field.

const ROOT = path.resolve(import.meta.dirname, "../..");
const config = parse(fs.readFileSync(path.join(ROOT, ".pages.yml"), "utf8"));

/** A field with its component's keys filled in, as Pages CMS reads it. */
function resolve(field) {
  if (!field.component) return field;
  const component = config.components?.[field.component];
  if (!component) throw new Error(`Unknown component: ${field.component}`);
  return { ...component, ...field };
}

/**
 * Pages CMS takes a text of only spaces as filled in, the build doesn't
 * (isBlank in content.mjs), so every required text needs a character other
 * than a space. Anchored at both ends, as the Pages CMS docs ask.
 */
const FILLED = "^\\s*\\S[\\s\\S]*$";

/**
 * A link the build can open: https://, a host, then no space (spaces around
 * it are fine, the site trims them). It may be empty, so an optional link
 * can be cleared. The build still parses every link, so a rare address only
 * the parser refuses (such as "https://site:abc") still stops the build.
 */
const LINK = "^(\\s*https://[^\\s/?#]+([/?#]\\S*)?\\s*)?$";

/** Bytes in a Pages CMS size such as "20MB" (units are powers of 1024). */
function bytes(size) {
  const match = /^(\d+)\s*(KB|MB|GB)?$/i.exec(String(size));
  if (!match) return NaN;
  const unit = { kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3 };
  return Number(match[1]) * (unit[match[2]?.toLowerCase()] ?? 1);
}

const isText = (field) => field.type === "string" || field.type === "text";

/** What is wrong with a field's pattern: not `regex`, or without a message. */
function patternProblem(field, regex) {
  if (field.pattern?.regex !== regex) {
    return `pattern ${field.pattern?.regex}, expected ${regex}`;
  }
  // Without one, Pages CMS says "has an invalid format", in English.
  if (!field.pattern.message) return "pattern needs a message for editors";
  return undefined;
}

/**
 * Compares one form field with its rule in SCHEMA and returns every
 * difference, e.g. "hero.json title.en: maxlength 90, SCHEMA allows 100".
 */
function differences(rawField, rule, at) {
  const field = resolve(rawField);
  const found = [];
  const differ = (what) => found.push(`${at}: ${what}`);
  const required = field.required === true;
  const expectRequired = (want) => {
    if (required !== want) {
      differ(want ? "must be required" : "must not be required");
    }
  };
  const expectPattern = (regex) => {
    const problem = patternProblem(field, regex);
    if (problem) differ(problem);
  };

  switch (rule.type) {
    case "localized": {
      // Pages CMS skips the checks inside an optional object once all of
      // it is empty, so a cleared text would pass the form.
      if (field.type !== "object")
        differ(`type ${field.type}, expected object`);
      expectRequired(true);
      const names = (field.fields ?? []).map((f) => f.name);
      if (names.join() !== "ru,en") differ(`fields ${names}, expected ru,en`);
      for (const sub of field.fields ?? []) {
        if (!isText(sub)) differ(`${sub.name} must be string or text`);
        if (sub.options?.maxlength !== rule.max) {
          differ(
            `${sub.name} maxlength ${sub.options?.maxlength}, SCHEMA allows ${rule.max}`,
          );
        }
        const want = sub.name === "ru" || rule.requireEnglish;
        if ((sub.required === true) !== want) {
          differ(`${sub.name} must ${want ? "" : "not "}be required`);
        }
        const problem = want && patternProblem(sub, FILLED);
        if (problem) differ(`${sub.name} ${problem}`);
      }
      break;
    }
    case "plain":
      if (!isText(field)) differ(`type ${field.type}, expected string`);
      expectRequired(rule.required);
      if (rule.required) expectPattern(FILLED);
      if (field.options?.maxlength !== rule.max) {
        differ(
          `maxlength ${field.options?.maxlength}, SCHEMA allows ${rule.max}`,
        );
      }
      break;
    case "email":
    case "phone":
      if (field.type !== "string")
        differ(`type ${field.type}, expected string`);
      expectRequired(true);
      expectPattern((rule.type === "email" ? EMAIL : PHONE).source);
      break;
    case "url":
      if (field.type !== "string")
        differ(`type ${field.type}, expected string`);
      expectRequired(rule.required);
      expectPattern(LINK);
      break;
    case "photo":
      if (field.type !== "image") differ(`type ${field.type}, expected image`);
      expectRequired(rule.required);
      if (field.options?.media !== "photos") {
        differ(`media ${field.options?.media}, expected photos`);
      }
      break;
    case "choice": {
      if (field.type !== "select")
        differ(`type ${field.type}, expected select`);
      expectRequired(true);
      // The documented {value, label} form: the label is what editors see.
      const options = field.options?.values ?? [];
      for (const option of options) {
        if (typeof option !== "object" || !option.value || !option.label) {
          differ(`option ${JSON.stringify(option)} needs a value and a label`);
        }
      }
      const values = options.map((option) => option.value).sort();
      if (values.join() !== [...rule.values].sort().join()) {
        differ(`options ${values}, SCHEMA allows ${[...rule.values].sort()}`);
      }
      break;
    }
    case "date":
      if (field.type !== "date") differ(`type ${field.type}, expected date`);
      expectRequired(true);
      if (field.options?.format !== "yyyy-MM-dd") {
        differ(`format ${field.options?.format}, expected yyyy-MM-dd`);
      }
      break;
    case "object":
      if (field.type !== "object")
        differ(`type ${field.type}, expected object`);
      expectRequired(true);
      found.push(...fieldDifferences(field.fields, rule.fields, at));
      break;
    case "list": {
      if (field.type !== "object")
        differ(`type ${field.type}, expected object`);
      // An empty required list is refused, so the list's own min sets the
      // lower bound. Pages CMS treats every entry as required.
      expectRequired(false);
      const min = field.list?.min ?? 0;
      const max = field.list?.max;
      if (min !== rule.min || max !== rule.max) {
        differ(`list ${min}–${max}, SCHEMA allows ${rule.min}–${rule.max}`);
      }
      found.push(
        ...fieldDifferences(field.fields, rule.item.fields, `${at}[]`),
      );
      break;
    }
    default:
      differ(`unknown rule type ${rule.type}`);
  }
  return found;
}

/** Compares a list of form fields with the fields of a SCHEMA object. */
function fieldDifferences(fields = [], ruleFields, at) {
  const found = [];
  const names = fields.map((field) => field.name);
  for (const name of Object.keys(ruleFields)) {
    if (!names.includes(name)) found.push(`${at}.${name}: no form field`);
  }
  for (const field of fields) {
    const rule = ruleFields[field.name];
    const where = at ? `${at}.${field.name}` : field.name;
    if (rule) found.push(...differences(field, rule, where));
    else found.push(`${where}: not in SCHEMA`);
  }
  return found;
}

const files = (config.content ?? []).map((entry) => ({
  entry,
  file: path.posix.relative("content", entry.path),
}));

describe(".pages.yml forms", () => {
  it("edit exactly the files in SCHEMA", () => {
    expect(files.map(({ file }) => file).sort()).toEqual(
      Object.keys(SCHEMA).sort(),
    );
  });

  it("are named as the content check names them", () => {
    for (const { entry, file } of files) {
      expect(entry.label, file).toBe(FORMS[file]);
    }
    expect(Object.keys(FORMS).sort()).toEqual(Object.keys(SCHEMA).sort());
  });

  it("are listed in the order of the page, as FORMS lists them", () => {
    expect(files.map(({ file }) => file)).toEqual(Object.keys(FORMS));
  });

  it("have the fields and rules of SCHEMA", () => {
    const found = files.flatMap(({ entry, file }) =>
      fieldDifferences(entry.fields, SCHEMA[file].fields, file),
    );
    expect(found).toEqual([]);
  });

  it("edit JSON files that can't be deleted, keeping what they don't show", () => {
    for (const { entry, file } of files) {
      expect(entry.type, file).toBe("file");
      expect(entry.format, file).toBe("json");
      expect(entry.operations?.delete, file).toBe(false);
    }
    // Without merging, Pages CMS drops empty lists: deleting the last
    // announcement would remove "items" and break the build.
    expect(config.settings?.content?.merge).toBe(true);
  });
});

describe(".pages.yml photo library", () => {
  const media = config.media ?? [];
  const photos = media.find((library) => library.name === "photos");

  it("is the only library, where the photo step looks", () => {
    expect(media).toHaveLength(1);
    expect(photos.label).toBe(PHOTO_LIBRARY);
    expect(photos.input).toBe("content/photos");
    expect(photos.output).toBe(PHOTO_URL);
  });

  it("takes only files the photo step can process, under generated names", () => {
    for (const extension of photos.extensions) {
      expect(isPhotoFile(`photo.${extension}`), extension).toBe(true);
    }
    expect(photos.rename).toBe("random");
    expect(bytes(photos.maxsize)).toBe(MAX_INPUT_BYTES);
  });
});

describe("the form comparison", () => {
  it("finds a form that allows more than SCHEMA", () => {
    const field = {
      name: "title",
      type: "object",
      fields: [
        { name: "ru", type: "string", options: { maxlength: 120 } },
        { name: "en", type: "string", options: { maxlength: 100 } },
      ],
    };
    expect(
      differences(field, SCHEMA["hero.json"].fields.title, "hero.json title"),
    ).toEqual([
      "hero.json title: must be required",
      "hero.json title: ru maxlength 120, SCHEMA allows 100",
      "hero.json title: ru must be required",
      `hero.json title: ru pattern undefined, expected ${FILLED}`,
      "hero.json title: en must be required",
      `hero.json title: en pattern undefined, expected ${FILLED}`,
    ]);
  });

  it("finds a required text or a link without its pattern, or a pattern without a message", () => {
    const rules = SCHEMA["site.json"].fields;
    const city = { name: "city", type: "string", required: true };
    expect(
      differences(
        { ...city, options: { maxlength: 60 } },
        rules.address.fields.city,
        "city",
      ),
    ).toEqual([`city: pattern undefined, expected ${FILLED}`]);
    expect(
      differences(
        {
          ...city,
          options: { maxlength: 60 },
          pattern: { regex: FILLED },
        },
        rules.address.fields.city,
        "city",
      ),
    ).toEqual(["city: pattern needs a message for editors"]);
    expect(
      differences(
        {
          name: "google",
          type: "string",
          required: true,
          pattern: { regex: "^(https://.*)?$", message: "https://" },
        },
        rules.links.fields.google,
        "links.google",
      ),
    ).toEqual([`links.google: pattern ^(https://.*)?$, expected ${LINK}`]);
  });

  it("finds missing fields, extra fields and other choices", () => {
    const fields = [
      { name: "badge", component: "badge" },
      { name: "title", component: "line60" },
      {
        name: "tone",
        type: "select",
        required: true,
        options: {
          values: [{ value: "orange", label: "Оранжевый" }, { value: "pink" }],
        },
      },
      { name: "note", type: "string" },
    ];
    const rule = SCHEMA["levels.json"].fields.items.item;
    expect(fieldDifferences(fields, rule.fields, "levels.json")).toEqual([
      "levels.json.text: no form field",
      'levels.json.tone: option {"value":"pink"} needs a value and a label',
      `levels.json.tone: options orange,pink, SCHEMA allows ${[...TONES].sort()}`,
      "levels.json.note: not in SCHEMA",
    ]);
  });
});

describe("the form patterns", () => {
  it("refuse a text of only spaces, as the build does", () => {
    const filled = new RegExp(FILLED);
    for (const text of ["Текст", "  a  ", "строка\nстрока", "🎄"]) {
      expect(filled.test(text), text).toBe(true);
    }
    for (const text of ["", "   ", "\n", " \t\n ", "\u00a0"]) {
      expect(filled.test(text), JSON.stringify(text)).toBe(false);
    }
  });

  it("take a full https link and refuse what the build can't open", () => {
    const link = new RegExp(LINK);
    for (const url of [
      "https://www.facebook.com/kolibri",
      "https://maps.app.goo.gl/abc?g=1#top",
      " https://www.libib.com/u/kolibri ",
      "",
    ]) {
      expect(link.test(url), url).toBe(true);
    }
    for (const url of [
      "https://",
      "https://exa mple.com",
      "https://www.facebook.com/kolibri school",
      "http://www.facebook.com/kolibri",
      "www.facebook.com/kolibri",
      "   ",
    ]) {
      expect(link.test(url), url).toBe(false);
    }
  });
});
