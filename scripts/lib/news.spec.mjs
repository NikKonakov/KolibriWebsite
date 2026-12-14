import { describe, expect, it } from "vitest";
import {
  MAX_TEXT,
  cardText,
  collapseBlankLines,
  excerpt,
  imageFileName,
  localDate,
  safeHttpsUrl,
  shorten,
  splitTitle,
  tidyPunctuation,
  toNewsItem,
} from "./news.mjs";

/**
 * The six posts on the school's Facebook Page on 2026-11-29, newest first,
 * as far as the owner's screenshot shows them ("…" marks the cut).
 */
const LIVE_POSTS = [
  {
    created_time: "2026-11-27T18:00:00+0000",
    message: "Встреча с поэзией -29 ноября!!!",
  },
  {
    created_time: "2026-11-25T18:00:00+0000",
    message: "29 Ноября Вас ждёт необыкновенная поэтическая встреча!!!",
  },
  {
    created_time: "2026-11-25T18:00:00+0000",
    message:
      "В школе «Колибри» мы стремимся не только обучать детей русскому языку, но и расширять их культурный и исторический кругозор.\nНаши исторические экскурсии …",
  },
  {
    created_time: "2026-11-25T18:00:00+0000",
    message:
      "🎄 Family Movie Night — «Один дома, но не сегодня!»\nСемейное рождественское приключение от школы «Колибри»!\nПеред просмотром фильма детей и родителей ждут три интерактивные станции: …",
  },
  {
    created_time: "2026-11-22T18:00:00+0000",
    message:
      "«Стихи с чаем» — поэтическая встреча школы «Колибри»\nВход только по Пригласительным!!!!\nИнформация на афише!!!\nМест осталось немного !\nДрузья, в следующее воскресенье, 29 ноября, …",
  },
  {
    created_time: "2026-11-21T18:00:00+0000",
    message:
      "🔎 Дело Моцарта и Сальери в «Колибри»\nСегодня в школьной библиотеке ребята стали литературными детективами. В группах выясняли, кто был известнее при жизни — Моцарт или Сальери, почему …",
  },
];

/** A long post text, to cut at many different lengths. */
const LONG_TEXT =
  "Сегодня в школьной библиотеке ребята стали литературными детективами. В группах выясняли, кто был известнее при жизни — Моцарт или Сальери, почему родилась легенда об отравлении и что об этом написал Пушкин. Каждая команда представила свою версию, а жюри выбрало самую убедительную!\nСпасибо родителям за помощь с костюмами.";

/** True when `short` is the start of `text` cut between words. */
function endsBetweenWords(text, short) {
  const head = short.endsWith("…") ? short.slice(0, -1) : short;
  return (
    text.startsWith(head) && !/[\p{L}\p{N}]/u.test(text[head.length] ?? "")
  );
}

describe("localDate", () => {
  it("uses the Calgary day, not the UTC day", () => {
    // 01:01 UTC on Nov 23 is 18:01 on Nov 22 in Calgary.
    expect(localDate("2026-11-23T01:01:23+0000")).toBe("2026-11-22");
    expect(localDate("2026-07-01T18:00:00+0000")).toBe("2026-07-01");
  });

  it("returns undefined for an unreadable date", () => {
    expect(localDate("yesterday")).toBeUndefined();
  });
});

describe("tidyPunctuation", () => {
  it("collapses runs of ! and ?, keeping ?! and …", () => {
    expect(tidyPunctuation("Ждём!!!! Придёте?? Правда?!! Ну…")).toBe(
      "Ждём! Придёте? Правда?! Ну…",
    );
  });

  it("removes spaces before punctuation, not line breaks or smileys", () => {
    expect(tidyPunctuation("Мест осталось немного !\nДрузья , ждём :)")).toBe(
      "Мест осталось немного!\nДрузья, ждём :)",
    );
  });

  it("never changes letters or case", () => {
    const text = "Вход только по Пригласительным";
    expect(tidyPunctuation(text)).toBe(text);
  });
});

