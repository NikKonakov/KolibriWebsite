import { LibraryBig, LogIn, UserPlus } from "lucide-react";
import ExternalLink from "./ExternalLink";
import IconTile from "./IconTile";
import Section from "./Section";
import { useI18n } from "@/i18n/LanguageContext";
import { school, whatsappLink } from "@/content/school";
import { buttonClass } from "@/lib/button";
import { iconFor, toneAt } from "@/lib/icons";

/**
 * The school's programs as cards, followed by the library panel. Texts and
 * icons come from content/programs.json (Pages CMS); tile colours alternate.
 */
export default function Directions() {
  const { t } = useI18n();

  return (
    <Section id="directions" tone="teal" title={t.directions.heading}>
      {/* Wrapping flex row: cards in a short last row grow to fill it, so
          5 cards show as 3 + 2 with no empty slot. */}
      <ul className="flex flex-wrap gap-4">
        {t.directions.items.map((item, index) => (
          <li
            key={index}
            className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-[20px] bg-white p-6"
          >
            <IconTile icon={iconFor(item.icon)} tone={toneAt(index)} />
            <h3 className="font-display text-[21px] font-extrabold leading-tight">
              {item.title}
            </h3>
            <p className="text-[15px] text-kolibri-body">{item.text}</p>
          </li>
        ))}
      </ul>
      <LibraryAccess />
    </Section>
  );
}

/**
 * Library panel. The online catalog (Libib) is only open to registered
 * readers, and Libib has no self-registration: the school adds readers.
 * So "Sign in" opens the catalog's login, and "Register" opens WhatsApp
 * with a ready-made request to the school, in the page language.
 */
function LibraryAccess() {
  const { t } = useI18n();
  const library = t.directions.library;

  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-[20px] bg-white p-6">
      <div className="flex min-w-0 flex-[1_1_380px] items-start gap-4">
        <IconTile icon={LibraryBig} tone="teal" />
        <div className="flex flex-col gap-1.5">
          <h3 className="font-display text-[21px] font-extrabold">
            {library.title}
          </h3>
          <p className="text-[15px] text-kolibri-body">{library.text}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <ExternalLink href={school.library} className={buttonClass("teal")}>
          <LogIn aria-hidden="true" className="h-[18px] w-[18px]" />
          {library.signIn}
        </ExternalLink>
        <ExternalLink
          href={whatsappLink(library.registerMessage)}
          className={buttonClass("teal-outline")}
        >
          <UserPlus aria-hidden="true" className="h-[18px] w-[18px]" />
          {library.register}
        </ExternalLink>
      </div>
    </div>
  );
}
