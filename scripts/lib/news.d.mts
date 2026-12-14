// Types for the part of news.mjs that TypeScript code imports: vite.config.ts
// and its test. The build scripts use the rest.

/** The text without blank lines or spaces at its ends; see news.mjs. */
export function collapseBlankLines(text: string): string;

/** The text of an announcement's card; see news.mjs. */
export function cardText(text: string): string;
