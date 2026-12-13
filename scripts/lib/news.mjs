// Pure helpers that turn Facebook posts into news cards: no network or file
// access, so all of it is unit-tested. The download is in
// scripts/fetch-facebook-news.mjs.

/**
 * Card text: five lines of about 36 characters, the width of a card on
 * desktop, tablet and phone (~320 px). The full post is one click away.
 */
export const MAX_TEXT = 180;
const LINE_CHARS = 36;

/** Longest first line that still reads as a headline. */
const MAX_TITLE = 100;

/** A one-line post shorter than this is usually a reel caption: no card. */
const MIN_ONE_LINE = 80;

/**
 * End of a sentence: . ! ? or …, with any closing quotes, brackets or emoji
 * (also emoji after a space, as in «…в «Колибри»! ❤️»), then a space and a
 * word that doesn't start in lowercase, or the end of the text. So
 * «2026 г. в 15:00» and the initials in «А. С. Пушкин» don't end one.
 */
const SENTENCE_END =
  /(?:[!?…]|(?<!(?:^|[\s(«"„])\p{Lu})\.)[.!?…]*[»"”')\]\p{Extended_Pictographic}\u{FE0F}\u{200D}]*(?:[^\S\n]*[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+)*(?=\s+[^\s\p{Ll}]|\s*$)/gu;

/** A break inside a sentence where a long title can stop: , ; : or a dash. */
const CLAUSE_BREAK = /[,;:](?=\s)|\s[—–-](?=\s)/gu;

/** A long title stops at a clause break only from this many characters on. */
const MIN_CLAUSE_TITLE = 40;

const CALGARY_DATE = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Edmonton",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Converts Facebook's UTC timestamp ("2026-11-23T01:01:23+0000") to the
 * school's local calendar day in Calgary ("2026-11-22"), so an evening post
 * isn't dated tomorrow.
 * @returns {string | undefined} "YYYY-MM-DD", or undefined if unreadable
 */
export function localDate(fbTime) {
  // "+0000" → "+00:00" so every JavaScript engine parses it as ISO 8601.
  const date = new Date(fbTime.replace(/([+-]\d{2})(\d{2})$/, "$1:$2"));
  return Number.isNaN(date.getTime()) ? undefined : CALGARY_DATE.format(date);
}

/**
 * Removes blank lines between paragraphs: they waste space in a short card.
 */
export function collapseBlankLines(text) {
  return text.trim().replace(/\n\s*\n+/g, "\n");
}

/**
 * Tones down the punctuation of social posts: "!!!" → "!", "??" → "?", and
 * no space before . , ! ? : ; ("немного !" → "немного!"). "?!" and "…" stay;
 * so do smileys like " :)". Letters and case are never changed.
 */
export function tidyPunctuation(text) {
  return text
    .replace(/!{2,}/g, "!")
    .replace(/\?{2,}/g, "?")
    .replace(/[^\S\n]+([.,!?])/g, "$1")
    .replace(/[^\S\n]+([:;])(?!-?[()DPp])/g, "$1");
}

/** Index just after the first sentence of `text`, or its length. */
function firstSentenceEnd(text) {
  const [match] = text.matchAll(SENTENCE_END);
  return match ? match.index + match[0].length : text.length;
}

/**
 * The start of a sentence too long for a title: up to the last clause break
 * within `max` characters, otherwise up to the last whole word. Always a
 * prefix of `sentence`, without the "…".
 */
function titleHead(sentence, max) {
  let breakAt = 0;
  for (const match of sentence.slice(0, max).matchAll(CLAUSE_BREAK)) {
    if (match.index >= MIN_CLAUSE_TITLE) breakAt = match.index;
  }
  return breakAt
    ? sentence.slice(0, breakAt).trimEnd()
    : shorten(sentence, max + 1).slice(0, -1);
}

/**
 * Splits a post into a card title and text, so every card has a title:
 * - a first line of up to 100 characters is the title, as in
 *   "«Стихи с чаем» — поэтическая встреча"; the rest is the text;
 * - otherwise the first sentence is the title;
 * - a first sentence longer than 100 characters is cut at a comma or dash
 *   (or a word) and goes on in the text after "…", so none of it is lost.
 * A single short line becomes a title with empty text.
 * @returns {{ title: string, text: string }}
 */
export function splitTitle(message) {
  const [first, ...lines] = message.split("\n");
  const firstLine = first.trim();
  const rest = lines.join("\n").trim();
  if (firstLine.length <= MAX_TITLE) return { title: firstLine, text: rest };

  const end = firstSentenceEnd(firstLine);
  const sentence = firstLine.slice(0, end);
  if (sentence.length <= MAX_TITLE) {
    const afterTitle = firstLine.slice(end).trim();
    return {
      title: sentence,
      text: [afterTitle, rest].filter(Boolean).join("\n"),
    };
  }

  const head = titleHead(sentence, MAX_TITLE - 1);
  const tail = firstLine.slice(head.length).replace(/^[\s,;:—–-]+/u, "");
  return {
    title: head + "…",
    text: ["…" + tail, rest].filter(Boolean).join("\n"),
  };
}

const CHARACTERS = new Intl.Segmenter("ru", { granularity: "grapheme" });

/** The longest start of `text`, at most `limit` code units, of whole characters. */
function wholeCharsPrefix(text, limit) {
  let end = 0;
  for (const { index, segment } of CHARACTERS.segment(text)) {
    if (index + segment.length > limit) break;
    end = index + segment.length;
  }
  return text.slice(0, end);
}

/**
 * Shortens text longer than `max` at the last word boundary and adds "…";
 * the result is at most `max` characters and never ends mid-word, on a
 * comma or dash, or on a one-letter word such as «и» or «в».
 */
export function shorten(text, max) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.search(/\s\S*$/);
  // A single word longer than `max` (a long link) can only be cut inside:
  // between whole characters, so an emoji never turns into "�".
  const head =
    lastSpace > 0 ? cut.slice(0, lastSpace) : wholeCharsPrefix(text, max - 1);
  return head.replace(/[\s,;:—–-]*(?:\s\p{L})?[\s,;:—–-]*$/u, "") + "…";
}

/**
 * Where `max` characters of card space run out in `text`: a line break uses
 * up the rest of its line, so short lines leave room for fewer characters.
 */
function spaceLimit(text, max) {
  let start = 0;
  let space = max;
  for (const line of text.split("\n")) {
    const cost = Math.ceil(line.length / LINE_CHARS) * LINE_CHARS;
    if (cost > space) return start + Math.min(space, line.length);
    space -= cost;
    start += line.length + 1;
  }
  return text.length;
}

/**
 * The start of a post for its card, about `max` characters: whole sentences
 * when one ends in the last 60 characters, otherwise cut at a word with "…".
 * Keeps the text within the card's five lines, so the CSS clamp, which can
 * cut mid-word, is only a safety net.
 */
export function excerpt(text, max = MAX_TEXT) {
  const limit = spaceLimit(text, max);
  if (text.length <= limit) return text;
  let end = 0;
  for (const match of text.matchAll(SENTENCE_END)) {
    const after = match.index + match[0].length;
    if (after > limit) break;
    if (after >= limit - 60) end = after;
  }
  return end ? text.slice(0, end) : shorten(text, limit);
}

/**
 * The text of an announcement's card (content/announcements.json), cut like
 * a Facebook post's: without blank lines, within the card's five lines.
 * vite.config.ts applies it when the site imports the file.
 */
export function cardText(text) {
  return excerpt(collapseBlankLines(text));
}

/**
 * Returns the value only if it's a valid https:// URL, otherwise undefined.
 * Links on the page come from a third party (Facebook), so a malformed or
 * "javascript:" value must never reach an href.
 */
export function safeHttpsUrl(value) {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Builds a safe file name for a post's photo from the post id
 * ("1887413264861702_2310195109776155"): only digits and underscores survive,
 * so the name can never point outside the photo folder.
 */
export function imageFileName(id) {
  return String(id).replace(/[^0-9_]/g, "") || "post";
}

/**
 * Turns one Graph API post into a news item for client/content/news.ts.
 * Returns null for posts that can't become a card: no valid date, no text
 * (a photo-only post) or a single line under 80 characters (a reel caption).
 * @param {{ message?: unknown, created_time?: unknown, permalink_url?: unknown }} post
 * @param {string} [image] public path of the downloaded photo
 */
export function toNewsItem(post, image) {
  if (typeof post.message !== "string") return null;
  if (typeof post.created_time !== "string") return null;
  const date = localDate(post.created_time);
  if (!date) return null;

  const message = tidyPunctuation(collapseBlankLines(post.message));
  if (!message.includes("\n") && message.length < MIN_ONE_LINE) return null;

  const { title, text } = splitTitle(message);
  const link = safeHttpsUrl(post.permalink_url);
  return {
    date,
    title: { ru: title },
    text: { ru: excerpt(text) },
    ...(image && { image }),
    ...(link && { link }),
  };
}
