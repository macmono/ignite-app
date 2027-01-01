import { describe, expect, it } from "vitest";
import { addDays, ago, dayHeading, isIsoDate, longDay, shortDay, timeSydney, todaySydney, weekDays, weekdayName, weekStart } from "./dates";

describe("dates", () => {
  it("uses Sydney time for today", () => {
    // 1:30 pm UTC on 30 Dec is 12:30 am on 31 Dec in Sydney (summer time).
    expect(todaySydney(new Date("2026-12-30T13:30:00Z"))).toBe("2026-12-31");
  });

  it("adds days across months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });

  it("starts weeks on Monday", () => {
    expect(weekStart("2026-12-30")).toBe("2026-12-28"); // a Wednesday
    expect(weekStart("2027-01-03")).toBe("2026-12-28"); // a Sunday
    expect(weekDays("2026-12-30")).toHaveLength(7);
  });

  it("formats a long day", () => {
    expect(longDay("2026-12-30")).toBe("Wednesday 30 December");
    expect(shortDay("2026-12-30")).toBe("Wed 30 Dec");
    expect(weekdayName("2026-12-28")).toBe("Monday");
  });

  it("knows a real YYYY-MM-DD date", () => {
    expect(isIsoDate("2026-12-28")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2027-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("2026-1-5")).toBe(false);
    expect(isIsoDate("2026-12-28T00:00:00Z")).toBe(false);
    expect(isIsoDate(" 2026-12-28")).toBe(false);
    expect(isIsoDate(["2026-12-28"])).toBe(false);
    expect(isIsoDate(undefined)).toBe(false);
  });

  it("says Today and Yesterday", () => {
    const now = new Date("2026-12-30T02:00:00Z");
    expect(ago("2026-12-30T01:00:00Z", now)).toBe("Today");
    expect(ago("2026-12-29T01:00:00Z", now)).toBe("Yesterday");
    expect(ago("2026-12-26T01:00:00Z", now)).toBe("4 days ago");
  });
});

describe("log headings", () => {
  it("says Today, Yesterday or a short date", () => {
    expect(dayHeading("2026-12-30", "2026-12-30")).toBe("Today");
    expect(dayHeading("2026-12-29", "2026-12-30")).toBe("Yesterday");
    expect(dayHeading("2026-12-28", "2026-12-30")).toBe("Mon 28 Dec");
    expect(dayHeading("2026-12-31", "2027-01-02")).toBe("Thu 31 Dec 2026");
  });

  it("shows the time in Sydney", () => {
    // 1:30 pm UTC on 30 Dec is 12:30 am on 31 Dec in Sydney (summer time).
    expect(timeSydney("2026-12-30T13:30:00Z").replace(/\s/g, " ")).toBe("12:30 am");
  });
});
