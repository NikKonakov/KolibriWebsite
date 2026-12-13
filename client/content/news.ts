import type { Lang } from "@/i18n/detect";
import { announcements } from "./editable";
import { photoFile } from "./photos";

export interface NewsItem {
  /** ISO date, e.g. "2026-09-06" */
  date: string;
  /** Headline; scripts/lib/news.mjs gives every Facebook post one. */
  title?: Partial<Record<Lang, string>>;
  /** Text per language, may be empty. Facebook posts only have "ru". */
  text: Partial<Record<Lang, string>>;
  image?: string;
  link?: string;
}

export const isInLanguage = (item: NewsItem, lang: Lang) =>
  Boolean(item.title?.[lang] || item.text[lang]);

// Written at build time by scripts/fetch-facebook-news.mjs. Missing in dev
// until you run `pnpm news` with FB_PAGE_TOKEN set; the list is then empty.
const generated = import.meta.glob<NewsItem[]>("./news.generated.json", {
  eager: true,
  import: "default",
});
const fromFacebook: NewsItem[] = Object.values(generated)[0] ?? [];

/** Pages CMS saves an empty field as "": treat it as missing. */
const filled = (value?: string) => value?.trim() || undefined;

// Announcements added in Pages CMS (content/announcements.json), e.g. news
// that isn't on Facebook. The content check requires a Russian title, so
// every card has one.
const manualNews: NewsItem[] = announcements.items.map((item) => ({
  date: item.date,
  title: { ru: filled(item.title.ru), en: filled(item.title.en) },
  text: { ru: filled(item.text.ru), en: filled(item.text.en) },
  ...(item.photo ? { image: photoFile(item.photo).src } : {}),
  ...(filled(item.link) ? { link: filled(item.link) } : {}),
}));

/** Cards in the News section at most: the latest posts and announcements. */
export const MAX_NEWS = 6;

export const news: NewsItem[] = [...manualNews, ...fromFacebook]
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, MAX_NEWS);
