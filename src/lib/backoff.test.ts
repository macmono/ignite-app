import { describe, expect, it } from "vitest";
import { createBackoff } from "./backoff";

const MIN = 60_000;

describe("createBackoff", () => {
  it("does not block a key that never failed", () => {
    expect(createBackoff(5 * MIN).blocked("John 3:16", 0)).toBe(false);
  });

  it("blocks a failed key for the wait time, then allows a retry", () => {
    const b = createBackoff(5 * MIN);
    b.failed("John 3:16", 1_000);
    expect(b.blocked("John 3:16", 1_000)).toBe(true);
    expect(b.blocked("John 3:16", 1_000 + 5 * MIN - 1)).toBe(true);
    expect(b.blocked("John 3:16", 1_000 + 5 * MIN)).toBe(false);
  });

  it("keeps keys separate", () => {
    const b = createBackoff(5 * MIN);
    b.failed("John 3:16", 0);
    expect(b.blocked("Psalm 23", 1)).toBe(false);
  });

  it("clears on success", () => {
    const b = createBackoff(5 * MIN);
    b.failed("John 3:16", 0);
    b.succeeded("John 3:16");
    expect(b.blocked("John 3:16", 1)).toBe(false);
  });

  it("a fresh failure restarts the wait", () => {
    const b = createBackoff(5 * MIN);
    b.failed("John 3:16", 0);
    expect(b.blocked("John 3:16", 5 * MIN)).toBe(false);
    b.failed("John 3:16", 5 * MIN);
    expect(b.blocked("John 3:16", 9 * MIN)).toBe(true);
  });
});
