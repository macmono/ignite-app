import { describe, expect, it } from "vitest";
import { LOCKED, wrongMessage } from "./reset-rules";

describe("reset messages", () => {
  it("counts down the tries left", () => {
    expect(wrongMessage(4)).toMatch(/\(4 tries left\)/);
    expect(wrongMessage(1)).toMatch(/\(1 try left\)/);
  });

  it("locks after the last try", () => {
    expect(wrongMessage(0)).toBe(LOCKED);
    expect(wrongMessage(-1)).toBe(LOCKED);
  });

  it("doesn't say which part was wrong", () => {
    expect(wrongMessage(3)).toMatch(/username and reset code don’t match/);
    expect(wrongMessage(3)).not.toMatch(/no such|not found|doesn’t exist/i);
  });
});
