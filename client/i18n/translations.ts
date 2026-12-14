/**
 * Every visible text in Russian and English, from two sources: interface
 * texts (menus, buttons, headings, labels) and the Why us section are
 * written below; the school's texts come from content/*.json, which the
 * school edits in Pages CMS, both languages side by side. TypeScript checks
 * both languages against `UiTexts`, so the interface texts can't drift apart.
 */
import type { Lang } from "./detect";
import {
  hero,
  levels,
  localize,
  programs,
  reviews,
  site,
  type CardContent,
  type FactContent,
  type Localized,
} from "@/content/editable";

/** `icon` is a name from client/lib/icons.ts. */
export interface Card {
  icon: string;
  title: string;
  text: string;
}

export interface Fact {
  value: string;
  label: string;
}

export interface Level {
  /** Short badge: "1", "2", "3", "РКИ"/"RFL". */
  badge: string;
  title: string;
  text: string;
  /** Badge colour: "orange" or "teal". */
  tone: string;
}

export interface Review {
  name: string;
  review: string;
}

export type FeatureId =
  "teachers" | "individual" | "creative" | "talents" | "atmosphere";

/** Interface texts, written below in both languages. */
interface UiTexts {
  meta: {
    ogLocale: string;
    siteName: string;
    /** Describes /og-image.jpg, the picture shown when the link is shared. */
    ogImageAlt: string;
  };
  langName: string;
  /** Screen-reader label of the photo viewer's × button. */
  closeLabel: string;
  /** First link on the page for keyboard users: jumps past the header. */
  skipLink: string;
  /** Shown on the OTHER language's page to offer this language. */
  languageOffer: { text: string; action: string; close: string };
  header: {
    brand: string;
    subtitle: string;
    languageLabel: string;
    trialCta: string;
    navLabel: string;
    nav: { directions: string; levels: string; news: string; contact: string };
  };
  hero: { cta: string };
  whyUs: {
    heading: string;
    intro: string;
    /** The icon and tile colour of each reason are in WhyUs.tsx. */
    items: Record<FeatureId, { title: string; text: string }>;
  };
  directions: {
    heading: string;
    library: {
      signIn: string;
      register: string;
      /** Pre-filled WhatsApp message of the "Sign up" button. */
      registerMessage: string;
    };
  };
  levels: { heading: string };
  gallery: { heading: string; prev: string; next: string };
  news: {
    heading: string;
    allNews: string;
    /** Shown instead of cards when no posts were imported. */
    emptyText: string;
    /** Label of a link to Facebook. */
    readMore: string;
    /** Label of a link to another site (an announcement's link). */
    moreLink: string;
    /** Shown when some posts exist only in the other language. */
    otherLanguageNote?: string;
  };
  reviews: {
    heading: string;
    /** Shown when the reviews are translations. */
    note?: string;
    googleLink: string;
  };
  contact: {
    heading: string;
    text: string;
    whatsapp: string;
    call: string;
    email: string;
    mapLink: string;
  };
  footer: { copyright: string; reportProblem: string };
  notFound: { title: string; back: string };
}

/** What components read: the interface texts plus the school's content. */
export interface Dictionary extends Omit<
  UiTexts,
  "meta" | "hero" | "directions" | "levels" | "reviews"
> {
  meta: UiTexts["meta"] & { title: string; description: string };
  hero: UiTexts["hero"] & {
    title: string;
    lead: string;
    photoAlt: string;
    /** The fourth fact's label is the street address from content/site.json. */
    facts: { schedule: Fact; ages: Fact; levels: Fact; area: string };
  };
  directions: {
    heading: string;
    items: Card[];
    library: UiTexts["directions"]["library"] & { title: string; text: string };
  };
  levels: UiTexts["levels"] & { items: Level[] };
  reviews: UiTexts["reviews"] & { items: Review[] };
}

const ru: UiTexts = {
  meta: {
    ogLocale: "ru_RU",
    siteName: "Школа «Колибри»",
    ogImageAlt: "Ученики школы «Колибри» на сцене во время концерта",
  },
  langName: "Русский",
  closeLabel: "Закрыть",
  skipLink: "Перейти к содержанию",
  languageOffer: {
    text: "Эта страница есть на русском языке.",
    action: "Перейти на русский",
    close: "Закрыть",
  },
  header: {
    brand: "Колибри",
    subtitle: "Русская школа · Калгари",
    languageLabel: "Язык",
    trialCta: "Пробный урок",
    navLabel: "Разделы",
    nav: {
      directions: "Направления",
      levels: "Уровни",
      news: "Новости",
      contact: "Контакты",
    },
  },
  hero: { cta: "Записаться на пробный урок" },
  whyUs: {
    heading: "Почему родители выбирают «Колибри»",
    intro:
      "Русский язык здесь — не скучная обязанность, а часть живой и дружной жизни.",
    items: {
      teachers: {
        title: "Опытные преподаватели",
        text: "Профессионалы с многолетним опытом, влюблённые в русский язык и культуру.",
      },
      individual: {
        title: "Индивидуальный подход",
        text: "Учитываем уровень, возраст и интересы каждого ребёнка.",
      },
      creative: {
        title: "Креативные методики",
        text: "Игры, проекты, театр и кино — учимся через творчество и живое общение.",
      },
      talents: {
        title: "Развитие талантов",
        text: "Концерты, выступления и проекты помогают детям раскрыться.",
      },
      atmosphere: {
        title: "Дружелюбная атмосфера",
        text: "Семейная обстановка: каждый ребёнок — часть большой команды.",
      },
    },
  },
  directions: {
    heading: "Направления школы",
    library: {
      signIn: "Войти",
      register: "Записаться",
      registerMessage:
        "Здравствуйте! Хочу зарегистрироваться в каталоге школьной библиотеки «Колибри».",
    },
  },
  levels: { heading: "Уровни классов" },
  gallery: {
    heading: "Жизнь школы",
    prev: "Предыдущее фото",
    next: "Следующее фото",
  },
  news: {
    heading: "Новости",
    allNews: "Все новости в Facebook",
    emptyText:
      "Свежие новости, фото с праздников и анонсы мы публикуем на нашей странице в Facebook.",
    readMore: "Читать в Facebook",
    moreLink: "Подробнее",
  },
  reviews: {
    heading: "Что говорят родители",
    googleLink: "Все отзывы о нас в Google",
  },
  contact: {
    heading: "Приходите на пробный урок",
    text: "Напишите или позвоните — расскажем о расписании и подберём группу.",
    whatsapp: "Написать в WhatsApp",
    call: "Позвонить",
    email: "Email",
    mapLink: "Открыть на карте",
  },
  footer: {
    copyright: "Школа «Колибри», Калгари",
    reportProblem: "Сообщить об ошибке на сайте",
  },
  notFound: {
    title: "Страница не найдена",
    back: "На главную",
  },
};

