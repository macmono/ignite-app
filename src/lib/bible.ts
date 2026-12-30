// Bible references and Berean Standard Bible (public domain) text from bible.helloao.org.
// Pure parsing and normalising (tested in bible.test.ts), plus one fetch helper used only
// by the leader's Plan action on the server.

export type Verse = { n: number; text: string };

export type ParsedRef = {
  bookId: string; // API book code, e.g. "PHP"
  book: string; // display name, e.g. "Philippians"
  chapter: number;
  start?: number; // first verse; undefined = the whole chapter
  end?: number; // last verse (equal to start for a single verse)
  ref: string; // canonical form, e.g. "Philippians 4:6–7"
};

export type ParseResult = { ok: true; value: ParsedRef } | { ok: false; error: string };

export const MAX_VERSES = 30;
export const TRANSLATION = "BSB";

type Book = { id: string; name: string; chapters: number; aliases: string[] };

// Names and chapter counts match https://bible.helloao.org/api/BSB/books.json.
// Aliases are written without spaces or dots, in lower case.
const BOOKS: Book[] = [
  { id: "GEN", name: "Genesis", chapters: 50, aliases: ["gen", "ge", "gn"] },
  { id: "EXO", name: "Exodus", chapters: 40, aliases: ["exo", "ex", "exod"] },
  { id: "LEV", name: "Leviticus", chapters: 27, aliases: ["lev", "lv"] },
  { id: "NUM", name: "Numbers", chapters: 36, aliases: ["num", "nm", "nb"] },
  { id: "DEU", name: "Deuteronomy", chapters: 34, aliases: ["deu", "deut", "dt"] },
  { id: "JOS", name: "Joshua", chapters: 24, aliases: ["jos", "josh"] },
  { id: "JDG", name: "Judges", chapters: 21, aliases: ["jdg", "judg", "jg"] },
  { id: "RUT", name: "Ruth", chapters: 4, aliases: ["rut", "ru", "rth"] },
  { id: "1SA", name: "1 Samuel", chapters: 31, aliases: ["1sa", "1sam", "1sm"] },
  { id: "2SA", name: "2 Samuel", chapters: 24, aliases: ["2sa", "2sam", "2sm"] },
  { id: "1KI", name: "1 Kings", chapters: 22, aliases: ["1ki", "1kgs", "1kg", "1kin"] },
  { id: "2KI", name: "2 Kings", chapters: 25, aliases: ["2ki", "2kgs", "2kg", "2kin"] },
  { id: "1CH", name: "1 Chronicles", chapters: 29, aliases: ["1ch", "1chr", "1chron"] },
  { id: "2CH", name: "2 Chronicles", chapters: 36, aliases: ["2ch", "2chr", "2chron"] },
  { id: "EZR", name: "Ezra", chapters: 10, aliases: ["ezr"] },
  { id: "NEH", name: "Nehemiah", chapters: 13, aliases: ["neh", "ne"] },
  { id: "EST", name: "Esther", chapters: 10, aliases: ["est", "esth"] },
  { id: "JOB", name: "Job", chapters: 42, aliases: ["job", "jb"] },
  { id: "PSA", name: "Psalm", chapters: 150, aliases: ["psa", "ps", "psalms", "pss", "psm", "pslm"] },
  { id: "PRO", name: "Proverbs", chapters: 31, aliases: ["pro", "prov", "pr", "prv"] },
  { id: "ECC", name: "Ecclesiastes", chapters: 12, aliases: ["ecc", "eccl", "eccles", "qoh"] },
  { id: "SNG", name: "Song of Solomon", chapters: 8, aliases: ["sng", "song", "sos", "songofsongs", "canticles"] },
  { id: "ISA", name: "Isaiah", chapters: 66, aliases: ["isa", "is"] },
  { id: "JER", name: "Jeremiah", chapters: 52, aliases: ["jer", "je", "jr"] },
  { id: "LAM", name: "Lamentations", chapters: 5, aliases: ["lam", "la"] },
  { id: "EZK", name: "Ezekiel", chapters: 48, aliases: ["ezk", "ezek", "eze"] },
  { id: "DAN", name: "Daniel", chapters: 12, aliases: ["dan", "dn", "da"] },
  { id: "HOS", name: "Hosea", chapters: 14, aliases: ["hos", "ho"] },
  { id: "JOL", name: "Joel", chapters: 3, aliases: ["jol", "jl"] },
  { id: "AMO", name: "Amos", chapters: 9, aliases: ["amo", "am"] },
  { id: "OBA", name: "Obadiah", chapters: 1, aliases: ["oba", "obad", "ob"] },
  { id: "JON", name: "Jonah", chapters: 4, aliases: ["jon", "jnh"] },
  { id: "MIC", name: "Micah", chapters: 7, aliases: ["mic", "mi"] },
  { id: "NAM", name: "Nahum", chapters: 3, aliases: ["nam", "nah", "na"] },
  { id: "HAB", name: "Habakkuk", chapters: 3, aliases: ["hab", "hb"] },
  { id: "ZEP", name: "Zephaniah", chapters: 3, aliases: ["zep", "zeph", "zp"] },
  { id: "HAG", name: "Haggai", chapters: 2, aliases: ["hag", "hg"] },
  { id: "ZEC", name: "Zechariah", chapters: 14, aliases: ["zec", "zech", "zc"] },
  { id: "MAL", name: "Malachi", chapters: 4, aliases: ["mal", "ml"] },
  { id: "MAT", name: "Matthew", chapters: 28, aliases: ["mat", "matt", "mt"] },
  { id: "MRK", name: "Mark", chapters: 16, aliases: ["mrk", "mk", "mar", "mr"] },
  { id: "LUK", name: "Luke", chapters: 24, aliases: ["luk", "lk"] },
  { id: "JHN", name: "John", chapters: 21, aliases: ["jhn", "jn", "joh"] },
  { id: "ACT", name: "Acts", chapters: 28, aliases: ["act", "ac"] },
  { id: "ROM", name: "Romans", chapters: 16, aliases: ["rom", "rm", "ro"] },
  { id: "1CO", name: "1 Corinthians", chapters: 16, aliases: ["1co", "1cor"] },
  { id: "2CO", name: "2 Corinthians", chapters: 13, aliases: ["2co", "2cor"] },
  { id: "GAL", name: "Galatians", chapters: 6, aliases: ["gal", "ga"] },
  { id: "EPH", name: "Ephesians", chapters: 6, aliases: ["eph", "ephes"] },
  { id: "PHP", name: "Philippians", chapters: 4, aliases: ["php", "phil", "pp", "phili"] },
  { id: "COL", name: "Colossians", chapters: 4, aliases: ["col"] },
  { id: "1TH", name: "1 Thessalonians", chapters: 5, aliases: ["1th", "1thess", "1thes"] },
  { id: "2TH", name: "2 Thessalonians", chapters: 3, aliases: ["2th", "2thess", "2thes"] },
  { id: "1TI", name: "1 Timothy", chapters: 6, aliases: ["1ti", "1tim", "1tm"] },
  { id: "2TI", name: "2 Timothy", chapters: 4, aliases: ["2ti", "2tim", "2tm"] },
  { id: "TIT", name: "Titus", chapters: 3, aliases: ["tit", "ti"] },
  { id: "PHM", name: "Philemon", chapters: 1, aliases: ["phm", "phlm", "philem"] },
  { id: "HEB", name: "Hebrews", chapters: 13, aliases: ["heb"] },
  { id: "JAS", name: "James", chapters: 5, aliases: ["jas", "jm"] },
  { id: "1PE", name: "1 Peter", chapters: 5, aliases: ["1pe", "1pet", "1pt"] },
  { id: "2PE", name: "2 Peter", chapters: 3, aliases: ["2pe", "2pet", "2pt"] },
  { id: "1JN", name: "1 John", chapters: 5, aliases: ["1jn", "1jo", "1jhn", "1joh"] },
  { id: "2JN", name: "2 John", chapters: 1, aliases: ["2jn", "2jo", "2jhn", "2joh"] },
  { id: "3JN", name: "3 John", chapters: 1, aliases: ["3jn", "3jo", "3jhn", "3joh"] },
  { id: "JUD", name: "Jude", chapters: 1, aliases: ["jude"] },
  { id: "REV", name: "Revelation", chapters: 22, aliases: ["rev", "re", "revelations", "apocalypse"] },
];

