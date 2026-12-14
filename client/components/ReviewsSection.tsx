import { ArrowRight } from "lucide-react";
import ExternalLink from "./ExternalLink";
import Section from "./Section";
import { useI18n } from "@/i18n/LanguageContext";
import { school } from "@/content/school";

export default function ReviewsSection() {
  const { t } = useI18n();
  // The school may remove every review in Pages CMS. A heading over no
  // reviews looks broken, and no menu link points here, so leave it out.
  if (t.reviews.items.length === 0) return null;

  return (
    <Section
      id="reviews"
      tone="sand"
      title={t.reviews.heading}
      intro={t.reviews.note}
    >
      {/* Two columns from md up at any count: an odd last review takes the
          whole row instead of sitting alone in half of it. gridClass()
          would stack an odd number of reviews in a single column. */}
      <ul className="grid gap-4 md:grid-cols-2">
        {t.reviews.items.map((item, i) => (
          <li key={i} className="flex md:last:odd:col-span-2">
            <figure className="flex w-full flex-col gap-3 rounded-[20px] bg-white p-6">
              <span
                aria-hidden="true"
                className="font-display text-5xl font-black leading-[0.6] text-kolibri-orange-deep"
              >
                “
              </span>
              <blockquote className="text-base">{item.review}</blockquote>
              <figcaption className="mt-auto text-[15px] font-bold">
                {item.name}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <ExternalLink
        href={school.google}
        className="inline-flex min-h-[44px] items-center gap-1.5 self-start font-bold text-kolibri-teal no-underline hover:underline"
      >
        {t.reviews.googleLink}
        <ArrowRight aria-hidden="true" className="h-[18px] w-[18px]" />
      </ExternalLink>
    </Section>
  );
}