const en: UiTexts = {
  meta: {
    ogLocale: "en_CA",
    siteName: "Kolibri School",
    ogImageAlt: "Kolibri students on stage at a school concert",
  },
  langName: "English",
  closeLabel: "Close",
  skipLink: "Skip to content",
  languageOffer: {
    text: "This page is also available in English.",
    action: "Switch to English",
    close: "Close",
  },
  header: {
    brand: "Kolibri",
    subtitle: "Russian school · Calgary",
    languageLabel: "Language",
    trialCta: "Trial lesson",
    navLabel: "Sections",
    nav: {
      directions: "Programs",
      levels: "Levels",
      news: "News",
      contact: "Contact",
    },
  },
  hero: { cta: "Book a trial lesson" },
  whyUs: {
    heading: "Why parents choose Kolibri",
    intro:
      "Here Russian isn't a chore: it's part of a lively, friendly community.",
    items: {
      teachers: {
        title: "Experienced teachers",
        text: "Professionals with many years of experience who love the Russian language and culture.",
      },
      individual: {
        title: "Individual approach",
        text: "We take each child's level, age and interests into account.",
      },
      creative: {
        title: "Creative methods",
        text: "Games, projects, theatre and film: learning through creativity and real conversation.",
      },
      talents: {
        title: "Growing talents",
        text: "Concerts, performances and projects help children open up.",
      },
      atmosphere: {
        title: "Friendly atmosphere",
        text: "A family feel: every child is part of a big team.",
      },
    },
  },
  directions: {
    heading: "Our programs",
    library: {
      signIn: "Sign in",
      register: "Sign up",
      registerMessage:
        "Hello! I'd like to register for the Kolibri school library catalog.",
    },
  },
  levels: { heading: "Class levels" },
  gallery: {
    heading: "School life",
    prev: "Previous photo",
    next: "Next photo",
  },
  news: {
    heading: "News",
    allNews: "All news on Facebook",
    emptyText:
      "We post the latest news, event photos and announcements on our Facebook page.",
    readMore: "Read on Facebook",
    moreLink: "Read more",
    otherLanguageNote: "Posts from our Facebook page are in Russian.",
  },
  reviews: {
    heading: "What parents say",
    note: "Translated from Russian",
    googleLink: "All our reviews on Google",
  },
  contact: {
    heading: "Come for a trial lesson",
    text: "Message or call us: we'll tell you about the schedule and find the right group.",
    whatsapp: "Message on WhatsApp",
    call: "Call",
    email: "Email",
    mapLink: "Open on the map",
  },
  footer: {
    copyright: "Kolibri School, Calgary",
    reportProblem: "Report a website problem",
  },
  notFound: {
    title: "Page not found",
    back: "Go to the home page",
  },
};

function withContent(lang: Lang, ui: UiTexts): Dictionary {
  const text = (value: Localized) => localize(value, lang);
  const card = (c: CardContent): Card => ({
    icon: c.icon,
    title: text(c.title),
    text: text(c.text),
  });
  const fact = (f: FactContent): Fact => ({
    value: text(f.value),
    label: text(f.label),
  });

  return {
    ...ui,
    meta: {
      ...ui.meta,
      title: text(site.seo.title),
      description: text(site.seo.description),
    },
    hero: {
      ...ui.hero,
      title: text(hero.title),
      lead: text(hero.lead),
      photoAlt: text(hero.photoAlt),
      facts: {
        schedule: fact(hero.facts.schedule),
        ages: fact(hero.facts.ages),
        levels: fact(hero.facts.levels),
        area: text(hero.facts.area),
      },
    },
    directions: {
      heading: ui.directions.heading,
      items: programs.items.map(card),
      library: {
        ...ui.directions.library,
        title: text(programs.library.title),
        text: text(programs.library.text),
      },
    },
    levels: {
      ...ui.levels,
      items: levels.items.map((level) => ({
        badge: text(level.badge),
        title: text(level.title),
        text: text(level.text),
        tone: level.tone,
      })),
    },
    reviews: {
      ...ui.reviews,
      items: reviews.items.map((r) => ({
        name: text(r.name),
        review: text(r.review),
      })),
    },
  };
}

export const dictionaries: Record<Lang, Dictionary> = {
  ru: withContent("ru", ru),
  en: withContent("en", en),
};
