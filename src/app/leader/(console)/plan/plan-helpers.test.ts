import { describe, expect, it } from "vitest";
import {
  dayLabel,
  dayMonth,
  dayQuestionSchema,
  parseWeekChoice,
  planLogDetail,
  planWeekStart,
  versePreview,
  weekChipLabel,
  youthNightSchema,
} from "./plan-helpers";

describe("plan helpers", () => {
  it("picks this week or next week, starting Monday", () => {
    expect(planWeekStart("2026-12-30", 0)).toBe("2026-12-28");
    expect(planWeekStart("2026-12-30", 1)).toBe("2027-01-04");
    expect(planWeekStart("2026-12-30", 3)).toBe("2027-01-18");
    expect(planWeekStart("2027-01-03", 0)).toBe("2026-12-28"); // Sunday
  });

  it("knows this week and the next three", () => {
    expect(parseWeekChoice("next")).toBe(1);
    expect(parseWeekChoice("3")).toBe(3);
    expect(parseWeekChoice("4")).toBe(0);
    expect(parseWeekChoice("-1")).toBe(0);
    expect(parseWeekChoice("2027-06-01")).toBe(0);
    expect(parseWeekChoice(undefined)).toBe(0);
    expect(weekChipLabel("2026-12-30", 0)).toBe("This week");
    expect(weekChipLabel("2026-12-30", 1)).toBe("Next week");
    expect(weekChipLabel("2026-12-30", 2)).toBe("11 Jan");
  });

  it("labels days", () => {
    expect(dayLabel("2026-12-28")).toBe("Mon 28 Dec");
    expect(dayLabel("2027-01-03")).toBe("Sun 3 Jan");
    expect(dayMonth("2026-12-28")).toBe("28 December");
  });

  it("previews a verse briefly", () => {
    expect(versePreview(undefined)).toBeNull();
    expect(versePreview({ n: 9, text: "Be strong." })).toBe("Be strong.");
    const long = versePreview({ n: 6, text: "Be anxious for nothing, but in everything, by prayer and petition, with thanksgiving, present your requests to God." });
    expect(long).toBe("Be anxious for nothing, but in everything, by…");
    expect(versePreview({ n: 6, text: "Be anxious for nothing, but in everything, by prayer" }, 6)).toBe("Be anxious for nothing, but in…");
  });

  it("checks a day's question", () => {
    expect(dayQuestionSchema.parse("  What is Jesus asking Peter?  ")).toBe("What is Jesus asking Peter?");
    expect(dayQuestionSchema.parse("   ")).toBeNull();
    expect(dayQuestionSchema.safeParse("x".repeat(140)).success).toBe(true);
    expect(dayQuestionSchema.safeParse("x".repeat(141)).success).toBe(false);
  });

  it("describes a saved week for the log", () => {
    expect(planLogDetail("28 December", 5, 0)).toBe("Set the plan for the week of 28 December: 5 passages");
    expect(planLogDetail("28 December", 1, 1)).toBe("Set the plan for the week of 28 December: 1 passage, 1 question");
    expect(planLogDetail("28 December", 0, 2)).toBe("Set the plan for the week of 28 December: 0 passages, 2 questions");
  });

  it("checks the youth-night fields", () => {
    expect(youthNightSchema.parse({ challenge: "  Pray  ", talk: "" })).toEqual({ challenge: "Pray", talk: null });
    const r = youthNightSchema.safeParse({ challenge: "x".repeat(141), talk: "y".repeat(241) });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path[0])).toEqual(["challenge", "talk"]);
  });
});
