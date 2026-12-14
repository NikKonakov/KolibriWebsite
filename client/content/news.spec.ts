import { describe, expect, it, vi } from "vitest";
import { dictionaries } from "@/i18n/translations";
import type { AnnouncementContent } from "./editable";
import {
  announcementNews,
  isInLanguage,
  languageNote,
  linkLabel,
  type NewsItem,
} from "./news";

// A photo library with one photo, as the photo step leaves it.
vi.mock("./photos", () => ({
  hasPhoto: (path: string) => path === "/photos/stage.jpg",
  photoFile: (path: string) => ({ src: path.replace(/\.jpg$/, ".webp") }),
}));

/** An announcement as Pages CMS saves it; `change` edits it. */
function announcement(
  change: (item: AnnouncementContent) => void = () => {},
): AnnouncementContent {
  const item: AnnouncementContent = {
    date: "2026-09-06",
    title: { ru: "Концерт", en: "Concert" },
    text: { ru: "Ждём всех в субботу.", en: "See you on Saturday." },
    photo: "",
    link: "",
  };
  change(item);
  return item;
}

describe("announcementNews", () => {
  it("shows a translated announcement in both languages", () => {
    const item = announcementNews(announcement());
    expect(isInLanguage(item, "en")).toBe(true);
    expect(item.title).toEqual({ ru: "Концерт", en: "Concert" });
    expect(item.text).toEqual({
      ru: "Ждём всех в субботу.",
      en: "See you on Saturday.",
    });
  });

  it("shows it in Russian on the English page unless its title and text are both translated", () => {
    const halfOrNone: ((item: AnnouncementContent) => void)[] = [
      (item) => (item.title.en = ""),
      (item) => (item.text.en = "  "),
      (item) => (item.title = { ru: "Концерт" }),
      (item) => (item.title.en = item.text.en = null),
    ];
    for (const change of halfOrNone) {
      const item = announcementNews(announcement(change));
      expect(isInLanguage(item, "en")).toBe(false);
      expect(isInLanguage(item, "ru")).toBe(true);
      expect(item.title).toEqual({ ru: "Концерт" });
      expect(item.text).toEqual({ ru: "Ждём всех в субботу." });
    }
  });

  it("shows a photo from the library, and leaves out one that is gone", () => {
    const withPhoto = (photo: string | null) =>
      announcementNews(announcement((item) => (item.photo = photo)));
    expect(withPhoto("/photos/stage.jpg").image).toBe("/photos/stage.webp");
    expect(withPhoto("/photos/gone.jpg")).not.toHaveProperty("image");
    expect(withPhoto(null)).not.toHaveProperty("image");
  });

  it("links only when the link field is filled in", () => {
    const withLink = (link: string | null) =>
      announcementNews(announcement((item) => (item.link = link)));
    expect(withLink(" https://example.com/event ").link).toBe(
      "https://example.com/event",
    );
    expect(withLink(" ")).not.toHaveProperty("link");
    expect(withLink(null)).not.toHaveProperty("link");
  });
});

describe("languageNote", () => {
  const post: NewsItem = {
    date: "2026-09-01",
    title: { ru: "Пижамный день" },
    text: { ru: "Фото с праздника." },
  };
  const translated = announcementNews(announcement());
  const russianOnly = announcementNews(
    announcement((item) => (item.title.en = item.text.en = "")),
  );
  const { en, ru } = dictionaries;

  it("names Facebook only when every card in Russian is a Facebook post", () => {
    expect(languageNote([post, translated], "en", en.news)).toBe(
      en.news.otherLanguageNote,
    );
  });

  it("says only that some news is in Russian when an announcement is", () => {
    expect(en.news.untranslatedNote).toBeTruthy();
    expect(languageNote([russianOnly, translated], "en", en.news)).toBe(
      en.news.untranslatedNote,
    );
    expect(languageNote([post, russianOnly], "en", en.news)).toBe(
      en.news.untranslatedNote,
    );
  });

  it("adds no note when every card is in the page's language", () => {
    expect(languageNote([translated], "en", en.news)).toBeUndefined();
    expect(languageNote([post, russianOnly], "ru", ru.news)).toBeUndefined();
    expect(languageNote([], "en", en.news)).toBeUndefined();
  });
});

describe("linkLabel", () => {
  it("says «Читать в Facebook» for Facebook and «Подробнее» for other sites", () => {
    for (const { news } of Object.values(dictionaries)) {
      for (const link of [
        "https://www.facebook.com/kolibri/posts/1",
        "https://facebook.com/events/2",
        "https://m.facebook.com/story.php?id=3",
        "https://WWW.FACEBOOK.COM/kolibri",
      ]) {
        expect(linkLabel(link, news), link).toBe(news.readMore);
      }
      for (const link of [
        "https://example.com/event",
        "https://notfacebook.com/",
        "https://facebook.com.evil.example/",
        "https://example.com/?u=https://www.facebook.com/",
      ]) {
        expect(linkLabel(link, news), link).toBe(news.moreLink);
      }
    }
  });
});
