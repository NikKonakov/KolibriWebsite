import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  GRIDS,
  columnsFor,
  gridClass,
  lastPhotoClass,
  type Grid,
} from "./grid";

const PREFIX = { base: "", sm: "sm:", md: "md:", lg: "lg:" } as const;

/** Every count from min to max. */
const counts = ([min, max]: readonly [number, number]) =>
  Array.from({ length: max - min + 1 }, (_, i) => min + i);

/** One card alone in the last row of a grid with more than one column. */
const leavesOneAlone = (count: number, columns: number) =>
  count > 1 && columns > 1 && count % columns === 1;

const cardGrids = Object.entries(GRIDS).filter(([name]) => name !== "gallery");

describe("gridClass", () => {
  it("gives the card counts of PR #2's page its hand-written classes", () => {
    expect(gridClass(6, GRIDS.programs)).toBe(
      "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
    );
    expect(gridClass(4, GRIDS.levels)).toBe(
      "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
    );
    expect(gridClass(4, GRIDS.reviews)).toBe("grid gap-4 md:grid-cols-2");
    expect(gridClass(12, GRIDS.gallery)).toBe(
      "grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4",
    );
    expect(gridClass(6, GRIDS.news)).toBe(
      "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
    );
  });

  it.each(cardGrids)(
    "never leaves a card alone in the last row (%s)",
    (_, grid: Grid) => {
      for (const count of counts(grid.cards)) {
        for (const { breakpoint, columns } of columnsFor(count, grid)) {
          expect(
            leavesOneAlone(count, columns),
            `${count} cards, ${columns} columns from ${breakpoint}`,
          ).toBe(false);
        }
      }
    },
  );

  it("keeps one card at the width it has among others", () => {
    expect(gridClass(1, GRIDS.levels)).toBe(
      "grid gap-4 sm:grid-cols-2 lg:grid-cols-4",
    );
    expect(gridClass(1, GRIDS.reviews)).toBe("grid gap-4 md:grid-cols-2");
    expect(gridClass(1, GRIDS.news)).toBe(
      "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
    );
  });

  it("prefers full rows: 3 cards in one row, 5 in rows of 3 and 2", () => {
    expect(gridClass(3, GRIDS.programs)).toBe("grid gap-4 lg:grid-cols-3");
    expect(gridClass(5, GRIDS.levels)).toBe("grid gap-4 lg:grid-cols-3");
    expect(gridClass(10, GRIDS.gallery)).toBe(
      "grid grid-cols-2 gap-2 lg:grid-cols-4",
    );
  });

  it("returns only classes written out in grid.ts, so Tailwind sees them", () => {
    const source = fs.readFileSync(
      path.join(import.meta.dirname, "grid.ts"),
      "utf8",
    );
    const written = new Set(
      [...source.matchAll(/"([^"]*)"/g)].flatMap((m) => m[1].split(" ")),
    );
    for (const grid of Object.values(GRIDS)) {
      for (let count = 1; count <= 40; count++) {
        const classes = `${gridClass(count, grid)} ${lastPhotoClass(count) ?? ""}`;
        for (const name of classes.split(" ").filter(Boolean)) {
          expect(written.has(name), name).toBe(true);
        }
      }
    }
  });
});

describe("lastPhotoClass", () => {
  it("leaves the last photo in place when it has company", () => {
    expect(lastPhotoClass(12)).toBeUndefined();
    expect(lastPhotoClass(24)).toBeUndefined();
  });

  it("centres the last photo wherever it would sit alone", () => {
    for (const count of counts(GRIDS.gallery.cards)) {
      const classes = (lastPhotoClass(count) ?? "").split(" ");
      let centred = false;
      for (const { breakpoint, columns } of columnsFor(count, GRIDS.gallery)) {
        const alone = leavesOneAlone(count, columns);
        const at = `${count} photos, ${columns} columns from ${breakpoint}`;
        const prefix = PREFIX[breakpoint];
        expect(classes.includes(`${prefix}col-span-full`), at).toBe(alone);
        expect(classes.includes(`${prefix}justify-self-center`), at).toBe(
          alone,
        );
        expect(classes.includes(`${prefix}col-auto`), at).toBe(
          centred && !alone,
        );
        centred = alone;
      }
    }
  });

  it("puts the photo back in the row from the breakpoint where it fits", () => {
    // 9 photos: 2 columns leave one alone, 3 columns make three full rows.
    expect(lastPhotoClass(9)).toBe(
      "col-span-full w-[calc(50%-4px)] justify-self-center md:col-auto md:w-auto md:justify-self-auto",
    );
    // 13 photos leave one alone in 2, 3 and 4 columns.
    expect(lastPhotoClass(13)).toBe(
      "col-span-full w-[calc(50%-4px)] justify-self-center md:col-span-full md:w-[calc((100%-16px)/3)] md:justify-self-center lg:col-span-full lg:w-[calc(25%-6px)] lg:justify-self-center",
    );
  });
});
