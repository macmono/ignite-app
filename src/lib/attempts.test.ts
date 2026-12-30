import { describe, expect, it } from "vitest";
import {
  ADDRESS_LOCKED,
  attemptKeys,
  clientAddress,
  DEVICE_COOKIE,
  DEVICE_LOCKED,
  hashDeviceKey,
  isDeviceId,
  lockMessage,
  lockMessageAfterWrong,
  MAX_WRONG_TRIES_PER_ADDRESS,
  MAX_WRONG_TRIES_PER_DEVICE,
  newDeviceId,
  triesLeftAfterWrong,
} from "./attempts";
import { hashAttemptKey } from "./codes";

const PEPPER = "x".repeat(32);
const headersOf = (h: Record<string, string>) => ({ get: (n: string) => h[n] ?? null });

function jarOf(initial?: string) {
  const store = new Map<string, string>();
  if (initial !== undefined) store.set(DEVICE_COOKIE, initial);
  const sets: { name: string; value: string; options: Record<string, unknown> }[] = [];
  return {
    sets,
    get: (n: string) => (store.has(n) ? { value: store.get(n)! } : undefined),
    set: (name: string, value: string, options: Record<string, unknown>) => {
      store.set(name, value);
      sets.push({ name, value, options });
    },
  };
}

describe("clientAddress", () => {
  it("prefers Vercel's own header", () => {
    expect(
      clientAddress(headersOf({ "x-vercel-forwarded-for": "1.1.1.1", "x-real-ip": "2.2.2.2", "x-forwarded-for": "3.3.3.3" })),
    ).toBe("1.1.1.1");
  });

  it("falls back to x-real-ip, then the first x-forwarded-for entry", () => {
    expect(clientAddress(headersOf({ "x-real-ip": "2.2.2.2", "x-forwarded-for": "3.3.3.3" }))).toBe("2.2.2.2");
    expect(clientAddress(headersOf({ "x-forwarded-for": " 3.3.3.3 , 4.4.4.4" }))).toBe("3.3.3.3");
  });

  it("never trusts cf-connecting-ip (Vercel doesn't set it, so anyone could)", () => {
    expect(clientAddress(headersOf({ "cf-connecting-ip": "9.9.9.9", "x-real-ip": "2.2.2.2" }))).toBe("2.2.2.2");
    expect(clientAddress(headersOf({ "cf-connecting-ip": "9.9.9.9" }))).toBe("unknown");
  });

  it("ignores empty headers", () => {
    expect(clientAddress(headersOf({ "x-vercel-forwarded-for": "", "x-real-ip": "2.2.2.2" }))).toBe("2.2.2.2");
  });
});

describe("hashDeviceKey", () => {
  it("is stable, keyed and different from the address hash for the same text", () => {
    const id = newDeviceId();
    expect(hashDeviceKey(id, PEPPER)).toBe(hashDeviceKey(id, PEPPER));
    expect(hashDeviceKey(id, PEPPER)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashDeviceKey(id, PEPPER)).not.toBe(hashDeviceKey(id, "y".repeat(32)));
    expect(hashDeviceKey("1.2.3.4", PEPPER)).not.toBe(hashAttemptKey("1.2.3.4", PEPPER));
    expect(hashDeviceKey(id, PEPPER)).not.toContain(id);
  });
});

describe("device ids", () => {
  it("makes random ids that pass the check", () => {
    const a = newDeviceId();
    expect(isDeviceId(a)).toBe(true);
    expect(a).not.toBe(newDeviceId());
  });

  it("rejects anything else", () => {
    for (const bad of [undefined, "", "abc", "x".repeat(42), `${"x".repeat(42)}!`, "x".repeat(44)]) expect(isDeviceId(bad)).toBe(false);
  });
});

describe("attemptKeys", () => {
  const h = headersOf({ "x-vercel-forwarded-for": "1.1.1.1" });

  it("gives a new device a secure httpOnly cookie", () => {
    const jar = jarOf();
    const keys = attemptKeys(h, jar, PEPPER);
    expect(jar.sets).toHaveLength(1);
    const [{ name, value, options }] = jar.sets;
    expect(name).toBe(DEVICE_COOKIE);
    expect(isDeviceId(value)).toBe(true);
    expect(options).toMatchObject({ httpOnly: true, secure: true, sameSite: "lax", path: "/" });
    expect(keys.device).toBe(hashDeviceKey(value, PEPPER));
    expect(keys.address).toBe(hashAttemptKey("1.1.1.1", PEPPER));
  });

  it("reuses a valid cookie, and replaces a made-up one", () => {
    const id = newDeviceId();
    const jar = jarOf(id);
    expect(attemptKeys(h, jar, PEPPER).device).toBe(hashDeviceKey(id, PEPPER));
    expect(jar.sets).toHaveLength(0);

    const forged = jarOf("not-ours");
    attemptKeys(h, forged, PEPPER);
    expect(forged.sets).toHaveLength(1);
  });
});

describe("lock rules", () => {
  it("locks a device after 5 wrong tries", () => {
    expect(lockMessage({ device: MAX_WRONG_TRIES_PER_DEVICE - 1, address: 0 })).toBeNull();
    expect(lockMessage({ device: MAX_WRONG_TRIES_PER_DEVICE, address: 0 })).toBe(DEVICE_LOCKED);
  });

  it("lets a room on one wifi make more than 5 typos between them", () => {
    expect(lockMessage({ device: 0, address: 20 })).toBeNull();
    expect(lockMessage({ device: 0, address: MAX_WRONG_TRIES_PER_ADDRESS })).toBe(ADDRESS_LOCKED);
  });

  it("counts down the smaller of the two", () => {
    expect(triesLeftAfterWrong({ device: 0, address: 0 })).toBe(4);
    expect(triesLeftAfterWrong({ device: 1, address: 38 })).toBe(1);
  });

  it("says which lock was hit", () => {
    expect(lockMessageAfterWrong({ device: 4, address: 10 })).toBe(DEVICE_LOCKED);
    expect(lockMessageAfterWrong({ device: 1, address: 39 })).toBe(ADDRESS_LOCKED);
  });
});
