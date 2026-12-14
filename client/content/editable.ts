/**
 * The content the school edits in Pages CMS: the JSON files in content/,
 * with the forms described in .pages.yml. Every build checks these files
 * first (scripts/check-content.mjs), so their shape can be trusted here.
 * Announcement texts arrive cut to their news card (vite.config.ts).
 *
 * Texts sit in both languages side by side. The content check requires
 * English everywhere but in announcements (see news.ts); localize() still
 * shows the Russian text if a translation is ever missing.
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

/** A text in Russian and English (an announcement may lack English). */
export interface Localized {
  ru: string;
  en?: string | null;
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
    /** Office and floor; may be empty. */
    unit?: string | null;
    city: string;
    region: string;
    postalCode: string;
  };
  links: {
    facebook: string;
    /** Empty until the school has an Instagram account: the link is hidden. */
    instagram?: string | null;
    /** The school's Google Business Profile (map, directions, reviews). */
    google: string;
    library: string;
  };
  /** Page title and description shown in Google results and link previews. */
  seo: { title: Localized; description: Localized };
}

export interface HeroContent {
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
  photo?: string | null;
  link?: string | null;
}

// Cast, not inferred: TypeScript would check each file's current values
// against these types, so a save the content check accepts but the types
// don't foresee (a field cleared to null, say) would fail the typecheck in
// CI. The content check guarantees these shapes instead; keep the types,
// SCHEMA and the forms in step.
export const site = siteJson as unknown as SiteContent;
export const hero = heroJson as unknown as HeroContent;
export const whyUs = whyUsJson as unknown as { items: CardContent[] };
export const programs = programsJson as unknown as {
  items: CardContent[];
  library: { title: Localized; text: Localized };
};
export const levels = levelsJson as unknown as { items: LevelContent[] };
export const reviews = reviewsJson as unknown as { items: ReviewContent[] };
export const galleryContent = galleryJson as unknown as {
  items: GalleryItemContent[];
};
export const announcements = announcementsJson as unknown as {
  items: AnnouncementContent[];
};

/** The text in `lang`, or the Russian text if the translation is missing. */
export function localize(value: Localized, lang: Lang): string {
  return value[lang]?.trim() || value.ru.trim();
}
