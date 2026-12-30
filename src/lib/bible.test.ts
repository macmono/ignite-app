import { describe, expect, it } from "vitest";
import { apiBiblePassageId, asVerses, findBook, parseNumberedText, parseReference, type ParsedRef } from "./bible";

describe("API.Bible helpers", () => {
  const ref = (s: string) => {
    const r = parseReference(s);
    if (!r.ok) throw new Error(r.error);
    return r.value;
  };

  it("builds passage ids", () => {
    expect(apiBiblePassageId(ref("Philippians 4:6–7"))).toBe("PHP.4.6-PHP.4.7");
    expect(apiBiblePassageId(ref("Psalm 23"))).toBe("PSA.23");
    expect(apiBiblePassageId(ref("John 3:16"))).toBe("JHN.3.16");
    expect(apiBiblePassageId(ref("1 John 4:7-8"))).toBe("1JN.4.7-1JN.4.8");
  });

  it("splits numbered text into verses", () => {
    const text = "  [6] Do not be anxious about anything,\n  but in every situation…  [7] And the peace of God… ";
    expect(parseNumberedText(text)).toEqual([
      { n: 6, text: "Do not be anxious about anything, but in every situation…" },
      { n: 7, text: "And the peace of God…" },
    ]);
  });

  it("drops a heading before the first verse and empty verses", () => {
    expect(parseNumberedText("A Psalm of David [1] The LORD is my shepherd [2] ")).toEqual([{ n: 1, text: "The LORD is my shepherd" }]);
    expect(parseNumberedText("no numbers here")).toEqual([]);
  });
});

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

describe("stored verses", () => {
  it("reads stored verses defensively", () => {
    expect(asVerses([{ n: 1, text: "a" }, { n: "2", text: "b" }, null])).toEqual([{ n: 1, text: "a" }]);
    expect(asVerses({})).toEqual([]);
  });
});
