import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ICON_NAMES,
  SCHEMA,
  checkPhotoFolder,
  unknownKeys,
  unusedFiles,
  unusedSquares,
  validateContent,
} from "./content.mjs";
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
    "why-us.json": {
      items: [
        {
          icon: "heart",
          title: text("Как дома", "Like home"),
          text: text("Тёплая атмосфера", "A warm atmosphere"),
        },
      ],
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

/** An announcement as the form saves it; `change` edits it. */
function announcement(change = () => {}) {
  const item = {
    date: "2026-09-06",
    title: text("Концерт", "Concert"),
    text: text("Ждём всех в субботу.", "See you on Saturday."),
    photo: "",
    link: "",
  };
  change(item);
  return item;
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

  it("requires both languages and names the form to fix it in", () => {
    const { errors, warnings } = checkWith((f) => {
      f["hero.json"].title.ru = " ";
      f["hero.json"].lead.en = "";
      f["reviews.json"].items[0].review = { ru: "Спасибо!" };
    });
    expect(errors).toEqual([
      "«Главный экран» (content/hero.json): title has no Russian text; fill it in",
      "«Главный экран» (content/hero.json): lead has no English text; add the translation",
      "«Отзывы родителей» (content/reviews.json): items[1].review has no English text; add the translation",
    ]);
    expect(warnings).toEqual([]);
  });

  it("lets an announcement stay in Russian, but not half-translated", () => {
    const russianOnly = announcement((item) => {
      item.title.en = "";
      item.text.en = "";
    });
    const titleOnly = announcement((item) => {
      item.text.en = " ";
    });
    const { errors, warnings } = checkWith((f) => {
      f["announcements.json"].items = [russianOnly, titleOnly];
    });
    expect(errors).toEqual([]);
    expect(warnings).toEqual([
      "«Объявления» (content/announcements.json): items[2] has English in only one of the title and the text; fill in both, or neither (the English page then shows it in Russian)",
    ]);
  });

  it("enforces length limits, counting an emoji as one character", () => {
    const { errors } = checkWith((f) => {
      const level = f["levels.json"].items[0];
      f["levels.json"].items = [
        { ...level, badge: text("12345", "1") },
        { ...level, badge: text("🎄🎄🎄", "2") },
      ];
      f["site.json"].address.street = "x".repeat(81);
    });
    expect(errors).toEqual([
      "«Контакты и ссылки» (content/site.json): address.street has 81 characters; shorten it to 80",
      "«Уровни классов» (content/levels.json): items[1].badge (ru) has 5 characters; shorten it to 4",
    ]);
  });

  it("accepts only https links, real email addresses and full phone numbers", () => {
    const { errors } = checkWith((f) => {
      f["site.json"].phone = "614-0284";
      f["site.json"].whatsapp = "1 (403) 555-0100";
      f["site.json"].email = "kolibri at gmail";
      f["site.json"].links.facebook = "http://facebook.com/kolibri";
      f["site.json"].links.google = "maps.example.com";
      f["site.json"].links.library = " ";
    });
    const form = "«Контакты и ссылки» (content/site.json)";
    expect(errors).toEqual([
      `${form}: phone is not a phone number with the country code; write it like +1 (403) 614-0284`,
      `${form}: whatsapp is not a phone number with the country code; write it like +1 (403) 614-0284`,
      `${form}: email is not an email address; write it like name@example.com`,
      `${form}: links.facebook does not start with https://; copy the link from the browser's address bar`,
      `${form}: links.google is not a web address; copy the full link from the browser's address bar`,
      `${form}: links.library is empty; paste the full link, starting with https://`,
    ]);
  });

  it("accepts a link with the spaces a paste can bring around it", () => {
    const { errors } = checkWith((f) => {
      f["site.json"].links.facebook = " https://www.facebook.com/example ";
      f["site.json"].links.google = "﻿https://maps.example.com/school";
    });
    expect(errors).toEqual([]);
  });

  it("takes a phone number as people write it, with the country code", () => {
    const valid = ["+1 (403) 614-0284", "+14036140284", "+7 912 345-67-89"];
    const invalid = [
      "+1 403",
      "+1 (403) 614-0284 ext 2",
      "+1 (403) 614-0284-123456",
    ];
    for (const phone of [...valid, ...invalid]) {
      const { errors } = checkWith((f) => {
        f["site.json"].phone = phone;
      });
      expect(errors.length, phone).toBe(invalid.includes(phone) ? 1 : 0);
    }
  });

  it("requires photos from the photo library, and the hero photo in it", () => {
    const { errors } = checkWith((f) => {
      f["hero.json"].photo = "/photos/missing.jpg";
      f["gallery.json"].items[0].photo = "";
      f["gallery.json"].items[1].photo = "/gallery/old.webp";
    });
    expect(errors).toEqual([
      "«Главный экран» (content/hero.json): photo uses missing.jpg, which is not in the «Фото» library (content/photos); choose another photo or upload it again",
      "«Фотогалерея» (content/gallery.json): items[1].photo has no photo; choose one",
      "«Фотогалерея» (content/gallery.json): items[2].photo is not a photo from the «Фото» library; choose it again",
    ]);
    expect(
      checkWith((f) => {
        f["hero.json"].photo = "";
      }).errors,
    ).toEqual([
      "«Главный экран» (content/hero.json): photo has no photo; choose one",
    ]);
  });

  it("stops on a hero photo renamed or moved into a folder in the library, saying how to fix it", () => {
    const heroWith = (photo) =>
      checkWith((f) => {
        f["hero.json"].photo = photo;
      }).errors;
    expect(heroWith("/photos/Ёлка 2026.webp")).toEqual([
      `«Главный экран» (content/hero.json): photo uses Ёлка 2026.webp, a name the build can't use; rename it in the «Фото» library to Latin letters, digits, "-" or "_", with .jpg, .png or .webp, then choose it again`,
    ]);
    expect(heroWith("/photos/2026/stage.webp")).toEqual([
      "«Главный экран» (content/hero.json): photo uses 2026/stage.webp, which is in a folder of the «Фото» library, and the build doesn't look inside folders; move it out of the folder, then choose it again",
    ]);
  });

  it("only warns about a gallery or news photo gone from the library: the page leaves it out", () => {
    const { errors, warnings } = checkWith((f) => {
      f["gallery.json"].items[1].photo = "/photos/gone.jpg";
      f["announcements.json"].items = [
        announcement((item) => {
          item.photo = "/photos/gone.jpg";
        }),
      ];
    });
    expect(errors).toEqual([]);
    expect(warnings).toEqual([
      "«Фотогалерея» (content/gallery.json): items[2].photo uses gone.jpg, which is not in the «Фото» library (content/photos), so the page leaves this photo out; choose another photo or upload it again",
      "«Фотогалерея» (content/gallery.json): items has 1 photo to show, an odd number: on phones the last one sits alone in its row; add or remove a photo",
      "«Объявления» (content/announcements.json): items[1].photo uses gone.jpg, which is not in the «Фото» library (content/photos), so the card shows no photo; choose another photo or upload it again",
    ]);
    const allGone = checkWith((f) => {
      for (const item of f["gallery.json"].items)
        item.photo = "/photos/gone.jpg";
    });
    expect(allGone.errors).toEqual([]);
    expect(allGone.warnings.at(-1)).toBe(
      "«Фотогалерея» (content/gallery.json): items has no photo left in the «Фото» library, so the page hides the gallery; upload the photos again",
    );
  });

  it("only warns about a gallery or news photo renamed or moved into a folder in the library", () => {
    // Pages CMS saves any name and any folder of its library; the photo
    // step skips them, so the page leaves the photo out.
    const { errors, warnings } = checkWith((f) => {
      f["gallery.json"].items.push(
        { photo: "/photos/Ёлка 2026.webp", alt: text("Ёлка", "Tree") },
        { photo: "/photos/2026/class.jpg", alt: text("Класс", "Class") },
      );
      f["announcements.json"].items = [
        announcement((item) => {
          item.photo = "/photos/2026/class.jpg";
        }),
      ];
    });
    expect(errors).toEqual([]);
    expect(warnings).toEqual([
      `«Фотогалерея» (content/gallery.json): items[3].photo uses Ёлка 2026.webp, a name the build can't use, so the page leaves this photo out; rename it in the «Фото» library to Latin letters, digits, "-" or "_", with .jpg, .png or .webp, then choose it again`,
      "«Фотогалерея» (content/gallery.json): items[4].photo uses 2026/class.jpg, which is in a folder of the «Фото» library, and the build doesn't look inside folders, so the page leaves this photo out; move it out of the folder, then choose it again",
      "«Объявления» (content/announcements.json): items[1].photo uses 2026/class.jpg, which is in a folder of the «Фото» library, and the build doesn't look inside folders, so the card shows no photo; move it out of the folder, then choose it again",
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
        announcement((item) => {
          item.date = "2026-02-30";
        }),
      ];
    });
    expect(errors).toEqual([
      "«Направления и библиотека» (content/programs.json): items has 6 entries, more than 5; delete 1",
      `«Направления и библиотека» (content/programs.json): items[1].icon must be one of: ${ICON_NAMES.join(", ")}; choose one in the form`,
      "«Уровни классов» (content/levels.json): items[1].tone must be one of: orange, teal; choose one in the form",
      "«Фотогалерея» (content/gallery.json): items has 1 entry, fewer than 2; add 1",
      "«Объявления» (content/announcements.json): items[1].date is not a date; pick one in the form (e.g. 2026-09-06)",
    ]);
  });

  it("takes 1 to 8 Why us reasons, each with an icon and both languages", () => {
    const form = "«Почему выбирают нас» (content/why-us.json)";
    const reasons = (count) =>
      Array.from({ length: count }, () => ({
        icon: "star",
        title: text("Таланты", "Talents"),
        text: text("Концерты", "Concerts"),
      }));
    expect(
      checkWith((f) => {
        f["why-us.json"].items = reasons(8);
      }),
    ).toEqual({ errors: [], warnings: [] });
    expect(
      checkWith((f) => {
        f["why-us.json"].items = [];
      }).errors,
    ).toEqual([`${form}: items has 0 entries, fewer than 1; add 1`]);
    const { errors, warnings } = checkWith((f) => {
      const items = reasons(9);
      items[0].icon = "rocket";
      items[1].text.en = " ";
      items[2].title.ru = "Т".repeat(41);
      f["why-us.json"].items = items;
    });
    expect(errors).toEqual([
      `${form}: items has 9 entries, more than 8; delete 1`,
      `${form}: items[1].icon must be one of: ${ICON_NAMES.join(", ")}; choose one in the form`,
      `${form}: items[2].text has no English text; add the translation`,
      `${form}: items[3].title (ru) has 41 characters; shorten it to 40`,
    ]);
    expect(warnings).toEqual([]);
  });

  it("reports a missing, broken or misshapen file", () => {
    const files = validContent();
    delete files["reviews.json"];
    files["site.json"] = new SyntaxError("Unexpected token");
    files["levels.json"] = { items: { badge: "1" } };
    files["programs.json"].library = "Библиотека";
    expect(validateContent(files, PHOTOS).errors).toEqual([
      "«Контакты и ссылки» (content/site.json): not valid JSON (Unexpected token); fix it, or restore the file from its history on GitHub",
      "«Направления и библиотека» (content/programs.json): library is missing or has the wrong shape; restore it from the file's history on GitHub",
      "«Уровни классов» (content/levels.json): items is not a list; restore it from the file's history on GitHub",
      "«Отзывы родителей» (content/reviews.json): the file is missing; restore it from its history on GitHub",
    ]);
  });

  it("only warns when the page still works", () => {
    const longText = Array.from({ length: 6 }, (_, i) => `Строка ${i + 1}`);
    // Over the form's 180 characters: only a hand edit gets there, and the
    // card cuts it like any text too long for it.
    const overLimit = Array.from({ length: 40 }, () => "слово").join(" ");
    const { errors, warnings } = checkWith((f) => {
      f["gallery.json"].items.push({ ...f["gallery.json"].items[0] });
      f["announcements.json"].items = [
        announcement((item) => {
          item.text.ru = longText.join("\n");
        }),
        announcement((item) => {
          item.text.ru = overLimit;
        }),
      ];
      f["hero.json"].subtitle = text("Школа", "School");
      f["levels.json"].items[0].badge.de = "1";
    });
    expect(errors).toEqual([]);
    expect(warnings).toEqual([
      "«Главный экран» (content/hero.json): subtitle is not used by the site; delete it from the file",
      "«Уровни классов» (content/levels.json): items[1].badge.de is not used by the site; delete it from the file",
      "«Фотогалерея» (content/gallery.json): items has 3 photos to show, an odd number: on phones the last one sits alone in its row; add or remove a photo",
      expect.stringMatching(
        /^«Объявления» \(content\/announcements\.json\): items\[1\]\.text \(ru\) is longer than a news card shows .*, so the card ends at «.*Строка 5…»; shorten it$/s,
      ),
      expect.stringMatching(
        /^«Объявления» \(content\/announcements\.json\): items\[2\]\.text \(ru\) is longer than a news card shows .*, so the card ends at «.*слово…»; shorten it$/,
      ),
    ]);
  });
});

