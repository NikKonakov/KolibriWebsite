import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ICON_NAMES,
  SCHEMA,
  checkPhotoFolder,
  validateContent,
} from "./content.mjs";
import { ICONS } from "../../client/lib/icons.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");
const readJson = (name) =>
  JSON.parse(fs.readFileSync(path.join(ROOT, "content", name), "utf8"));
const realFiles = () =>
  Object.fromEntries(Object.keys(SCHEMA).map((name) => [name, readJson(name)]));
const realPhotos = fs.readdirSync(path.join(ROOT, "content/photos"));

/** Runs the check on the real content after `change` edits a copy of it. */
function checkWith(change) {
  const files = structuredClone(realFiles());
  change(files);
  return validateContent(files, realPhotos);
}

describe("the real content", () => {
  it("passes the check, with every text translated", () => {
    expect(validateContent(realFiles(), realPhotos)).toEqual({
      errors: [],
      warnings: [],
    });
  });
});

describe("validateContent", () => {
  it("requires the Russian text and lists missing English as a warning", () => {
    const { errors, warnings } = checkWith((f) => {
      f["hero.json"].title.ru = " ";
      f["hero.json"].lead.en = "";
    });
    expect(errors).toEqual(["content/hero.json: title needs the Russian text"]);
    expect(warnings).toEqual([
      "content/hero.json: lead has no English text yet (the English page shows the Russian one)",
    ]);
  });

  it("enforces length limits, counting an emoji as one character", () => {
    const { errors } = checkWith((f) => {
      f["levels.json"].items[0].badge.ru = "12345";
      f["levels.json"].items[1].badge.ru = "🎄🎄🎄";
    });
    expect(errors).toEqual([
      "content/levels.json: items[1].badge (ru) is 5 characters long; the limit is 4",
    ]);
  });

  it("accepts only https links, real email addresses and full phone numbers", () => {
    const { errors } = checkWith((f) => {
      f["site.json"].links.facebook = "http://facebook.com/kolibri";
      f["site.json"].links.instagram = "";
      f["site.json"].email = "kolibri at gmail";
      f["site.json"].phone = "614-0284";
    });
    expect(errors).toEqual([
      "content/site.json: phone must be a phone number with the country code, e.g. +1 (403) 614-0284",
      "content/site.json: email must be an email address, e.g. name@example.com",
      "content/site.json: links.facebook must start with https://",
    ]);
  });

  it("requires photos that are in the photo folder", () => {
    const { errors } = checkWith((f) => {
      f["gallery.json"].items[0].photo = "/photos/missing.jpg";
      f["gallery.json"].items[1].photo = "/gallery/old.webp";
      f["hero.json"].photo = "";
    });
    expect(errors).toEqual([
      "content/hero.json: photo needs a photo",
      "content/gallery.json: items[1].photo refers to a photo that is not in content/photos: missing.jpg",
      "content/gallery.json: items[2].photo must be a photo from the photo library (/photos/…)",
    ]);
  });

  it("checks icons, badge colours, list sizes and dates", () => {
    const { errors } = checkWith((f) => {
      f["why-us.json"].items[0].icon = "rocket";
      f["levels.json"].items[0].tone = "pink";
      f["programs.json"].items = [];
      f["announcements.json"].items = [
        {
          date: "2026-02-30",
          title: { ru: "Концерт", en: "Concert" },
          text: { ru: "Ждём всех", en: "See you" },
          photo: "",
          link: "",
        },
      ];
    });
    expect(errors).toEqual([
      `content/why-us.json: items[1].icon must be one of: ${ICON_NAMES.join(", ")}`,
      "content/programs.json: items needs at least 1 entries",
      "content/levels.json: items[1].tone must be one of: orange, teal",
      "content/announcements.json: items[1].date must be a date like 2026-09-06",
    ]);
  });

  it("reports a missing or broken file", () => {
    const files = realFiles();
    delete files["reviews.json"];
    files["site.json"] = new SyntaxError("Unexpected token");
    expect(validateContent(files, realPhotos).errors).toEqual([
      "content/site.json: not valid JSON (Unexpected token)",
      "content/reviews.json: file is missing",
    ]);
  });
});

describe("checkPhotoFolder", () => {
  it("flags names the build can't use and names that would clash", () => {
    expect(
      checkPhotoFolder([
        "a.jpg",
        "A.png",
        "my photo.jpg",
        "b-thumb.webp",
        ".DS_Store",
      ]),
    ).toEqual([
      "content/photos/A.png: same name as a.jpg; rename one of them",
      'content/photos/my photo.jpg: unusable name; use letters, digits, "-" or "_" and a .jpg, .png or .webp file',
      'content/photos/b-thumb.webp: unusable name; use letters, digits, "-" or "_" and a .jpg, .png or .webp file',
    ]);
  });
});

describe("icon list", () => {
  it("draws every icon the content check allows, and no others", () => {
    expect(Object.keys(ICONS).sort()).toEqual([...ICON_NAMES].sort());
  });

  it("offers the same icons in the Pages CMS form", () => {
    const config = fs.readFileSync(path.join(ROOT, ".pages.yml"), "utf8");
    // The values of the "icon" component, up to the next component ("photo").
    const block = config.slice(
      config.indexOf("\n  icon:"),
      config.indexOf("\n  photo:"),
    );
    const offered = [...block.matchAll(/name: ([a-z-]+)/g)].map((m) => m[1]);
    expect(offered.sort()).toEqual([...ICON_NAMES].sort());
  });
});
