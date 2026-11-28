import { site } from "./editable";

/** Digits of a phone number: "+1 (403) 614-0284" → "14036140284". */
const digits = (phone: string) => phone.replace(/\D/g, "");

/**
 * Phone number in the form schema.org expects: "+1-403-614-0284" for North
 * American numbers, "+<digits>" for any other.
 */
function internationalPhone(phone: string): string {
  const d = digits(phone);
  return d.length === 11 && d.startsWith("1")
    ? `+1-${d.slice(1, 4)}-${d.slice(4, 7)}-${d.slice(7)}`
    : `+${d}`;
}

/**
 * School facts in one place. Contacts, address and links come from
 * content/site.json (edited in Pages CMS); every component, the SEO tags and
 * the structured data read them from here. The call and WhatsApp links are
 * built from the digits of the numbers, so nobody has to type a link.
 */
export const school = {
  phone: site.phone,
  phoneHref: `tel:+${digits(site.phone)}`,
  phoneE164: internationalPhone(site.phone),
  whatsapp: `https://wa.me/${digits(site.whatsapp)}`,
  email: site.email,
  address: { ...site.address, country: "CA" },
  facebook: site.links.facebook,
  google: site.links.google,
  instagram: site.links.instagram,
  library: site.links.library,
  /**
   * "Report a website problem" in the footer: opens a new GitHub issue in the
   * site's repository with the form in .github/ISSUE_TEMPLATE/site-problem.yml.
   * It needs a free GitHub account, and issues are public.
   */
  reportProblem:
    "https://github.com/NikKonakov/KolibriWebsite/issues/new?template=site-problem.yml",
  logo: "/kolibriImageCanva.jpg",
} as const;

/**
 * Link that opens a WhatsApp chat with the school, optionally with a
 * pre-filled message (e.g. a library registration request). The message is
 * URL-encoded, so quotes, «» and line breaks can't break the link.
 */
export function whatsappLink(message?: string): string {
  return message
    ? `${school.whatsapp}?text=${encodeURIComponent(message)}`
    : school.whatsapp;
}