describe("checkPhotoFolder", () => {
  it("skips names the build can't use, and stops on names that would clash", () => {
    expect(
      checkPhotoFolder([
        "a.jpg",
        "A.png",
        "my photo.jpg",
        "b-thumb.webp",
        "2026/",
        ".DS_Store",
      ]),
    ).toEqual({
      errors: [
        "«Фото» (content/photos/A.png): same name as a.jpg apart from the extension or capitals, so one would replace the other; rename or delete one of them",
      ],
      warnings: [
        '«Фото» (content/photos/my photo.jpg): the build skips this file because of its name; rename it to Latin letters, digits, "-" or "_", with .jpg, .png or .webp',
        '«Фото» (content/photos/b-thumb.webp): the build skips this file because of its name; rename it to Latin letters, digits, "-" or "_", with .jpg, .png or .webp',
        "«Фото» (content/photos/2026): the build doesn't look inside folders, so the site can't show the photos in this one; move them out of it, to the top level of the library",
      ],
    });
  });
});

describe("unusedFiles", () => {
  it("lists files in content/ that no form edits", () => {
    expect(
      unusedFiles([
        ...Object.keys(SCHEMA),
        "photos/",
        "thumbs",
        "old-page.json",
        "drafts/",
        ".DS_Store",
      ]),
    ).toEqual([
      "content/old-page.json is not used by the site; delete it",
      "content/drafts/ is not used by the site; delete it",
    ]);
  });
});

