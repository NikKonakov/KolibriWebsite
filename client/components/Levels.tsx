import Section from "./Section";
import { useI18n } from "@/i18n/LanguageContext";
import { cn } from "@/lib/utils";

/**
 * "Class levels": cards from "First steps" to Russian as a foreign language,
 * in the order set in content/levels.json (Pages CMS). An ordered list, so
 * screen readers announce the sequence.
 */
export default function Levels() {
  const { t } = useI18n();

  return (
    <Section
      id="levels"
      tone="cream"
      title={t.levels.heading}
      intro={t.levels.intro}
    >
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {t.levels.items.map((level, index) => (
          <li
            key={index}
            className="flex flex-col gap-2.5 rounded-[20px] border border-kolibri-line bg-white p-[22px]"
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full font-display font-black",
                level.tone === "teal"
                  ? "bg-kolibri-teal-badge text-kolibri-teal-dark"
                  : "bg-kolibri-orange",
                // "РКИ" and "RFL" only fit the circle in smaller letters.
                [...level.badge].length > 2 && "text-xs",
              )}
            >
              {level.badge}
            </span>
            <h3 className="font-display text-[19px] font-extrabold">
              {level.title}
            </h3>
            <p className="text-[15px] text-kolibri-muted">{level.text}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
