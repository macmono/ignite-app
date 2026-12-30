import { describe, expect, it } from "vitest";
import { LEVEL_LINES, LEVEL_WORDS, fireLabel, toCampfire, toLevel, type CampfireRow } from "./campfire";

const row = (group_id: string | null, group_name: string, sort: number, level: number, is_mine = false): CampfireRow => ({
  group_id,
  group_name,
  sort,
  level,
  is_mine,
});

describe("campfire", () => {
  it("separates the Ignite fire from the group fires", () => {
    const fire = toCampfire([
      row(null, "Ignite", 0, 2),
      row("g1", "Junior girls", 1, 0, true),
      row("g2", "Senior boys", 2, 3),
    ]);
    expect(fire.ignite).toBe(2);
    expect(fire.groups.map((g) => g.groupId)).toEqual(["g1", "g2"]);
    expect(fire.groups.some((g) => g.name === "Ignite")).toBe(false);
  });

  it("keeps the groups' normal order, never sorting by fire size", () => {
    const fire = toCampfire([
      row("a", "First", 1, 0),
      row("b", "Second", 2, 3),
      row("c", "Third", 3, 1),
      row(null, "Ignite", 0, 1),
    ]);
    expect(fire.groups.map((g) => g.name)).toEqual(["First", "Second", "Third"]);
  });

  it("marks only the young person's own group", () => {
    const fire = toCampfire([row("a", "First", 1, 1, true), row("b", "Second", 2, 1)]);
    expect(fire.groups.filter((g) => g.isMine).map((g) => g.groupId)).toEqual(["a"]);
  });

  it("shows embers when there is no Ignite row or no rows at all", () => {
    expect(toCampfire([row("a", "First", 1, 2)]).ignite).toBe(0);
    expect(toCampfire(null)).toEqual({ ignite: 0, groups: [] });
  });

  it("turns anything unexpected into embers, never out", () => {
    expect(toLevel(-1)).toBe(0);
    expect(toLevel(Number.NaN)).toBe(0);
    expect(toLevel("3")).toBe(0);
    expect(toLevel(1)).toBe(1);
    expect(toLevel(7)).toBe(3);
  });

  it("has plain words and a gentle line for every size", () => {
    expect([0, 1, 2, 3].map((n) => LEVEL_WORDS[toLevel(n)])).toEqual(["Embers", "Small fire", "Burning steady", "Blazing"]);
    expect(LEVEL_LINES[0]).toBe("Every reading adds a spark.");
    for (const line of Object.values(LEVEL_LINES)) {
      expect(line).not.toMatch(/\d|top|best|most|winning|ahead|behind|rank/i);
    }
  });

  it("labels the fire picture in plain words", () => {
    expect(fireLabel("Your group’s fire", 2)).toBe("Your group’s fire is burning steady this week");
    expect(fireLabel("The Ignite fire", 0)).toBe("The Ignite fire is glowing embers this week");
  });
});
