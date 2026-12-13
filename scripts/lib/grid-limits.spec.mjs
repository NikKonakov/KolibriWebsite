import { describe, expect, it } from "vitest";
import { SCHEMA } from "./content.mjs";
import { GRIDS } from "../../client/lib/grid.ts";
import { MAX_NEWS } from "../../client/content/news.ts";

/** The list limits the content check enforces for `file` (and the forms). */
const limits = (file) => {
  const { min, max } = SCHEMA[file].fields.items;
  return { min, max };
};

// The forms and the content check allow only list sizes the page lays out
// without a card alone in the last row (client/lib/grid.spec.ts checks
// every count in GRIDS[...].cards).
describe("list limits fit the grids", () => {
  it("programs: the programs plus the library card", () => {
    const { min, max } = limits("programs.json");
    expect(min + 1).toBeGreaterThanOrEqual(GRIDS.programs.cards[0]);
    expect(max + 1).toBeLessThanOrEqual(GRIDS.programs.cards[1]);
  });

  it("levels", () => {
    const { min, max } = limits("levels.json");
    expect(min).toBeGreaterThanOrEqual(GRIDS.levels.cards[0]);
    expect(max).toBeLessThanOrEqual(GRIDS.levels.cards[1]);
  });

  it("reviews: none hides the section", () => {
    const { min, max } = limits("reviews.json");
    expect(Math.max(min, 1)).toBeGreaterThanOrEqual(GRIDS.reviews.cards[0]);
    expect(max).toBeLessThanOrEqual(GRIDS.reviews.cards[1]);
  });

  it("gallery", () => {
    const { min, max } = limits("gallery.json");
    expect(min).toBeGreaterThanOrEqual(GRIDS.gallery.cards[0]);
    expect(max).toBeLessThanOrEqual(GRIDS.gallery.cards[1]);
  });

  it("news: Facebook posts and announcements, cut to the newest few", () => {
    expect(limits("announcements.json").min).toBe(0);
    expect(GRIDS.news.cards).toEqual([1, MAX_NEWS]);
  });
});
