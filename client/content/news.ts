import type { Lang } from "@/i18n/detect";
import {
  announcements,
  type AnnouncementContent,
  type Localized,
} from "./editable";
import { hasPhoto, photoFile } from "./photos";

export interface NewsItem {
  /** ISO date, e.g. "2026-09-06" */
  date: string;
  /** Headline; scripts/lib/news.mjs gives every Facebook post one. */
  title?: Partial<Record<Lang, string>>;
  /** Text per language, may be empty. Facebook posts only have "ru". */
  text: Partial<Record<Lang, string>>;
  image?: string;
  link?: string;
  /** True for an announcement from Pages CMS; Facebook posts don't have it. */
  announcement?: boolean;
}

export const isInLanguage = (item: NewsItem, lang: Lang) =>
  Boolean(item.title?.[lang] || item.text[lang]);

/**
 * The note above the cards when some are shown in Russian on the English
 * page. Facebook posts exist only in Russian, which the usual note says; an
 * announcement left in Russian isn't from Facebook, so with one among them
 * the note says only that some news is in Russian.
 */
export function languageNote(
  cards: NewsItem[],
  lang: Lang,
  texts: { otherLanguageNote?: string; untranslatedNote?: string },
): string | undefined {
  const untranslated = cards.filter((item) => !isInLanguage(item, lang));
  if (untranslated.length === 0) return undefined;
  return untranslated.some((item) => item.announcement)
    ? texts.untranslatedNote
    : texts.otherLanguageNote;
}

/**
 * The label of a card's link: «Читать в Facebook» for a link to Facebook
 * (facebook.com or a subdomain), «Подробнее» for another site, which an
 * announcement may link to.
 */
export function linkLabel(
  link: string,
  texts: { readMore: string; moreLink: string },
): string {
  let host = "";
  try {
    host = new URL(link).hostname;
  } catch {
    // Not a link: the content check stops the build before it gets here.
  }
  const facebook = host === "facebook.com" || host.endsWith(".facebook.com");
  return facebook ? texts.readMore : texts.moreLink;
}

// Written at build time by scripts/fetch-facebook-news.mjs. Missing in dev
// until you run `pnpm news` with FB_PAGE_TOKEN set; the list is then empty.
const generated = import.meta.glob<NewsItem[]>("./news.generated.json", {
  eager: true,
  import: "default",
});
const fromFacebook: NewsItem[] = Object.values(generated)[0] ?? [];

/** Pages CMS saves an empty field as "" (or null): treat it as missing. */
const filled = (value?: string | null) => value?.trim() || undefined;

/**
 * A news card for an announcement added in Pages CMS
 * (content/announcements.json), e.g. news that isn't on Facebook. The
 * content check requires a Russian title, so every card has one.
 *
 * English only when both the title and the text are translated: otherwise
 * the English page shows the whole card in Russian, marked lang="ru", as it
 * shows Facebook posts. A photo gone from content/photos/ is left out.
 */
export function announcementNews(item: AnnouncementContent): NewsItem {
  const english = Boolean(filled(item.title.en) && filled(item.text.en));
  const texts = (value: Localized) => ({
    ru: filled(value.ru),
    ...(english ? { en: filled(value.en) } : {}),
  });
  const photo = filled(item.photo);
  const link = filled(item.link);
  return {
    announcement: true,
    date: item.date,
    title: texts(item.title),
    text: texts(item.text),
    ...(photo && hasPhoto(photo) ? { image: photoFile(photo).src } : {}),
    ...(link ? { link } : {}),
  };
}

/** Cards in the News section at most: the latest posts and announcements. */
export const MAX_NEWS = 6;

export const news: NewsItem[] = [
  ...announcements.items.map(announcementNews),
  ...fromFacebook,
]
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, MAX_NEWS);
