import { describe, expect, it } from "vitest";
import { addMemberSchema, memberNameSchema, passcodeSchema, usernameSchema } from "./validation";

describe("memberNameSchema", () => {
  it.each([
    ["Ella T.", { firstName: "Ella", lastInitial: "T" }],
    ["ella t", { firstName: "Ella", lastInitial: "T" }],
    ["  Jordan   W. ", { firstName: "Jordan", lastInitial: "W" }],
    ["Mary-Jane O", { firstName: "Mary-Jane", lastInitial: "O" }],
  ])("accepts %j", (input, expected) => {
    expect(memberNameSchema.parse(input)).toEqual(expected);
  });

  it.each(["Ella", "Ella Thompson", "E", "Ella T. Smith", "12 T"])("rejects %j (no surnames)", (input) => {
    expect(memberNameSchema.safeParse(input).success).toBe(false);
  });
});

describe("usernameSchema", () => {
  it("lowercases and trims", () => {
    expect(usernameSchema.parse(" Sunrise.Sam ")).toBe("sunrise.sam");
  });
  it.each(["ab", "has space", "emoji🔥", "a".repeat(21)])("rejects %j", (input) => {
    expect(usernameSchema.safeParse(input).success).toBe(false);
  });
});

describe("passcodeSchema", () => {
  it("needs 8 characters", () => {
    expect(passcodeSchema.safeParse("short").success).toBe(false);
    expect(passcodeSchema.safeParse("longenough").success).toBe(true);
  });
});

describe("addMemberSchema", () => {
  const ok = {
    name: "Jordan W.",
    groupId: "b1000000-0000-4000-8000-000000000010",
    ageBand: "12-14",
    consentOn: "2026-12-30",
    formFiled: "on",
  };

  it("accepts a complete form", () => {
    expect(addMemberSchema.safeParse(ok).success).toBe(true);
  });

  it("requires the signed form to be filed", () => {
    const r = addMemberSchema.safeParse({ ...ok, formFiled: undefined });
    expect(r.success).toBe(false);
  });

  it("requires a consent date", () => {
    expect(addMemberSchema.safeParse({ ...ok, consentOn: "" }).success).toBe(false);
  });
});
