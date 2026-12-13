import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ICON_NAMES, checkPhotoFolder, validateContent } from "./content.mjs";
import { ICONS } from "../../client/lib/icons.ts";

const ROOT = path.resolve(import.meta.dirname, "../..");

// Fixtures, not content/*.json: the real content changes with every Pages
// CMS save, and `pnpm check-content` checks it before every build.
const PHOTOS = ["stage.webp", "class.jpg"];

const text = (ru, en) => ({ ru, en });

/** Small content that passes the check; each test breaks a copy of it. */
function validContent() {
  return {
    "site.json": {
      phone: "+1 (403) 555-0100",
      whatsapp: "+1 (403) 555-0100",
      email: "school@example.com",
      address: {
        street: "1 Main St SE",
        unit: "Unit 2",
        city: "Calgary",
        region: "AB",
        postalCode: "T2J 0P8",
      },
      links: {
        facebook: "https://www.facebook.com/example",
        instagram: "",
        google: "https://maps.example.com/school",
        library: "https://library.example.com/school",
      },
      seo: {
        title: text("Школа", "School"),
        description: text("Уроки русского", "Russian lessons"),
      },
    },
    "hero.json": {
      title: text("Русский язык", "Russian"),
      lead: text("Учим читать", "We teach reading"),
      photo: "/photos/stage.webp",
      photoAlt: text("Дети на сцене", "Children on stage"),
      facts: {
        schedule: {
          value: text("По субботам", "Saturdays"),
          label: text("9:00–16:00", "9 a.m.–4 p.m."),
        },
        ages: {
          value: text("4–18 лет", "Ages 4–18"),
          label: text("Дети", "Kids"),
        },
        levels: {
          value: text("4 уровня", "4 levels"),
          label: text("От букв до РКИ", "From letters to RFL"),
        },
        area: text("Calgary SE", "Calgary SE"),
      },
    },
    "programs.json": {
      items: [
        {
          icon: "book-open",
          title: text("Чтение", "Reading"),
          text: text("Книги и стихи", "Books and poems"),
        },
      ],
      library: {
        title: text("Библиотека", "Library"),
        text: text("Каталог книг", "Book catalog"),
      },
    },
    "levels.json": {
      items: [
        {
          badge: text("1", "1"),
          title: text("Первые шаги", "First steps"),
          text: text("Буквы", "Letters"),
          tone: "orange",
        },
      ],
    },
    "reviews.json": {
      items: [
        { name: text("Анна", "Anna"), review: text("Спасибо!", "Thanks!") },
      ],
    },
    "gallery.json": {
      items: [
        { photo: "/photos/stage.webp", alt: text("Сцена", "Stage") },
        { photo: "/photos/class.jpg", alt: text("Класс", "Class") },
      ],
    },
    "announcements.json": { items: [] },
  };
}

/** Runs the check after `change` edits a copy of the valid content. */
function checkWith(change) {
  const files = validContent();
  change(files);
  return validateContent(files, PHOTOS);
}

describe("validateContent", () => {
  it("passes complete content without warnings", () => {
    expect(validateContent(validContent(), PHOTOS)).toEqual({
      errors: [],
      warnings: [],
    });
  });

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
      const level = f["levels.json"].items[0];
      f["levels.json"].items = [
        { ...level, badge: text("12345", "1") },
        { ...level, badge: text("🎄🎄🎄", "2") },
      ];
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
      const program = f["programs.json"].items[0];
      f["programs.json"].items = Array.from({ length: 6 }, () => ({
        ...program,
      }));
      f["programs.json"].items[0].icon = "rocket";
      f["levels.json"].items[0].tone = "pink";
      f["gallery.json"].items.length = 1;
      f["announcements.json"].items = [
        {
          date: "2026-02-30",
          title: text("Концерт", "Concert"),
          text: text("Ждём всех", "See you"),
          photo: "",
          link: "",
        },
      ];
    });
    expect(errors).toEqual([
      "content/programs.json: items has 6 entries; the limit is 5",
      `content/programs.json: items[1].icon must be one of: ${ICON_NAMES.join(", ")}`,
      "content/levels.json: items[1].tone must be one of: orange, teal",
      "content/gallery.json: items needs at least 2 entries",
      "content/announcements.json: items[1].date must be a date like 2026-09-06",
    ]);
  });

  it("reports a missing or broken file", () => {
    const files = validContent();
    delete files["reviews.json"];
    files["site.json"] = new SyntaxError("Unexpected token");
    expect(validateContent(files, PHOTOS).errors).toEqual([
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
    const offered = [...block.matchAll(/value: ([a-z-]+)/g)].map((m) => m[1]);
    expect(offered.sort()).toEqual([...ICON_NAMES].sort());
  });
});
