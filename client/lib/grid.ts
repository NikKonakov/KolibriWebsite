/**
 * Grid columns that follow the number of cards. The school sets how many
 * programs, levels, reviews, photos and announcements there are in Pages
 * CMS, and fixed column classes leave a card alone in the last row for some
 * counts. So each breakpoint takes the column count that suits the number
 * of cards. The list limits in scripts/lib/content.mjs keep every count
 * the forms allow within the `cards` below (grid-limits.spec.mjs).
 */

type Breakpoint = "base" | "sm" | "md" | "lg";

/** Smallest and largest number, both included. */
type Range = readonly [min: number, max: number];

export interface Grid {
  /** Card counts the page can have; grid.spec.ts checks each layout. */
  cards: Range;
  gap: string;
  /**
   * Column counts allowed from each breakpoint up. Without a `base` range,
   * phones get one column, as a CSS grid without grid-cols-* does.
   */
  columns: Partial<Record<Breakpoint, Range>>;
}

export const GRIDS = {
  /** The programs, then the library card. */
  programs: {
    cards: [2, 6],
    gap: "gap-4",
    columns: { sm: [1, 2], lg: [2, 3] },
  },
  levels: {
    cards: [1, 6],
    gap: "gap-4",
    columns: { sm: [1, 2], lg: [2, 4] },
  },
  /** With no reviews, the section is hidden. */
  reviews: {
    cards: [1, 12],
    gap: "gap-4",
    columns: { md: [1, 2] },
  },
  /**
   * Photos stay two abreast on phones, so an odd number leaves one alone:
   * lastPhotoClass() centres it.
   */
  gallery: {
    cards: [2, 40],
    gap: "gap-2",
    columns: { base: [2, 2], md: [2, 3], lg: [2, 4] },
  },
  /** Facebook posts and announcements together (MAX_NEWS). */
  news: {
    cards: [1, 6],
    gap: "gap-4",
    columns: { sm: [1, 2], lg: [2, 3] },
  },
} as const satisfies Record<string, Grid>;

const BREAKPOINTS: readonly Breakpoint[] = ["base", "sm", "md", "lg"];

// Every class is written out in full: Tailwind generates CSS only for class
// names it finds in the source.
const COLUMNS: Record<Breakpoint, Record<number, string>> = {
  base: {
    1: "grid-cols-1",
    2: "grid-cols-2",
    3: "grid-cols-3",
    4: "grid-cols-4",
  },
  sm: {
    1: "sm:grid-cols-1",
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-3",
    4: "sm:grid-cols-4",
  },
  md: {
    1: "md:grid-cols-1",
    2: "md:grid-cols-2",
    3: "md:grid-cols-3",
    4: "md:grid-cols-4",
  },
  lg: {
    1: "lg:grid-cols-1",
    2: "lg:grid-cols-2",
    3: "lg:grid-cols-3",
    4: "lg:grid-cols-4",
  },
};

// A photo alone in the last row spans the row at the width of one column
// of the gap-2 (8 px) gallery, centred. Only the column counts a lone photo
// can occur at: 2 on phones, 3 on tablets, 4 on desktops (grid.spec.ts).
const CENTRED: Record<Breakpoint, Record<number, string>> = {
  base: { 2: "col-span-full w-[calc(50%-4px)] justify-self-center" },
  sm: {},
  md: {
    3: "md:col-span-full md:w-[calc((100%-16px)/3)] md:justify-self-center",
  },
  lg: { 4: "lg:col-span-full lg:w-[calc(25%-6px)] lg:justify-self-center" },
};

// Undoes CENTRED from a breakpoint on where the photo has company again.
const IN_ROW: Record<Breakpoint, string> = {
  base: "",
  sm: "sm:col-auto sm:w-auto sm:justify-self-auto",
  md: "md:col-auto md:w-auto md:justify-self-auto",
  lg: "lg:col-auto lg:w-auto lg:justify-self-auto",
};

export interface Columns {
  breakpoint: Breakpoint;
  columns: number;
  /** One card alone in the last row: every allowed column count leaves one. */
  lone: boolean;
}

/**
 * The column count at each breakpoint of `grid` for `count` cards. It skips
 * counts that leave one card alone in the last row, then prefers the fewest
 * rows, the fewest empty places and the fewest columns. A single card keeps
 * the width it has among others (the most columns).
 */
export function columnsFor(count: number, grid: Grid): Columns[] {
  return BREAKPOINTS.flatMap((breakpoint) => {
    const range = grid.columns[breakpoint];
    return range ? [{ breakpoint, ...pickColumns(count, range) }] : [];
  });
}

function pickColumns(count: number, [min, max]: Range) {
  if (count <= 1) return { columns: max, lone: false };
  const options = [];
  for (let columns = min; columns <= max; columns++) {
    const rows = Math.ceil(count / columns);
    const empty = rows * columns - count;
    options.push({ columns, lone: count % columns === 1, rows, empty });
  }
  // sort() keeps equal options in order, so a tie goes to fewer columns.
  options.sort(
    (a, b) =>
      Number(a.lone) - Number(b.lone) || a.rows - b.rows || a.empty - b.empty,
  );
  const { columns, lone } = options[0];
  return { columns, lone };
}

/**
 * Classes of a grid of `count` cards, in the order hand-written classes
 * had: "grid", the phone columns, the gap, then the wider breakpoints, e.g.
 * "grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4".
 */
export function gridClass(count: number, grid: Grid): string {
  const phone: string[] = [];
  const wider: string[] = [];
  let previous = 1; // a grid without grid-cols-* has one column
  for (const { breakpoint, columns } of columnsFor(count, grid)) {
    if (columns === previous) continue;
    const list = breakpoint === "base" ? phone : wider;
    list.push(COLUMNS[breakpoint][columns]);
    previous = columns;
  }
  return ["grid", ...phone, grid.gap, ...wider].join(" ");
}

/**
 * Classes of the gallery's last photo: centred wherever it would sit alone
 * in the last row, so the gap looks intended. Undefined when it never does.
 */
export function lastPhotoClass(count: number): string | undefined {
  const classes: string[] = [];
  let centred = false;
  const layout = columnsFor(count, GRIDS.gallery);
  for (const { breakpoint, columns, lone } of layout) {
    if (lone) classes.push(CENTRED[breakpoint][columns]);
    else if (centred) classes.push(IN_ROW[breakpoint]);
    centred = lone;
  }
  return classes.length > 0 ? classes.join(" ") : undefined;
}
