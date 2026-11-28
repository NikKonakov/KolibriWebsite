import IconTile from "./IconTile";
import Section from "./Section";
import { useI18n } from "@/i18n/LanguageContext";
import { iconFor, toneAt } from "@/lib/icons";

/**
 * "Why parents choose Kolibri": short reasons with icons. Texts and icons
 * come from content/why-us.json (Pages CMS); tile colours alternate.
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
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 lg:grid-cols-5">
        {t.whyUs.items.map((item, index) => (
          <li key={index} className="flex flex-col gap-2.5">
            <IconTile icon={iconFor(item.icon)} tone={toneAt(index)} />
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
