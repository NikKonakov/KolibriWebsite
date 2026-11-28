import { describe, expect, it } from "vitest";
import { school, whatsappLink } from "./school";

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