describe("splitTitle", () => {
  it("uses a first line of up to 100 characters as the title", () => {
    expect(splitTitle("Стихи с чаем\nПриходите 29 ноября")).toEqual({
      title: "Стихи с чаем",
      text: "Приходите 29 ноября",
    });
  });

  it("makes a single short line a title with empty text", () => {
    expect(splitTitle("Одна строка")).toEqual({
      title: "Одна строка",
      text: "",
    });
  });

  it("uses the first sentence of a long first line as the title", () => {
    const first = "Первое предложение. " + "Второе предложение. ".repeat(6);
    expect(splitTitle(first.trim() + "\nЕщё строка")).toEqual({
      title: "Первое предложение.",
      text: first.slice(20).trim() + "\nЕщё строка",
    });
  });

  it("doesn't end a sentence at «г.», «т. е.» or initials", () => {
    const title =
      "Приходите 29 ноября 2026 г. в 15:00, т. е. в воскресенье, на вечер стихов А. С. Пушкина!";
    expect(splitTitle(`${title} Вход свободный.`)).toEqual({
      title,
      text: "Вход свободный.",
    });
  });

  it("shortens a first sentence longer than 100 characters at a word", () => {
    const { title } = splitTitle("слово ".repeat(40).trim() + ".\nТекст");
    expect(title.length).toBeLessThanOrEqual(100);
    expect(title.endsWith("слово…")).toBe(true);
  });

  it("cuts a long first sentence at a comma and goes on in the text", () => {
    const post =
      "От всей души благодарим Евгения Габера, актёра Русского театра Калгари, за выступление на поэтическом вечере «Стихи с чаем» в школе «Колибри»! ❤️\nЕвгений, спасибо!";
    expect(splitTitle(post)).toEqual({
      title:
        "От всей души благодарим Евгения Габера, актёра Русского театра Калгари…",
      text: "…за выступление на поэтическом вечере «Стихи с чаем» в школе «Колибри»! ❤️\nЕвгений, спасибо!",
    });
  });

  it("keeps emoji after a space with their sentence", () => {
    const first = "Спасибо всем, кто пришёл на наш праздник в субботу! 🎉 ❤️ ";
    expect(splitTitle(first.repeat(2).trim() + "\nЕщё строка")).toEqual({
      title: "Спасибо всем, кто пришёл на наш праздник в субботу! 🎉 ❤️",
      text: first.trim() + "\nЕщё строка",
    });
  });
});

describe("collapseBlankLines and shorten", () => {
  it("removes empty lines between paragraphs", () => {
    expect(collapseBlankLines("  один\n\n\nдва \n \nтри ")).toBe(
      "один\nдва \nтри",
    );
  });

  it("cuts long text at a word boundary with an ellipsis", () => {
    const short = shorten("слово ".repeat(200), 100);
    expect(short.length).toBeLessThanOrEqual(100);
    expect(short.endsWith("слово…")).toBe(true);
    expect(shorten("коротко", 100)).toBe("коротко");
  });

  it("never cuts an emoji in half at any cut position (n = 85 to 99)", () => {
    // No space to cut at, so the cut falls at max - 1: from n = 92 to 98
    // inside the family emoji, three people joined by U+200D (8 code units).
    const family = "👨‍👩‍👧";
    for (let n = 85; n <= 99; n++) {
      const short = shorten("а".repeat(n) + family + "б".repeat(60), 100);
      expect(short.isWellFormed()).toBe(true);
      expect(short).not.toMatch(/\u200D…$/u);
      // All three people or none: a cut between them shows a smaller family.
      expect(short.includes("👨")).toBe(short.includes(family));
    }
    expect(shorten("а".repeat(98) + "🎄" + "б".repeat(60), 100)).toBe(
      "а".repeat(98) + "…",
    );
    expect(shorten("а".repeat(55) + "🎄" + "б".repeat(60), 100)).toBe(
      "а".repeat(55) + "🎄" + "б".repeat(42) + "…",
    );
    expect(excerpt("а".repeat(178) + "👍🏽" + "б".repeat(60))).toBe(
      "а".repeat(178) + "…",
    );
  });

  it("doesn't leave a comma, dash or one-letter word before the ellipsis", () => {
    expect(shorten("Раз, два, три — четыре", 10)).toBe("Раз, два…");
    expect(shorten("Раз — два три", 10)).toBe("Раз — два…");
    expect(shorten("Раз два — три", 10)).toBe("Раз два…");
    expect(shorten("Сказки и песни", 10)).toBe("Сказки…");
    expect(shorten("Раз, два, и три", 12)).toBe("Раз, два…");
  });

  it("never cuts an emoji in half inside a long word", () => {
    // 👨‍👩‍👧 is 8 code units: a plain slice would leave a broken symbol.
    const word = "ааа👨‍👩‍👧👨‍👩‍👧👨‍👩‍👧";
    expect(shorten(word, 12)).toBe("ааа👨‍👩‍👧…");
    expect(shorten(word, 10)).toBe("ааа…");
    expect(shorten(word, 10)).not.toContain("\uFFFD");
  });
});

