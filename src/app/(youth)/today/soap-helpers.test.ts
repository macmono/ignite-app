import { describe, expect, it } from "vitest";
import {
  applyStarter,
  canShowWhole,
  chapterContext,
  currentStarter,
  markChosen,
  nudgesFor,
  postBodySchema,
  STEPS,
  togglePick,
  versesToQuote,
} from "./soap-helpers";

describe("SOAP helpers", () => {
  it("has four steps, S O A P, with three questions each", () => {
    expect(STEPS.map((s) => s.letter).join("")).toBe("SOAP");
    for (const s of STEPS) expect(s.questions).toHaveLength(3);
  });

  it("keeps each step's questions on that step", () => {
    const [s, o, a, p] = STEPS;
    expect(s.questions.join(" ")).toMatch(/remember/);
    expect(o.questions.join(" ")).toMatch(/repeat/);
    expect(o.questions.join(" ")).not.toMatch(/God/);
    expect(a.questions.join(" ")).toMatch(/about God/);
    expect(p.questions.join(" ")).toMatch(/thank God/);
    const all = STEPS.flatMap((x) => x.questions);
    expect(new Set(all).size).toBe(all.length);
  });

  it("puts the leaders' question first", () => {
    const o = STEPS[1];
    expect(nudgesFor(o, null)).toEqual(o.questions.map((text) => ({ text, fromLeaders: false })));
    expect(nudgesFor(o, "   ")).toHaveLength(3);
    const withLeader = nudgesFor(o, "  Why does Jesus ask three times?  ");
    expect(withLeader).toHaveLength(4);
    expect(withLeader[0]).toEqual({ text: "Why does Jesus ask three times?", fromLeaders: true });
    expect(withLeader.slice(1).every((n) => !n.fromLeaders)).toBe(true);
  });

  it("offers the whole passage only when some verses were picked", () => {
    const vs = [{ n: 6, text: "a" }, { n: 7, text: "b" }, { n: 8, text: "c" }];
    expect(canShowWhole(vs, [])).toBe(false);
    expect(canShowWhole(vs, [7])).toBe(true);
    expect(canShowWhole(vs, [6, 7, 8])).toBe(false);
    expect(canShowWhole(vs, [99])).toBe(false);
    expect(markChosen(vs, [7]).map((v) => v.chosen)).toEqual([false, true, false]);
    expect(markChosen(vs, [7])[1]).toEqual({ n: 7, text: "b", chosen: true });
  });

  it("toggles picked verses", () => {
    expect(togglePick([], 7)).toEqual([7]);
    expect(togglePick([7], 6)).toEqual([6, 7]);
    expect(togglePick([6, 7], 7)).toEqual([6]);
  });

  it("quotes the picked verses, or all of them", () => {
    const vs = [{ n: 6, text: "a" }, { n: 7, text: "b" }];
    expect(versesToQuote(vs, [7])).toEqual([{ n: 7, text: "b" }]);
    expect(versesToQuote(vs, [])).toEqual(vs);
  });

  it("puts a starter at the front", () => {
    expect(applyStarter("", "God is…")).toBe("God is… ");
    expect(applyStarter("God is… faithful", "I’m thankful for…")).toBe("I’m thankful for… faithful");
    expect(applyStarter("my own words", "God is…")).toBe("God is… my own words");
    expect(currentStarter("This week I will… pray")).toBe("This week I will…");
    expect(currentStarter("hello")).toBeUndefined();
  });

  it("checks a post", () => {
    expect(postBodySchema.parse("  Verse 6 helped.  ")).toBe("Verse 6 helped.");
    expect(postBodySchema.safeParse("   ").success).toBe(false);
    expect(postBodySchema.safeParse("God is… ").success).toBe(false);
    expect(postBodySchema.safeParse("x".repeat(501)).success).toBe(false);
    expect(postBodySchema.safeParse(null).success).toBe(false);
  });
});

describe("chapterContext", () => {
  it("links to the whole chapter on Bible Gateway (NIV)", () => {
    expect(chapterContext("John 15:4–5")).toEqual({
      href: "https://www.biblegateway.com/passage/?search=John%2015&version=NIV",
      label: "John 15",
    });
  });
  it("gives no link when the passage is already a whole chapter, or unreadable", () => {
    expect(chapterContext("Psalm 23")).toBeNull();
    expect(chapterContext("not a passage")).toBeNull();
  });
});