const keyOf = (s: string) => s.toLowerCase().replace(/[\s.]/g, "");

const BY_KEY = new Map<string, Book>();
for (const b of BOOKS) {
  BY_KEY.set(keyOf(b.name), b);
  for (const a of b.aliases) BY_KEY.set(a, b);
}
BY_KEY.set("psalm", BOOKS.find((b) => b.id === "PSA")!);

/** Finds a book from a full name, an abbreviation or an unambiguous start of a name. */
export function findBook(input: string): Book | undefined {
  const words = input
    .trim()
    .replace(/^(first|1st|i)\s+/i, "1 ")
    .replace(/^(second|2nd|ii)\s+/i, "2 ")
    .replace(/^(third|3rd|iii)\s+/i, "3 ");
  const key = keyOf(words);
  if (!key) return undefined;
  const exact = BY_KEY.get(key);
  if (exact) return exact;
  if (key.length < 3) return undefined;
  const starts = BOOKS.filter((b) => keyOf(b.name).startsWith(key));
  return starts.length === 1 ? starts[0] : undefined;
}

const DASH = "[-–—]";
const EXAMPLE = "Write it like “John 15:4–5” or “Psalm 23”.";

/** Canonical reference: "Philippians 4:6–7", "Psalm 23", "Jude 3". */
export function formatRef(book: Book, chapter: number, start?: number, end?: number): string {
  const single = book.chapters === 1;
  if (start === undefined) return single ? book.name : `${book.name} ${chapter}`;
  const verses = end !== undefined && end !== start ? `${start}–${end}` : `${start}`;
  return single ? `${book.name} ${verses}` : `${book.name} ${chapter}:${verses}`;
}

