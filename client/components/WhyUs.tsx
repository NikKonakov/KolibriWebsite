import IconTile from "./IconTile";
import Section from "./Section";
import { useI18n } from "@/i18n/LanguageContext";
import { iconFor, toneAt } from "@/lib/icons";

/**
 * "Why parents choose Kolibri": short reasons with icons, from
 * content/why-us.json (Pages CMS). The tiles alternate orange and teal.
 */
export default function WhyUs() {
  const { t } = useI18n();

  return (
    <Section
      id="why"
      tone="white"
      title={t.whyUs.heading}
      intro={t.whyUs.intro}
    >
      {/* Not gridClass(): the reasons have no card background, so a short
          last row doesn't stand out, and the width, not the number of
          reasons, decides how many fit side by side. */}
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-x-4 gap-y-6">
        {t.whyUs.items.map((item, i) => (
          <li key={i} className="flex flex-col gap-2.5">
            <IconTile icon={iconFor(item.icon)} tone={toneAt(i)} />
            <h3 className="font-display text-lg font-extrabold leading-tight">
              {item.title}
            </h3>
            <p className="text-[15px] text-kolibri-muted">{item.text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