describe("excerpt", () => {
  it("keeps text of up to 180 characters as it is", () => {
    expect(excerpt("Короткий текст.")).toBe("Короткий текст.");
  });

  it("ends with a whole sentence when one ends in the last 60 characters", () => {
    const sentence =
      "Сегодня в школьной библиотеке ребята стали литературными детективами и в группах выясняли, кто был известнее при жизни — Моцарт или Сальери.";
    const text = `${sentence} Каждая команда представила свою версию, а жюри выбрало самую убедительную!`;
    expect(sentence.length).toBeGreaterThan(MAX_TEXT - 60);
    expect(excerpt(text)).toBe(sentence);
  });

  it("counts a line break as the rest of its line", () => {
    const lines =
      "Вход только по Пригласительным!\nИнформация на афише!\nМест осталось немного!\n";
    const short = excerpt(lines + "слово ".repeat(40));
    // Three short lines leave two lines of about 36 characters.
    expect(short.startsWith(lines + "слово")).toBe(true);
    expect(short.length).toBeLessThanOrEqual(lines.length + 72);
    expect(short.endsWith("слово…")).toBe(true);
  });

  it("otherwise cuts at a word boundary with an ellipsis", () => {
    const text = "слово ".repeat(100);
    const short = excerpt(text);
    expect(short.length).toBeLessThanOrEqual(MAX_TEXT);
    expect(short.endsWith("слово…")).toBe(true);
  });

  it("never ends mid-word", () => {
    for (let max = 20; max <= LONG_TEXT.length; max += 1) {
      const short = excerpt(LONG_TEXT, max);
      expect(short.length).toBeLessThanOrEqual(max);
      expect(endsBetweenWords(LONG_TEXT, short), short).toBe(true);
    }
  });
});

describe("cardText", () => {
  it("drops an announcement's blank lines and cuts it to its card", () => {
    const lines = [
      "Первая строка.",
      "Вторая строка.",
      "Третья строка.",
      "Четвёртая строка.",
      "Пятая строка.",
      "Шестая строка.",
    ];
    expect(cardText(` ${lines[0]}\n\n\n${lines[1]}\n`)).toBe(
      `${lines[0]}\n${lines[1]}`,
    );
    // Five lines fill the card: the sixth is left out.
    expect(cardText(lines.join("\n\n"))).toBe(lines.slice(0, 5).join("\n"));
  });

  it("leaves a text it has cut as it is", () => {
    const once = cardText("слово ".repeat(100));
    expect(once.endsWith("слово…")).toBe(true);
    expect(cardText(once)).toBe(once);
  });
});

