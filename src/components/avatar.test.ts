import { describe, expect, it } from "vitest";
import { AVATARS, isAvatarName } from "./avatar";

describe("avatars", () => {
  it("accepts only the fixed list (the database checks the same list)", () => {
    expect(AVATARS).toEqual(["fox", "owl", "bear", "bunny", "cat", "dog", "panda", "koala", "penguin", "turtle"]);
    expect(isAvatarName("koala")).toBe(true);
    expect(isAvatarName("dragon")).toBe(false);
    expect(isAvatarName(null)).toBe(false);
    expect(isAvatarName("https://example.com/me.jpg")).toBe(false);
  });
});
