import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The reviews as Pages CMS saved them; each test sets how many.
const saved = vi.hoisted(() => ({ items: [] as unknown[] }));

vi.mock("@/content/editable", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/content/editable")>()),
  reviews: saved,
}));

/** The section's markup with `count` reviews. */
async function withReviews(count: number) {
  saved.items = Array.from({ length: count }, (_, i) => ({
    name: { ru: `Родитель ${i + 1}`, en: `Parent ${i + 1}` },
    review: { ru: "Спасибо!", en: "Thank you!" },
  }));
  vi.resetModules();
  const { default: ReviewsSection } = await import("./ReviewsSection");
  return renderToString(<ReviewsSection />);
}

describe("ReviewsSection", () => {
  it("keeps two columns at any count, an odd last review spanning both", async () => {
    for (let count = 1; count <= 12; count++) {
      const html = await withReviews(count);
      expect(html, `${count} reviews`).toContain(
        '<ul class="grid gap-4 md:grid-cols-2">',
      );
      expect(html.match(/<li [^>]*>/g), `${count} reviews`).toEqual(
        Array(count).fill('<li class="flex md:last:odd:col-span-2">'),
      );
    }
  });

  it("is hidden without reviews", async () => {
    expect(await withReviews(0)).toBe("");
  });
});
