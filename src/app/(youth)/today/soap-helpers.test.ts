import { describe, expect, it } from "vitest";
import { applyStarter, currentStarter, postBodySchema, STEPS, togglePick, versesToQuote } from "./soap-helpers";

describe("SOAP helpers", () => {
  it("has four steps, S O A P, with three questions each", () => {
    expect(STEPS.map((s) => s.letter).join("")).toBe("SOAP");
    for (const s of STEPS) expect(s.questions).toHaveLength(3);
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