describe("safeHttpsUrl and imageFileName", () => {
  it("accepts only https links", () => {
    expect(safeHttpsUrl("https://www.facebook.com/reel/1/")).toBe(
      "https://www.facebook.com/reel/1/",
    );
    expect(safeHttpsUrl("javascript:alert(1)")).toBeUndefined();
    expect(safeHttpsUrl("http://example.com")).toBeUndefined();
    expect(safeHttpsUrl("not a url")).toBeUndefined();
    expect(safeHttpsUrl(42)).toBeUndefined();
  });

  it("keeps only digits and underscores in file names", () => {
    expect(imageFileName("1887_2310")).toBe("1887_2310");
    expect(imageFileName("../../etc/passwd")).toBe("post");
  });
});

describe("toNewsItem", () => {
  const post = {
    message: "Заголовок\n\nТекст поста",
    created_time: "2026-11-22T00:50:45+0000",
    permalink_url: "https://www.facebook.com/reel/2093030784720629/",
  };

  it("builds a card with title, Calgary date, text, photo and link", () => {
    expect(toNewsItem(post, "/news/fb/1.jpg")).toEqual({
      date: "2026-11-21",
      title: { ru: "Заголовок" },
      text: { ru: "Текст поста" },
      image: "/news/fb/1.jpg",
      link: "https://www.facebook.com/reel/2093030784720629/",
    });
  });

  it("drops unsafe links and skips posts without text or date", () => {
    expect(
      toNewsItem({ ...post, permalink_url: "javascript:alert(1)" }),
    ).not.toHaveProperty("link");
    expect(toNewsItem({ ...post, message: "  " })).toBeNull();
    expect(toNewsItem({ ...post, message: undefined })).toBeNull();
    expect(toNewsItem({ ...post, created_time: undefined })).toBeNull();
  });

  it("keeps a one-line post as a card with only a title", () => {
    expect(
      toNewsItem({ ...post, message: "День пижамы в Школе!!!" }),
    ).toMatchObject({
      title: { ru: "День пижамы в Школе!" },
      text: { ru: "" },
    });
  });

  describe("the posts on the live site", () => {
    const items = LIVE_POSTS.map((p) => toNewsItem(p));

    it("keeps the one-line posts 1 and 2 as title-only cards", () => {
      expect(items[0]).toMatchObject({
        title: { ru: "Встреча с поэзией -29 ноября!" },
        text: { ru: "" },
      });
      expect(items[1]).toMatchObject({
        title: { ru: "29 Ноября Вас ждёт необыкновенная поэтическая встреча!" },
        text: { ru: "" },
      });
    });

    it("titles post 3 with its first sentence, cut at a comma", () => {
      expect(items[2].title.ru).toBe(
        "В школе «Колибри» мы стремимся не только обучать детей русскому языку…",
      );
      expect(items[2].text.ru).toBe(
        "…но и расширять их культурный и исторический кругозор.\nНаши исторические экскурсии …",
      );
    });

    it("keeps the first line as the title of posts 4–6", () => {
      expect(items[3].title.ru).toBe(
        "🎄 Family Movie Night — «Один дома, но не сегодня!»",
      );
      expect(items[4].title.ru).toBe(
        "«Стихи с чаем» — поэтическая встреча школы «Колибри»",
      );
      expect(items[5].title.ru).toBe("🔎 Дело Моцарта и Сальери в «Колибри»");
    });

    it("tones down the punctuation of post 5", () => {
      expect(
        items[4].text.ru.startsWith(
          "Вход только по Пригласительным!\nИнформация на афише!\nМест осталось немного!\nДрузья, ",
        ),
      ).toBe(true);
    });

    it("uses the Calgary date of each post", () => {
      expect(items.slice(2).map((item) => item.date)).toEqual([
        "2026-11-25",
        "2026-11-25",
        "2026-11-22",
        "2026-11-21",
      ]);
    });
  });
});
