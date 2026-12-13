import { describe, expect, it } from "vitest";
import { render } from "../entry-server";
import { dictionaries } from "@/i18n/translations";
import { school } from "@/content/school";

/** Text as React writes it into HTML ("&" → "&amp;", "'" → "&#x27;"…). */
const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");

const pages = [
  { url: "/", lang: "ru" as const },
  { url: "/en/", lang: "en" as const },
];

// Renders the home page as the build's prerender does.
describe.each(pages)("home page $url", ({ url, lang }) => {
  const html = render(url);
  const t = dictionaries[lang];

  it("renders the page in its language with exactly one <h1>", () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).toContain(escapeHtml(t.hero.title));
    for (const item of t.directions.items) {
      expect(html).toContain(escapeHtml(item.title));
    }
    expect(html).not.toMatch(/undefined|\[object Object\]/);
  });

  it("opens every new-tab link with rel=noopener noreferrer", () => {
    const newTabLinks = html.match(/<a [^>]*target="_blank"[^>]*>/g) ?? [];
    expect(newTabLinks.length).toBeGreaterThan(0);
    for (const link of newTabLinks) {
      expect(link).toContain('rel="noopener noreferrer"');
    }
  });

  it("links only to https, tel:, mailto: or this site", () => {
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    for (const href of hrefs) {
      expect(href).toMatch(/^(https:\/\/|tel:|mailto:|\/|#)/);
    }
  });

  it("describes every image (alt text, empty for decorative ones)", () => {
    const images = html.match(/<img [^>]*>/g) ?? [];
    expect(images.length).toBeGreaterThan(0);
    for (const img of images) expect(img).toMatch(/ alt="/);
  });

  it("has a section for every menu link", () => {
    const anchors = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    for (const id of new Set(anchors)) {
      if (id !== "top") expect(html).toContain(`id="${id}"`);
    }
  });

  it("lets the logo link (#top) scroll to the very top", () => {
    // Browsers scroll "#top" to the top of the page only when no element
    // has that id; an id="top" on a section stops below the header.
    expect(html).toContain('href="#top"');
    expect(html).not.toContain('id="top"');
  });

  it("links the footer to the site's GitHub problem form", () => {
    const footer = html.match(/<footer[\s\S]*<\/footer>/)?.[0] ?? "";
    expect(footer).toContain(`href="${escapeHtml(school.reportProblem)}"`);
    expect(footer).toContain(`>${escapeHtml(t.footer.reportProblem)}</a>`);
  });

  it("pre-fills the library registration message in the page language", () => {
    const encoded = encodeURIComponent(t.directions.library.registerMessage);
    expect(html).toContain(escapeHtml(`${school.whatsapp}?text=${encoded}`));
  });
});
