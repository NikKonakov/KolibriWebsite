import { site, type SiteContent } from "./editable";

const digits = (phone: string) => phone.replace(/\D/g, "");

// schema.org wants "+1-403-614-0284" for a North American number.
function internationalPhone(phone: string): string {
  const d = digits(phone);
  return d.length === 11 && d.startsWith("1")
    ? `+1-${d.slice(1, 4)}-${d.slice(4, 7)}-${d.slice(7)}`
    : `+${d}`;
}

/**
 * Contacts and links from content/site.json (edited in Pages CMS). Pages CMS
 * saves a field exactly as typed, so spaces at its edges are dropped here,
 * before they reach the links, the email address and the structured data.
 * The call and WhatsApp links are built from the digits, so nobody types a
 * link.
 */
export function siteFacts(content: SiteContent) {
  const clean = (value?: string | null) => value?.trim() ?? "";
  const { address, links } = content;
  return {
    phone: clean(content.phone),
    phoneHref: `tel:+${digits(content.phone)}`,
    phoneE164: internationalPhone(content.phone),
    whatsapp: `https://wa.me/${digits(content.whatsapp)}`,
    email: clean(content.email),
    address: {
      street: clean(address.street),
      /** Office and floor; empty when the school has none. */
      unit: clean(address.unit),
      city: clean(address.city),
      region: clean(address.region),
      postalCode: clean(address.postalCode),
      country: "CA",
    },
    facebook: clean(links.facebook),
    google: clean(links.google),
    /** Empty until the school has an Instagram account: the link is hidden. */
    instagram: clean(links.instagram),
    library: clean(links.library),
  };
}

// School facts for every component, the SEO tags and the structured data.
export const school = {
  ...siteFacts(site),
  /**
   * "Report a website problem" in the footer: opens a new GitHub issue in the
   * site's repository with the form in .github/ISSUE_TEMPLATE/site-problem.yml.
   * It needs a free GitHub account, and issues are public.
   */
  reportProblem:
    "https://github.com/NikKonakov/KolibriWebsite/issues/new?template=site-problem.yml",
  logo: "/logo.webp",
} as const;

/** The street line of the address, with the unit when there is one. */
export function streetAddress(address: { street: string; unit: string }) {
  return [address.street, address.unit].filter(Boolean).join(", ");
}

/** The message is URL-encoded, so quotes, «» and line breaks can't break the link. */
export function whatsappLink(message?: string): string {
  return message
    ? `${school.whatsapp}?text=${encodeURIComponent(message)}`
    : school.whatsapp;
}