/**
 * Parses a short passage reference: one chapter at most, up to 30 verses.
 * Accepts full names and common abbreviations ("Phil 4:6-7", "1 Jn 4:7", "Ps 23"),
 * hyphen or en dash ranges, whole chapters and single verses.
 */
export function parseReference(raw: string): ParseResult {
  const input = raw.trim().replace(/\s+/g, " ");
  if (!input) return { ok: false, error: "Enter a passage, or leave it blank for a catch-up day." };
  if (input.length > 60) return { ok: false, error: "That’s too long for a reference. " + EXAMPLE };

  const m = /^(.*?[a-z.])\s*(\d.*)?$/i.exec(input);
  if (!m) return { ok: false, error: EXAMPLE };
  const book = findBook(m[1]);
  if (!book) return { ok: false, error: `We don’t know the book “${m[1].trim()}”. Check the spelling, like “Philippians 4:6–7”.` };

  const rest = (m[2] ?? "").replace(/\s+/g, "");
  if (!rest) {
    if (book.chapters === 1) return ok(book, 1);
    return { ok: false, error: `Add a chapter, like “${book.name} 1”.` };
  }
  const crossChapter = new RegExp(`^\\d+(:\\d+)?${DASH}\\d+:\\d+$`).test(rest);
  const chapterRange = book.chapters > 1 && new RegExp(`^\\d+${DASH}\\d+$`).test(rest);
  if (crossChapter || chapterRange) {
    return { ok: false, error: "Keep it to one chapter. " + EXAMPLE };
  }

  let chapter: number;
  let start: number | undefined;
  let end: number | undefined;
  const full = new RegExp(`^(\\d{1,3})(?::(\\d{1,3})(?:${DASH}(\\d{1,3}))?)?$`).exec(rest);
  const singleChapter = new RegExp(`^(\\d{1,3})(?:${DASH}(\\d{1,3}))?$`).exec(rest);
  if (book.chapters === 1 && singleChapter) {
    // "Jude 3" and "Jude 3-5" mean verses, as usual for one-chapter books.
    chapter = 1;
    start = Number(singleChapter[1]);
    end = singleChapter[2] ? Number(singleChapter[2]) : start;
  } else if (full) {
    chapter = Number(full[1]);
    if (full[2]) {
      start = Number(full[2]);
      end = full[3] ? Number(full[3]) : start;
    }
  } else {
    return { ok: false, error: "Use one verse or one range of verses. " + EXAMPLE };
  }

  if (chapter < 1 || chapter > book.chapters) {
    return {
      ok: false,
      error: book.chapters === 1 ? `${book.name} has only one chapter.` : `${book.name} has ${book.chapters} chapters.`,
    };
  }
  if (start !== undefined && end !== undefined) {
    if (start < 1 || end < start) return { ok: false, error: "Check the verse numbers: the first should come before the last." };
    if (end - start + 1 > MAX_VERSES) return { ok: false, error: `That’s more than ${MAX_VERSES} verses. Pick a shorter passage.` };
  }
  return ok(book, chapter, start, end);
}

