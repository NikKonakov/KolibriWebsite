import { BookUser, LogIn, UserPlus } from "lucide-react";
import ExternalLink from "./ExternalLink";
import IconTile from "./IconTile";
import Section from "./Section";
import { useI18n } from "@/i18n/LanguageContext";
import { school, whatsappLink } from "@/content/school";
import { buttonClass } from "@/lib/button";
import { GRIDS, gridClass } from "@/lib/grid";
import { iconFor, toneAt } from "@/lib/icons";

const cardClass = "flex flex-col gap-3 rounded-[20px] bg-white p-6";
const titleClass = "font-display text-[21px] font-extrabold leading-tight";

/**
 * The school's programs, in its own wording (content/programs.json), then
 * the library card.
 */
export default function Directions() {
  const { t } = useI18n();

  return (
    <Section id="directions" tone="teal" title={t.directions.heading}>
      <ul className={gridClass(t.directions.items.length + 1, GRIDS.programs)}>
        {t.directions.items.map((item, i) => (
          <li key={i} className={cardClass}>
            <IconTile icon={iconFor(item.icon)} tone={toneAt(i)} />
            <h3 className={titleClass}>{item.title}</h3>
            <p className="text-[15px] text-kolibri-body">{item.text}</p>
          </li>
        ))}
        <LibraryCard />
      </ul>
    </Section>
  );
}

/**
 * The online catalog (Libib) is open only to registered readers, and Libib
 * has no self-registration: the school adds readers. So "Sign up" opens
 * WhatsApp with a ready-made request in the page language.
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
