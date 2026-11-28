import type { Lang } from "@/i18n/detect";
import { announcements } from "./editable";
import { photoFile } from "./photos";

export interface NewsItem {
  /** ISO date, e.g. "2026-09-06" */
  date: string;
  /** Optional headline: for Facebook posts, a short first line. */
  title?: Partial<Record<Lang, string>>;
  /**
   * Text per language. Posts imported from Facebook only have "ru", and a
   * one-line post has none: its line is the title.
   */
  text: Partial<Record<Lang, string>>;
  image?: string;
  link?: string;
}

/**
 * Posts from the school's Facebook Page, fetched at build time by
 * scripts/fetch-facebook-news.mjs. The file is missing in dev until you run
 * `pnpm news` with FB_PAGE_TOKEN set; the list is then simply empty.
 */
const generated = import.meta.glob<NewsItem[]>("./news.generated.json", {
  eager: true,
  import: "default",
});
const fromFacebook: NewsItem[] = Object.values(generated)[0] ?? [];

/** Text without surrounding spaces; an empty field counts as missing. */
const filled = (value?: string) => value?.trim() || undefined;

/**
 * Announcements added in Pages CMS («Объявления», content/announcements.json),
 * e.g. news that isn't on Facebook. A text missing in English is shown in
 * Russian on the English page, marked as Russian for screen readers.
 */
const manualNews: NewsItem[] = announcements.items.map((item) => ({
  date: item.date,
  title: { ru: filled(item.title.ru), en: filled(item.title.en) },
  text: { ru: filled(item.text.ru), en: filled(item.text.en) },
  ...(item.photo ? { image: photoFile(item.photo).src } : {}),
  ...(filled(item.link) ? { link: filled(item.link) } : {}),
}));

/** Newest first, at most 6 cards. */
export const news: NewsItem[] = [...manualNews, ...fromFacebook]
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 6);
