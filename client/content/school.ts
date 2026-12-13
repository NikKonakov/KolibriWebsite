import { site } from "./editable";

const digits = (phone: string) => phone.replace(/\D/g, "");

// schema.org wants "+1-403-614-0284" for a North American number.
function internationalPhone(phone: string): string {
  const d = digits(phone);
  return d.length === 11 && d.startsWith("1")
    ? `+1-${d.slice(1, 4)}-${d.slice(4, 7)}-${d.slice(7)}`
    : `+${d}`;
}

// School facts for every component, the SEO tags and the structured data.
// Contacts and links come from content/site.json (edited in Pages CMS). The
// call and WhatsApp links are built from the digits, so nobody types a link.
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
   * A GitHub issue form: the site has no server to take reports. It needs a
   * GitHub account, and issues are public, so it asks for no personal details.
   */
  reportProblem:
    "https://github.com/NikKonakov/KolibriWebsite/issues/new?template=site-problem.yml",
  logo: "/logo.webp",
} as const;

/** The message is URL-encoded, so quotes, «» and line breaks can't break the link. */
export function whatsappLink(message?: string): string {
  return message
    ? `${school.whatsapp}?text=${encodeURIComponent(message)}`
    : school.whatsapp;
}
