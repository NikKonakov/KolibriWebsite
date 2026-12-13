import { describe, expect, it } from "vitest";
import type { SiteContent } from "./editable";
import { school, siteFacts, streetAddress, whatsappLink } from "./school";

/** Contacts as Pages CMS may save them: spaces at the edges, no unit. */
const saved: SiteContent = {
  phone: " +1 (403) 555-0100 ",
  whatsapp: "+1 403 555 0199\n",
  email: " school@example.com ",
  address: {
    street: " 1 Main St SE ",
    unit: "  ",
    city: "Calgary ",
    region: " AB",
    postalCode: " T2P 1J9 ",
  },
  links: {
    facebook: " https://www.facebook.com/example ",
    instagram: null,
    google: "https://maps.example/school ",
    library: "\nhttps://library.example/",
  },
  seo: {
    title: { ru: "Школа", en: "School" },
    description: { ru: "Школа", en: "School" },
  },
};

describe("siteFacts", () => {
  const facts = siteFacts(saved);

  it("drops spaces left at the edges of a field", () => {
    expect(facts.phone).toBe("+1 (403) 555-0100");
    expect(facts.email).toBe("school@example.com");
    expect(facts.facebook).toBe("https://www.facebook.com/example");
    expect(facts.google).toBe("https://maps.example/school");
    expect(facts.library).toBe("https://library.example/");
    expect(facts.address).toEqual({
      street: "1 Main St SE",
      unit: "",
      city: "Calgary",
      region: "AB",
      postalCode: "T2P 1J9",
      country: "CA",
    });
  });

  it("builds the call and WhatsApp links from the digits", () => {
    expect(facts.phoneHref).toBe("tel:+14035550100");
    expect(facts.phoneE164).toBe("+1-403-555-0100");
    expect(facts.whatsapp).toBe("https://wa.me/14035550199");
    expect(siteFacts({ ...saved, phone: "+7 912 345-67-89" }).phoneE164).toBe(
      "+79123456789",
    );
  });

  it("leaves an empty unit or Instagram link empty", () => {
    expect(facts.address.unit).toBe("");
    expect(facts.instagram).toBe("");
    const noUnit = { ...saved, address: { ...saved.address, unit: undefined } };
    expect(siteFacts(noUnit).address.unit).toBe("");
  });
});

describe("streetAddress", () => {
  it("adds the unit after a comma only when there is one", () => {
    expect(streetAddress({ street: "1 Main St SE", unit: "" })).toBe(
      "1 Main St SE",
    );
    expect(streetAddress({ street: "1 Main St SE", unit: "Suite 200" })).toBe(
      "1 Main St SE, Suite 200",
    );
  });
});

describe("school contacts from content/site.json", () => {
  it("builds the call, WhatsApp and schema.org numbers from the digits", () => {
    expect(school.phoneHref).toMatch(/^tel:\+\d{10,15}$/);
    expect(school.whatsapp).toMatch(/^https:\/\/wa\.me\/\d{10,15}$/);
    expect(school.phoneE164).toMatch(/^\+\d/);
    const digits = school.phone.replace(/\D/g, "");
    expect(school.phoneHref).toBe(`tel:+${digits}`);
    expect(school.phoneE164.replace(/\D/g, "")).toBe(digits);
  });
});

describe("whatsappLink", () => {
  it("opens the school's chat", () => {
    expect(whatsappLink()).toBe(school.whatsapp);
    expect(whatsappLink()).toMatch(/^https:\/\/wa\.me\/\d+$/);
  });

  it("URL-encodes the pre-filled message", () => {
    const link = whatsappLink("Здравствуйте! «Колибри» & co?\nСпасибо");
    expect(link.startsWith(`${school.whatsapp}?text=`)).toBe(true);
    const query = link.split("?text=")[1];
    expect(query).not.toMatch(/[\s«»&?]/u);
    const message = new URL(link).searchParams.get("text");
    expect(message).toBe("Здравствуйте! «Колибри» & co?\nСпасибо");
  });
});
