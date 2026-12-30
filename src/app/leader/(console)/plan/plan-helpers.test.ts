import { describe, expect, it } from "vitest";
import { dayLabel, dayMonth, parseWeekChoice, planWeekStart, versePreview, youthNightSchema } from "./plan-helpers";

describe("plan helpers", () => {
  it("picks this week or next week, starting Monday", () => {
    expect(planWeekStart("2026-12-30", "this")).toBe("2026-12-28");
    expect(planWeekStart("2026-12-30", "next")).toBe("2027-01-04");
    expect(planWeekStart("2027-01-03", "this")).toBe("2026-12-28"); // Sunday
  });

  it("only knows this and next week", () => {
    expect(parseWeekChoice("next")).toBe("next");
    expect(parseWeekChoice("2027-06-01")).toBe("this");
    expect(parseWeekChoice(undefined)).toBe("this");
  });

  it("labels days", () => {
    expect(dayLabel("2026-12-28")).toBe("Mon 28 Dec");
    expect(dayLabel("2027-01-03")).toBe("Sun 3 Jan");
    expect(dayMonth("2026-12-28")).toBe("28 December");
  });

  it("previews a verse briefly", () => {
    expect(versePreview(undefined)).toBeNull();
    expect(versePreview({ n: 9, text: "Be strong." })).toBe("9 Be strong.");
    const long = versePreview({ n: 6, text: "Be anxious for nothing, but in everything, by prayer and petition, with thanksgiving, present your requests to God." }, 40);
    expect(long).toBe("6 Be anxious for nothing, but in…");
  });

  it("checks the youth-night fields", () => {
    expect(youthNightSchema.parse({ challenge: "  Pray  ", talk: "" })).toEqual({ challenge: "Pray", talk: null });
    const r = youthNightSchema.safeParse({ challenge: "x".repeat(141), talk: "y".repeat(241) });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path[0])).toEqual(["challenge", "talk"]);
  });
});
