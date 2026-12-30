import { describe, expect, it } from "vitest";
import { canSaveReadingDay, catchUpHref, chooseReadingDay, isCatchUpDay, readingDaySchema } from "./reading-days";

// 2026-12-28 is a Monday; 2026-12-30 a Wednesday; 2027-01-03 a Sunday.
const WED = "2026-12-30";
const planned = new Set(["2026-12-28", "2026-12-29", "2026-12-30"]);
const hasPassage = (d: string) => planned.has(d);

describe("which days can be saved", () => {
  it("allows Monday of this week up to today", () => {
    expect(canSaveReadingDay("2026-12-28", WED)).toBe(true);
    expect(canSaveReadingDay("2026-12-29", WED)).toBe(true);
    expect(canSaveReadingDay(WED, WED)).toBe(true);
  });

  it("never allows a future day or last week", () => {
    expect(canSaveReadingDay("2026-12-31", WED)).toBe(false);
    expect(canSaveReadingDay("2026-12-27", WED)).toBe(false); // last Sunday, two days ago
  });

  it("still allows yesterday on a Monday, for a late Sunday night", () => {
    expect(canSaveReadingDay("2027-01-03", "2027-01-04")).toBe(true);
    expect(canSaveReadingDay("2027-01-02", "2027-01-04")).toBe(false);
  });

  it("refuses anything that isn't a date", () => {
    expect(canSaveReadingDay("2026-12-2", WED)).toBe(false);
    expect(canSaveReadingDay("yesterday", WED)).toBe(false);
    expect(readingDaySchema.safeParse("2026-12-28").success).toBe(true);
    expect(readingDaySchema.safeParse("2026-02-30").success).toBe(false);
    expect(readingDaySchema.safeParse(20261228).success).toBe(false);
  });
});

describe("catching up", () => {
  it("is for earlier days of this week only", () => {
    expect(isCatchUpDay("2026-12-28", WED)).toBe(true);
    expect(isCatchUpDay("2026-12-29", WED)).toBe(true);
    expect(isCatchUpDay(WED, WED)).toBe(false); // today is just today's reading
    expect(isCatchUpDay("2026-12-27", WED)).toBe(false);
    expect(isCatchUpDay("2027-01-03", "2027-01-04")).toBe(false); // Monday: nothing earlier this week
    expect(isCatchUpDay("2026-12-28", "2027-01-03")).toBe(true); // Sunday can reach back to Monday
  });

  it("links to the reading screen with the day", () => {
    expect(catchUpHref("2026-12-28")).toBe("/today/read?day=2026-12-28");
  });
});

describe("choosing the day to read", () => {
  it("reads today without a day, or with today's date", () => {
    expect(chooseReadingDay(undefined, WED, hasPassage)).toEqual({ ok: true, day: WED, catchUp: false });
    expect(chooseReadingDay("", WED, hasPassage)).toEqual({ ok: true, day: WED, catchUp: false });
    expect(chooseReadingDay(WED, WED, hasPassage)).toEqual({ ok: true, day: WED, catchUp: false });
  });

  it("catches up on an earlier day this week that had a passage", () => {
    expect(chooseReadingDay("2026-12-28", WED, hasPassage)).toEqual({ ok: true, day: "2026-12-28", catchUp: true });
  });

  it("refuses other weeks, the future, odd values and days without a passage", () => {
    expect(chooseReadingDay("2026-12-21", WED, hasPassage)).toEqual({ ok: false, reason: "other-week" });
    expect(chooseReadingDay("2026-12-31", WED, hasPassage)).toEqual({ ok: false, reason: "other-week" });
    expect(chooseReadingDay(["2026-12-28"], WED, hasPassage)).toEqual({ ok: false, reason: "other-week" });
    expect(chooseReadingDay("monday", WED, hasPassage)).toEqual({ ok: false, reason: "other-week" });
    expect(chooseReadingDay("2026-12-29", WED, () => false)).toEqual({ ok: false, reason: "no-passage" });
  });
});
