import { fileURLToPath } from "node:url";
import { normalizePath, type Plugin } from "vite";
import { describe, expect, it } from "vitest";
import config from "../../vite.config";
import { cardText, collapseBlankLines } from "../../scripts/lib/news.mjs";

// The plugin as vite.config.ts registers it for the dev server, both
// bundles and the tests; its hook gets the file's text, so a fixture will do.
const plugin = (config.plugins ?? [])
  .flat()
  .find(
    (option): option is Plugin =>
      typeof option === "object" &&
      option !== null &&
      "name" in option &&
      option.name === "announcement-cards",
  );
const transform = plugin?.transform as (
  code: string,
  id: string,
) => { code: string } | undefined;

const file = normalizePath(
  fileURLToPath(new URL("../../content/announcements.json", import.meta.url)),
);
const long = [
  "Первая строка объявления.",
  "",
  "Вторая строка, и ещё одна мысль.",
  "Третья: приходите все к нам.",
  "Четвёртая строка текста.",
  "Пятая строка текста.",
  "Шестая строка, которой уже нет места.",
].join("\n");
const saved = JSON.stringify({
  items: [{ date: "2026-12-01", text: { ru: long, en: "Short text." } }],
});

describe("announcement texts (vite.config.ts)", () => {
  it("arrive cut to their news card, in the dev server and the build", () => {
    expect(cardText(long)).not.toBe(collapseBlankLines(long));
    // The dev server asks for the browser's copy with "?import".
    for (const id of [file, `${file}?import`]) {
      const { items } = JSON.parse(transform(saved, id)!.code);
      expect(items[0].text).toEqual({ ru: cardText(long), en: "Short text." });
    }
  });

  it("leaves other files and other imports of the file alone", () => {
    expect(transform(saved, `${file}?raw`)).toBeUndefined();
    expect(
      transform(saved, file.replace("announcements", "gallery")),
    ).toBeUndefined();
  });
});
