import { describe, expect, it } from "vitest";
import { asVerses, chapterVerses, findBook, parseReference, selectVerses, verseText, type ParsedRef } from "./bible";

const parsed = (s: string): ParsedRef => {
  const r = parseReference(s);
  if (!r.ok) throw new Error(`Expected ${s} to parse: ${r.error}`);
  return r.value;
};
const error = (s: string): string => {
  const r = parseReference(s);
  if (r.ok) throw new Error(`Expected ${s} to fail, got ${r.value.ref}`);
  return r.error;
};

describe("parseReference", () => {
  it("reads verse ranges with an en dash or a hyphen", () => {
    expect(parsed("Philippians 4:6–7")).toEqual({ bookId: "PHP", book: "Philippians", chapter: 4, start: 6, end: 7, ref: "Philippians 4:6–7" });
    expect(parsed("John 15:4-5").ref).toBe("John 15:4–5");
    expect(parsed("john 15 : 4 - 5").ref).toBe("John 15:4–5");
    expect(parsed("Romans 12:2—3").ref).toBe("Romans 12:2–3");
  });

  it("reads whole chapters and single verses", () => {
    expect(parsed("Psalm 23")).toMatchObject({ bookId: "PSA", chapter: 23, start: undefined, ref: "Psalm 23" });
    expect(parsed("Psalms 23").ref).toBe("Psalm 23");
    expect(parsed("Joshua 1:9")).toMatchObject({ start: 9, end: 9, ref: "Joshua 1:9" });
    expect(parsed("Romans 12:2-2").ref).toBe("Romans 12:2");
  });

  it("understands common abbreviations", () => {
    expect(parsed("Phil 4:6-7").ref).toBe("Philippians 4:6–7");
    expect(parsed("Phil. 4:6").ref).toBe("Philippians 4:6");
    expect(parsed("Ps 23").ref).toBe("Psalm 23");
    expect(parsed("Jn 3:16").ref).toBe("John 3:16");
    expect(parsed("Matt 5:3-10").ref).toBe("Matthew 5:3–10");
    expect(parsed("Lam 3:22–23").ref).toBe("Lamentations 3:22–23");
    expect(parsed("Rev 21:4").ref).toBe("Revelation 21:4");
    expect(parsed("Song of Songs 2:4").ref).toBe("Song of Solomon 2:4");
    expect(parsed("Ecclesi 3:1").ref).toBe("Ecclesiastes 3:1"); // unambiguous start of a name
  });

  it("reads numbered books", () => {
    expect(parsed("1 John 4:7-8")).toMatchObject({ bookId: "1JN", ref: "1 John 4:7–8" });
    expect(parsed("1John 4:7").ref).toBe("1 John 4:7");
    expect(parsed("1 Jn 4:19").ref).toBe("1 John 4:19");
    expect(parsed("I John 1:9").ref).toBe("1 John 1:9");
    expect(parsed("II Timothy 1:7").ref).toBe("2 Timothy 1:7");
    expect(parsed("2 Cor 5:17").ref).toBe("2 Corinthians 5:17");
    expect(parsed("1 Sam 16:7").ref).toBe("1 Samuel 16:7");
    expect(parsed("Isaiah 40:31").ref).toBe("Isaiah 40:31"); // "I" prefix doesn't eat Isaiah
  });

  it("treats a number after a one-chapter book as verses", () => {
    expect(parsed("Jude 24-25")).toMatchObject({ bookId: "JUD", chapter: 1, start: 24, end: 25, ref: "Jude 24–25" });
    expect(parsed("Jude 1:3").ref).toBe("Jude 3");
    expect(parsed("Philemon").ref).toBe("Philemon");
    expect(parsed("3 John 4").ref).toBe("3 John 4");
  });

  it("rejects anything else with a clear message", () => {
    expect(error("")).toMatch(/blank for a catch-up day/);
    expect(error("Hezekiah 3:1")).toMatch(/don’t know the book “Hezekiah”/);
    expect(error("Jo 3:16")).toMatch(/don’t know the book/); // ambiguous: Job, Joel, John, Jonah, Joshua
    expect(error("Psalm")).toMatch(/Add a chapter/);
    expect(error("Philippians 5:1")).toBe("Philippians has 4 chapters.");
    expect(error("Jude 2:1")).toBe("Jude has only one chapter.");
    expect(error("John 15:5-4")).toMatch(/first should come before the last/);
    expect(error("John 15:0")).toMatch(/verse numbers/);
    expect(error("Psalm 119:1-40")).toMatch(/more than 30 verses/);
    expect(error("John 15:1-16:2")).toMatch(/one chapter/);
    expect(error("John 15-16")).toMatch(/one chapter/);
    expect(error("John 3:16,18")).toMatch(/one range/);
    expect(error("16:3")).toMatch(/Write it like|don’t know/);
    expect(error("x".repeat(61))).toMatch(/too long/);
  });

  it("allows exactly 30 verses", () => {
    expect(parsed("Psalm 119:1-30").ref).toBe("Psalm 119:1–30");
  });
});

