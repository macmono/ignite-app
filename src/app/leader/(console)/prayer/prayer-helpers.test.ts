import { describe, expect, it } from "vitest";
import {
  ALL_GROUPS,
  audienceText,
  editReplySchema,
  filterByGroup,
  groupChips,
  isOwnReply,
  prayingText,
  statusLabel,
} from "./prayer-helpers";

const ID = "3f2a7c1e-8b4d-4e6f-9a1b-2c3d4e5f6a7b";

describe("leader prayer helpers", () => {
  it("says who a request was shared with", () => {
    expect(audienceText("group")).toBe("Their group");
    expect(audienceText("all")).toBe("All of Ignite");
    expect(audienceText("leaders")).toBe("Leaders only");
  });

  it("only labels answered requests", () => {
    expect(statusLabel("answered")).toBe("Answered");
    expect(statusLabel("active")).toBeNull();
    expect(statusLabel("waiting")).toBeNull();
  });

  it("shows praying names, never a number", () => {
    expect(prayingText([], false)).toBe("Nobody has tapped Praying yet");
    expect(prayingText(["Mia T.", "Ava B."], true)).toBe("Praying: Ava B., Mia T., You");
    expect(prayingText([], true)).toBe("Praying: You");
    expect(prayingText(["Mia T.", "Ava B."], false)).not.toMatch(/\d/);
  });

  it("builds group chips in order and leaves out archived groups", () => {
    const chips = groupChips([
      { id: "g2", name: "Year 10", sort: 2 },
      { id: "g1", name: "Year 9", sort: 1 },
      { id: "g3", name: "Old group", sort: 0, archived_at: "2026-12-01T00:00:00Z" },
    ]);
    expect(chips).toEqual([
      { value: ALL_GROUPS, label: "All" },
      { value: "g1", label: "Year 9" },
      { value: "g2", label: "Year 10" },
    ]);
  });

  it("filters requests by group", () => {
    const items = [{ id: "a", groupId: "g1" }, { id: "b", groupId: "g2" }, { id: "c", groupId: "g1" }];
    expect(filterByGroup(items, ALL_GROUPS)).toHaveLength(3);
    expect(filterByGroup(items, "g1").map((i) => i.id)).toEqual(["a", "c"]);
    expect(filterByGroup(items, "g9")).toEqual([]);
  });

  it("knows which replies are mine", () => {
    expect(isOwnReply({ authorId: "me" }, "me")).toBe(true);
    expect(isOwnReply({ authorId: "other" }, "me")).toBe(false);
  });

  it("checks edited replies", () => {
    expect(editReplySchema.safeParse({ id: ID, body: "  Praying for you  " }).data?.body).toBe("Praying for you");
    expect(editReplySchema.safeParse({ id: ID, body: "   " }).success).toBe(false);
    expect(editReplySchema.safeParse({ id: ID, body: "x".repeat(301) }).success).toBe(false);
    expect(editReplySchema.safeParse({ id: "nope", body: "Hi" }).success).toBe(false);
  });
});
