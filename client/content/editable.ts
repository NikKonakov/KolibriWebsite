/**
 * The content the school edits in Pages CMS: the JSON files in content/,
 * with the forms described in .pages.yml. Every build checks these files
 * first (scripts/check-content.mjs), so their shape can be trusted here.
 *
 * Texts sit in both languages side by side. English may be empty while a
 * translation is pending; localize() then shows the Russian text.
 */
import type { Lang } from "@/i18n/detect";
import siteJson from "../../content/site.json";
import heroJson from "../../content/hero.json";
import whyUsJson from "../../content/why-us.json";
import programsJson from "../../content/programs.json";
import levelsJson from "../../content/levels.json";
import reviewsJson from "../../content/reviews.json";
import galleryJson from "../../content/gallery.json";
import announcementsJson from "../../content/announcements.json";

/** A text in Russian and, once translated, English. */
export interface Localized {
  ru: string;
  en?: string;
}

/** A card: an icon name (client/lib/icons.ts), a title and a short text. */
export interface CardContent {
  icon: string;
  title: Localized;
  text: Localized;
}

/** A key fact in the hero: a big value and a short explanation. */
export interface FactContent {
  value: Localized;
  label: Localized;
}

export interface SiteContent {
  /** Shown as written; the call and WhatsApp links use its digits. */
  phone: string;
  whatsapp: string;
  email: string;
  address: {
    street: string;
    unit: string;
    city: string;
    region: string;
    postalCode: string;
  };
  links: {
    facebook: string;
    /** Empty until the school has an Instagram account: the link is hidden. */
    instagram: string;
    /** The school's Google Business Profile (map, directions, reviews). */
    google: string;
    library: string;
  };
  /** Page title and description shown in Google results and link previews. */
  seo: { title: Localized; description: Localized };
}

export interface HeroContent {
  kicker: Localized;
  title: Localized;
  lead: Localized;
  /** Upload path of the photo next to the headline, e.g. "/photos/concert.webp". */
  photo: string;
  photoAlt: Localized;
  facts: {
    schedule: FactContent;
    ages: FactContent;
    levels: FactContent;
    area: Localized;
  };
}

export interface LevelContent {
  /** Short badge: "1", "2", "3", "РКИ"/"RFL". */
  badge: Localized;
  title: Localized;
  text: Localized;
  /** Badge colour: "orange" or "teal". */
  tone: string;
}

export interface ReviewContent {
  name: Localized;
  review: Localized;
}

export interface GalleryItemContent {
  photo: string;
  alt: Localized;
}

/** A news item added by hand, e.g. an announcement that isn't on Facebook. */
export interface AnnouncementContent {
  /** "YYYY-MM-DD" */
  date: string;
  title: Localized;
  text: Localized;
  photo?: string;
  link?: string;
}

export const site: SiteContent = siteJson;
export const hero: HeroContent = heroJson;
export const whyUs: { items: CardContent[] } = whyUsJson;
export const programs: {
  items: CardContent[];
  library: { title: Localized; text: Localized };
} = programsJson;
export const levels: { items: LevelContent[] } = levelsJson;
export const reviews: { items: ReviewContent[] } = reviewsJson;
export const galleryContent: { items: GalleryItemContent[] } = galleryJson;
export const announcements: { items: AnnouncementContent[] } =
  announcementsJson;

/** The text in `lang`, or the Russian text while the translation is missing. */
export function localize(value: Localized, lang: Lang): string {
  return value[lang]?.trim() || value.ru.trim();
}