describe("findBook", () => {
  it("matches names, codes and abbreviations", () => {
    expect(findBook("philippians")?.id).toBe("PHP");
    expect(findBook("PHM")?.id).toBe("PHM");
    expect(findBook("first corinthians")?.id).toBe("1CO");
    expect(findBook("Judges")?.id).toBe("JDG");
    expect(findBook("Jude")?.id).toBe("JUD");
    expect(findBook("ju")).toBeUndefined();
  });
});

// Shapes copied from https://bible.helloao.org/api/BSB/… responses.
const chapter = {
  chapter: {
    number: 23,
    content: [
      { type: "heading", content: ["The LORD Is My Shepherd"] },
      { type: "line_break" },
      {
        type: "verse",
        number: 1,
        content: [{ text: "A Psalm of David.", descriptive: true }, { text: "The LORD is my shepherd;", poem: 1 }, { noteId: 50 }, { text: "I shall not want.", poem: 2 }],
      },
      { type: "verse", number: 2, content: [{ text: "Remain in Me, and I", wordsOfJesus: true }, "will remain in you.", { lineBreak: true }] },
      { type: "verse", number: 3, content: ["my true yokefellow,", { noteId: 8 }, "to help these women"] },
      { type: "verse", number: 4, content: ["the word", { noteId: 9 }, ", and <i>more</i>"] },
    ],
  },
};

describe("normalising API text", () => {
  it("joins pieces into plain text and drops footnotes and markup", () => {
    expect(chapterVerses(chapter)).toEqual([
      { n: 1, text: "A Psalm of David. The LORD is my shepherd; I shall not want." },
      { n: 2, text: "Remain in Me, and I will remain in you." },
      { n: 3, text: "my true yokefellow, to help these women" },
      { n: 4, text: "the word, and more" },
    ]);
  });

  it("tidies spacing around quotes", () => {
    expect(verseText(["“", "I am the vine", "”"])).toBe("“I am the vine”");
  });

  it("selects the verses asked for", () => {
    const all = chapterVerses(chapter);
    const r = selectVerses(all, parsed("Psalm 23:2-3"));
    expect(r).toEqual({ ok: true, verses: all.slice(1, 3) });
    expect(selectVerses(all, parsed("Psalm 23"))).toEqual({ ok: true, verses: all });
    expect(selectVerses(all, parsed("Psalm 23:4-6"))).toEqual({ ok: false, error: "Psalm 23 has only 4 verses." });
    expect(selectVerses([], parsed("Psalm 23"))).toMatchObject({ ok: false });
  });

  it("refuses a whole chapter longer than 30 verses", () => {
    const long = Array.from({ length: 31 }, (_, i) => ({ n: i + 1, text: "x" }));
    expect(selectVerses(long, parsed("Psalm 119"))).toEqual({
      ok: false,
      error: "Psalm 119 has 31 verses. Pick up to 30, like “Psalm 119:1–8”.",
    });
  });

  it("reads stored verses defensively", () => {
    expect(asVerses([{ n: 1, text: "a" }, { n: "2", text: "b" }, null])).toEqual([{ n: 1, text: "a" }]);
    expect(asVerses({})).toEqual([]);
  });
});
