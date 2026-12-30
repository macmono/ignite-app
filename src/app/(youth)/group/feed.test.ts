import { describe, expect, it } from "vitest";
import { authorLabel, daysWithReflections, groupReplies, joinNames, prayingLine, sydneyMidnight, thisWeekSince } from "./feed";

describe("week boundary", () => {
  it("is Monday midnight Sydney in daylight saving (UTC+11)", () => {
    // Wednesday 30 Dec 2026, 10am Sydney
    expect(thisWeekSince(new Date("2026-12-29T23:00:00Z"))).toBe("2026-12-27T13:00:00.000Z");
  });
  it("is Monday midnight Sydney in winter (UTC+10)", () => {
    // Friday 3 July 2026
    expect(thisWeekSince(new Date("2026-07-03T02:00:00Z"))).toBe("2026-06-28T14:00:00.000Z");
  });
  it("uses the Sydney date, not the UTC date", () => {
    // Monday 28 Dec 2026, 8am Sydney = Sunday 21:00 UTC: already the new week
    expect(thisWeekSince(new Date("2026-12-27T21:00:00Z"))).toBe("2026-12-27T13:00:00.000Z");
    // Sunday 27 Dec 2026, 11pm Sydney: still the old week
    expect(thisWeekSince(new Date("2026-12-27T12:00:00Z"))).toBe("2026-12-20T13:00:00.000Z");
  });
  it("handles the Monday after daylight saving starts and ends", () => {
    expect(sydneyMidnight("2026-10-05")).toBe("2026-10-04T13:00:00.000Z"); // DST began Sun 4 Oct
    expect(sydneyMidnight("2026-04-06")).toBe("2026-04-05T14:00:00.000Z"); // DST ended Sun 5 Apr
  });
});

describe("groupReplies", () => {
  it("groups by post, oldest first, without hidden replies", () => {
    const g = groupReplies([
      { id: "b", post_id: "p1", created_at: "2026-12-30T02:00:00Z", hidden_at: null },
      { id: "a", post_id: "p1", created_at: "2026-12-30T01:00:00Z", hidden_at: null },
      { id: "h", post_id: "p1", created_at: "2026-12-30T01:30:00Z", hidden_at: "2026-12-30T03:00:00Z" },
      { id: "c", post_id: "p2", created_at: "2026-12-30T01:00:00Z" },
    ]);
    expect(g.get("p1")?.map((r) => r.id)).toEqual(["a", "b"]);
    expect(g.get("p2")?.map((r) => r.id)).toEqual(["c"]);
    expect(g.get("p3")).toBeUndefined();
  });
});

describe("prayingLine", () => {
  const names = new Map([["me", "Sam K."], ["mia", "Mia T."], ["josh", "Josh P."]]);
  it("invites the first prayer", () => {
    expect(prayingLine([], names, "me")).toBe("Be the first to pray");
  });
  it("lists names with You last, never a number", () => {
    expect(prayingLine(["me", "mia"], names, "me")).toBe("Praying: Mia T., You");
    expect(prayingLine(["mia", "josh"], names, "me")).toBe("Praying: Josh P., Mia T.");
    expect(prayingLine(["me"], names, "me")).toBe("Praying: You");
  });
  it("skips people you can't see and duplicates", () => {
    expect(prayingLine(["ghost", "mia", "mia"], names, "me")).toBe("Praying: Mia T.");
  });
});

describe("authorLabel and joinNames", () => {
  it("labels leaders and you", () => {
    expect(authorLabel({ id: "j", display_name: "Josh P.", role: "leader" }, "me")).toBe("Josh P. (leader)");
    expect(authorLabel({ id: "r", display_name: "Ruth M.", role: "group_leader" }, "me")).toBe("Ruth M. (leader)");
    expect(authorLabel({ id: "me", display_name: "Sam K.", role: "youth" }, "me")).toBe("Sam K. (you)");
    expect(authorLabel({ id: "m", display_name: "Mia T.", role: "youth" }, "me")).toBe("Mia T.");
    expect(authorLabel(undefined, "me")).toBe("Someone");
  });
  it("joins names", () => {
    expect(joinNames([])).toBe("");
    expect(joinNames(["A"])).toBe("A");
    expect(joinNames(["A", "B"])).toBe("A and B");
    expect(joinNames(["A", "B", "C"])).toBe("A, B and C");
  });
});

describe("daysWithReflections", () => {
  it("collects each day once, ignoring empty rows", () => {
    const days = daysWithReflections([{ day: "2026-12-28" }, { day: "2026-12-28" }, { day: "2026-12-30" }, { day: null }]);
    expect([...days].sort()).toEqual(["2026-12-28", "2026-12-30"]);
  });
  it("handles no data", () => {
    expect(daysWithReflections(null).size).toBe(0);
  });
});
