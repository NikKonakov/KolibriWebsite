import Section from "./Section";
import { useI18n } from "@/i18n/LanguageContext";
import { GRIDS, gridClass } from "@/lib/grid";
import { cn } from "@/lib/utils";

/** An ordered list, so screen readers announce the sequence. */
export default function Levels() {
  const { t } = useI18n();

  return (
    <Section id="levels" tone="cream" title={t.levels.heading}>
      <ol className={gridClass(t.levels.items.length, GRIDS.levels)}>
        {t.levels.items.map((level, i) => {
          const isTeal = level.tone === "teal";
          return (
            <li
              key={i}
              className="flex flex-col gap-2.5 rounded-[20px] border border-kolibri-line bg-white p-[22px]"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full font-display font-black",
                  isTeal ? "bg-kolibri-teal-badge" : "bg-kolibri-orange",
                  // "РКИ" and "RFL" fit the circle only in smaller letters.
                  [...level.badge].length > 2 && "text-xs",
                  isTeal && "text-kolibri-teal-dark",
                )}
              >
                {level.badge}
              </span>
              <h3 className="font-display text-[19px] font-extrabold">
                {level.title}
              </h3>
              <p className="text-[15px] text-kolibri-muted">{level.text}</p>
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