function ok(book: Book, chapter: number, start?: number, end?: number): ParseResult {
  return { ok: true, value: { bookId: book.id, book: book.name, chapter, start, end, ref: formatRef(book, chapter, start, end) } };
}

/* ---------- Text from the API ---------- */

type ContentPiece = string | { text?: string; noteId?: number; lineBreak?: boolean; [k: string]: unknown };
type ChapterItem = { type: string; number?: number; content?: ContentPiece[] };
export type ChapterJson = { chapter?: { number?: number; content?: ChapterItem[] } };

/** Plain text for one verse: words only, no footnote markers or formatting. */
export function verseText(content: ContentPiece[]): string {
  const parts: string[] = [];
  for (const piece of content) {
    if (typeof piece === "string") parts.push(piece);
    else if (piece && typeof piece.text === "string") parts.push(piece.text);
    // noteId (footnotes), lineBreak and anything else are dropped.
  }
  return parts
    .join(" ")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?’”)\]])/g, "$1")
    .replace(/([“‘(\[])\s+/g, "$1")
    .trim();
}

/** All verses in a chapter as [{n, text}], in order. */
export function chapterVerses(json: ChapterJson): Verse[] {
  const out: Verse[] = [];
  for (const item of json.chapter?.content ?? []) {
    if (item.type !== "verse" || typeof item.number !== "number" || !Array.isArray(item.content)) continue;
    const text = verseText(item.content);
    if (text) out.push({ n: item.number, text });
  }
  return out;
}

/** Picks the verses for a parsed reference, checking it fits the chapter and the 30-verse limit. */
export function selectVerses(all: Verse[], ref: ParsedRef): { ok: true; verses: Verse[] } | { ok: false; error: string } {
  if (all.length === 0) return { ok: false, error: `Couldn’t find the text for ${ref.ref}.` };
  const last = all[all.length - 1].n;
  const book = BOOKS.find((b) => b.id === ref.bookId);
  const label = book ? formatRef(book, ref.chapter) : `${ref.book} ${ref.chapter}`;
  if (ref.start === undefined) {
    if (all.length > MAX_VERSES) {
      const example = book ? formatRef(book, ref.chapter, 1, 8) : `${label}:1–8`;
      return { ok: false, error: `${label} has ${all.length} verses. Pick up to ${MAX_VERSES}, like “${example}”.` };
    }
    return { ok: true, verses: all };
  }
  if (ref.start > last || (ref.end ?? ref.start) > last) return { ok: false, error: `${label} has only ${last} verses.` };
  const verses = all.filter((v) => v.n >= ref.start! && v.n <= (ref.end ?? ref.start!));
  if (verses.length === 0) return { ok: false, error: `Couldn’t find the text for ${ref.ref}.` };
  return { ok: true, verses };
}

/** Fetches the BSB text for a parsed reference. Server-side only (the Plan action). */
export async function fetchPassage(ref: ParsedRef): Promise<{ ok: true; verses: Verse[] } | { ok: false; error: string }> {
  try {
    const res = await fetch(`https://bible.helloao.org/api/BSB/${ref.bookId}/${ref.chapter}.json`, {
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, error: `Couldn’t get the Bible text for ${ref.ref}. Try again in a minute.` };
    const json = (await res.json()) as ChapterJson;
    return selectVerses(chapterVerses(json), ref);
  } catch {
    return { ok: false, error: `Couldn’t reach the Bible text service for ${ref.ref}. Try again in a minute.` };
  }
}

/** Reads stored verses (jsonb) safely. */
export function asVerses(value: unknown): Verse[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) =>
    v && typeof v === "object" && typeof (v as Verse).n === "number" && typeof (v as Verse).text === "string"
      ? [{ n: (v as Verse).n, text: (v as Verse).text }]
      : [],
  );
}
