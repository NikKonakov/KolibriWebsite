import {
  BookOpen,
  BookUser,
  Drama,
  LibraryBig,
  LogIn,
  Search,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import ExternalLink from "./ExternalLink";
import IconTile from "./IconTile";
import Section from "./Section";
import { useI18n } from "@/i18n/LanguageContext";
import type { DirectionId } from "@/i18n/translations";
import { school, whatsappLink } from "@/content/school";
import { buttonClass } from "@/lib/button";

/** Icon and tile color of each program; texts come from translations.ts. */
const DIRECTIONS: {
  id: DirectionId;
  Icon: LucideIcon;
  tone: "orange" | "teal";
}[] = [
  { id: "language", Icon: BookOpen, tone: "orange" },
  { id: "theatre", Icon: Drama, tone: "teal" },
  { id: "discovery", Icon: Search, tone: "orange" },
  { id: "books", Icon: LibraryBig, tone: "teal" },
  { id: "teens", Icon: Users, tone: "orange" },
];

const cardClass = "flex flex-col gap-3 rounded-[20px] bg-white p-6";
const titleClass = "font-display text-[21px] font-extrabold leading-tight";

/**
 * The school's five programs as cards (wording chosen by the school), and
 * the library as the sixth.
 */
export default function Directions() {
  const { t } = useI18n();

  return (
    <Section id="directions" tone="teal" title={t.directions.heading}>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {DIRECTIONS.map(({ id, Icon, tone }) => (
          <li key={id} className={cardClass}>
            <IconTile icon={Icon} tone={tone} />
            <h3 className={titleClass}>{t.directions.items[id].title}</h3>
            <p className="text-[15px] text-kolibri-body">
              {t.directions.items[id].text}
            </p>
          </li>
        ))}
        <LibraryCard />
      </ul>
    </Section>
  );
}

/**
 * The library card. The online catalog (Libib) is only open to registered
 * readers, and Libib has no self-registration: the school adds readers.
 * So "Sign in" opens the catalog's login, and "Sign up" opens WhatsApp
 * with a ready-made request to the school, in the page language.
 */
function LibraryCard() {
  const { t } = useI18n();
  const library = t.directions.library;

  return (
    <li className={cardClass}>
      <IconTile icon={BookUser} tone="teal" />
      <h3 className={titleClass}>{library.title}</h3>
      <p className="text-[15px] text-kolibri-body">{library.text}</p>
      <div className="mt-auto flex flex-wrap gap-2.5 pt-1">
        <ExternalLink
          href={school.library}
          className={buttonClass("teal", "px-4")}
        >
          <LogIn aria-hidden="true" className="h-[18px] w-[18px]" />
          {library.signIn}
        </ExternalLink>
        <ExternalLink
          href={whatsappLink(library.registerMessage)}
          className={buttonClass("teal-outline", "px-4")}
        >
          <UserPlus aria-hidden="true" className="h-[18px] w-[18px]" />
          {library.register}
        </ExternalLink>
      </div>
    </li>
  );
}
