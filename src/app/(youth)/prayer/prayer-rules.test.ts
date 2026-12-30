import { describe, expect, it } from "vitest";
import { askSchema, audienceLabel, audienceNote, canChangeStatus, matchesFilter, NOTE_TINTS, noteLook, prayingLine, statusChangeSchema } from "./prayer-rules";

describe("prayer rules", () => {
  it("shows names, never a count", () => {
    expect(prayingLine([], false, false)).toBe("Be the first to pray");
    expect(prayingLine([], false, false, true)).toBe("Nobody has tapped Praying yet");
    expect(prayingLine(["Mia T."], true, false)).toBe("Praying: Mia T., You");
    expect(prayingLine(["Mia T."], false, true)).toBe("Praying: Mia T., and friends from other groups");
    expect(prayingLine([], false, true)).toBe("Praying: friends from other groups");
    expect(prayingLine(["A.", "B.", "C."], false, false)).not.toMatch(/\d/);
  });

  it("gives each note a stable colour and a slight tilt", () => {
    const id = "6f1c2e0a-1b2c-4d5e-8f90-123456789abc";
    expect(noteLook(id)).toEqual(noteLook(id));
    expect(NOTE_TINTS).toContain(noteLook(id).tint);
    expect(Math.abs(noteLook(id).tilt)).toBeLessThanOrEqual(1);
    const tints = new Set(Array.from({ length: 40 }, () => noteLook(crypto.randomUUID()).tint));
    expect(tints.size).toBeGreaterThan(1);
  });

  it("says who will see it", () => {
    expect(audienceNote("group", "Year 10")).toBe("Seen by your Year 10 group and its leaders.");
    expect(audienceNote("all", "Year 10")).toMatch(/A leader checks it first/);
    expect(audienceNote("leaders", "Year 10")).toMatch(/never just one/);
  });

  it("labels waiting requests", () => {
    expect(audienceLabel("all", "waiting")).toBe("Waiting for a leader to check");
    expect(audienceLabel("all", "active")).toBe("All Ignite");
    expect(audienceLabel("leaders", "answered")).toBe("Leaders only");
  });

  it("filters the wall", () => {
    const groupMine = { audience: "group" as const, mine: true };
    const allOther = { audience: "all" as const, mine: false };
    expect(matchesFilter("everything", allOther)).toBe(true);
    expect(matchesFilter("mine", groupMine)).toBe(true);
    expect(matchesFilter("mine", allOther)).toBe(false);
    expect(matchesFilter("ignite", allOther)).toBe(true);
    expect(matchesFilter("group", allOther)).toBe(false);
    expect(matchesFilter("group", groupMine)).toBe(true);
    // Group leaders' extra filter.
    expect(matchesFilter("leaders", { audience: "leaders", mine: false })).toBe(true);
    expect(matchesFilter("leaders", groupMine)).toBe(false);
  });

  it("never lets a waiting request skip the leader's check", () => {
    expect(canChangeStatus("waiting", "archived")).toBe(false);
    expect(canChangeStatus("waiting", "active")).toBe(false);
    expect(canChangeStatus("waiting", "answered")).toBe(false);
    expect(canChangeStatus("active", "answered")).toBe(true);
    expect(canChangeStatus("active", "archived")).toBe(true);
    expect(canChangeStatus("archived", "active")).toBe(true);
    expect(canChangeStatus("answered", "active")).toBe(true);
  });

  it("validates a request", () => {
    expect(askSchema.safeParse({ body: "  ", audience: "group" }).success).toBe(false);
    expect(askSchema.safeParse({ body: "x".repeat(401), audience: "group" }).success).toBe(false);
    expect(askSchema.safeParse({ body: "Exams", audience: "everyone" }).success).toBe(false);
    expect(askSchema.parse({ body: " Exams ", audience: "all" })).toEqual({ body: "Exams", audience: "all" });
    expect(statusChangeSchema.safeParse({ id: "not-an-id", to: "active" }).success).toBe(false);
    expect(statusChangeSchema.safeParse({ id: crypto.randomUUID(), to: "waiting" }).success).toBe(false);
  });
});