describe("unusedSquares", () => {
  it("lists hand-made squares without their photo, such as one deleted in Pages CMS", () => {
    expect(
      unusedSquares({
        photos: ["stage.webp", "class.jpg", "2026/"],
        thumbs: ["stage.webp", "class.webp", "old.webp", "class.png"],
      }),
    ).toEqual([
      "content/thumbs/old.webp: no photo in the «Фото» library has this square, so the site doesn't use it; it does no harm, delete it on GitHub when convenient",
      "content/thumbs/class.png: no photo in the «Фото» library has this square, so the site doesn't use it; it does no harm, delete it on GitHub when convenient",
    ]);
  });
});

// The one test that reads content/: it checks only which files and fields
// exist, never their values. No form can add a file to content/ or a field,
// so a valid save can't break it; a file or field left over from an older
// version can. Squares in content/thumbs/ are left out: deleting, renaming
// or moving a photo in Pages CMS leaves its square behind, which editors
// can't delete (unusedSquares only warns about it).
describe("content/", () => {
  const dir = path.join(ROOT, "content");
  const read = (name) =>
    JSON.parse(fs.readFileSync(path.join(dir, name), "utf8"));

  it("has no files the site doesn't use", () => {
    expect(unusedFiles(fs.readdirSync(dir))).toEqual([]);
  });

  it("has no fields the site doesn't use", () => {
    const unknown = Object.entries(SCHEMA).flatMap(([name, rule]) =>
      unknownKeys(read(name), rule).map((key) => `${name}: ${key}`),
    );
    expect(unknown).toEqual([]);
  });
});

describe("icon list", () => {
  it("draws every icon the content check allows, and no others", () => {
    expect(Object.keys(ICONS).sort()).toEqual([...ICON_NAMES].sort());
  });
});
