import { describe, expect, it } from "vitest";
import { CODE_ALPHABET, generateCode, hashAttemptKey, hashCode, normaliseCode } from "./codes";

const PEPPER = "x".repeat(32);

describe("generateCode", () => {
  it("makes IG- plus 6 unambiguous characters", () => {
    for (let i = 0; i < 200; i++) {
      const code = generateCode();
      expect(code).toMatch(/^IG-[A-Z0-9]{6}$/);
      for (const ch of code.slice(3)) expect(CODE_ALPHABET).toContain(ch);
    }
  });

  it("doesn't repeat itself in practice", () => {
    const seen = new Set(Array.from({ length: 500 }, generateCode));
    expect(seen.size).toBe(500);
  });
});

describe("normaliseCode", () => {
  it.each([
    ["IG-K7Q4M9", "IG-K7Q4M9"],
    ["ig-k7q4m9", "IG-K7Q4M9"],
    ["IG K7Q4M9", "IG-K7Q4M9"],
    ["igk7q4m9", "IG-K7Q4M9"],
    [" k7q4m9 ", "IG-K7Q4M9"],
  ])("accepts %j", (input, expected) => {
    expect(normaliseCode(input)).toBe(expected);
  });

  it.each(["", "IG-K7Q4", "IG-K7Q4M9X", "IG-K0Q4M9", "IG-KIQ4M9", "hello!"])("rejects %j", (input) => {
    expect(normaliseCode(input)).toBeNull();
  });
});

describe("hashCode", () => {
  it("is stable and doesn't contain the code", () => {
    const h = hashCode("IG-K7Q4M9", PEPPER);
    expect(h).toBe(hashCode("IG-K7Q4M9", PEPPER));
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(h).not.toContain("K7Q4M9");
  });

  it("changes with the pepper", () => {
    expect(hashCode("IG-K7Q4M9", PEPPER)).not.toBe(hashCode("IG-K7Q4M9", "y".repeat(32)));
  });

  it("refuses a short pepper", () => {
    expect(() => hashCode("IG-K7Q4M9", "short")).toThrow();
  });

  it("keeps attempt keys separate from code hashes", () => {
    expect(hashAttemptKey("203.0.113.5", PEPPER)).not.toBe(hashCode("203.0.113.5", PEPPER));
  });
});
