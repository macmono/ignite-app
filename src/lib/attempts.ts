// The wrong-tries lock shared by Join and passcode reset.
//
// Two counts, both in join_attempts.key_hash (keyed hashes only, never a raw IP or
// device id):
//   - per device (a random httpOnly cookie): 5 wrong tries in 15 minutes;
//   - per network address: 40 wrong tries in 15 minutes, so clearing cookies
//     doesn't give unlimited guesses, while a room of youth on one church wifi
//     isn't locked out by a few typos between them.
// Server-only pieces (headers, cookies, the admin client) are passed in by the
// Server Actions, so this file stays plain and testable.

import { createHmac, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashAttemptKey, MAX_WRONG_TRIES, TRY_WINDOW_MINUTES } from "./codes";
import type { Database } from "./database.types";

export const MAX_WRONG_TRIES_PER_DEVICE = MAX_WRONG_TRIES;
export const MAX_WRONG_TRIES_PER_ADDRESS = 40;
export const DEVICE_COOKIE = "ig_device";
const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export const DEVICE_LOCKED = "Too many tries on this device. Wait 15 minutes, or ask a leader for help.";
export const ADDRESS_LOCKED =
  "Too many wrong codes have been tried on this wifi. Ask a leader to clear the lock, or wait 15 minutes.";

type HeaderGetter = { get(name: string): string | null };
type CookieJar = {
  get(name: string): { value: string } | undefined;
  set(name: string, value: string, options: Record<string, unknown>): unknown;
};

/**
 * The caller's network address, from headers a client can't fake on Vercel.
 * Vercel sets x-vercel-forwarded-for and x-real-ip itself, and overwrites
 * x-forwarded-for. cf-connecting-ip is NOT trusted: Vercel doesn't set it, so
 * anyone could send any value.
 */
export function clientAddress(h: HeaderGetter): string {
  const first = (v: string | null) => v?.split(",")[0]?.trim() || null;
  return first(h.get("x-vercel-forwarded-for")) ?? first(h.get("x-real-ip")) ?? first(h.get("x-forwarded-for")) ?? "unknown";
}

/** Keyed hash of the device-id cookie (a different prefix from the address hash). */
export function hashDeviceKey(deviceId: string, pepper: string): string {
  return createHmac("sha256", pepper).update(`device:${deviceId}`).digest("hex");
}

/** A device id we made: 32 random bytes, base64url. Anything else gets replaced. */
export function isDeviceId(value: string | undefined): value is string {
  return !!value && /^[A-Za-z0-9_-]{43}$/.test(value);
}

export function newDeviceId(): string {
  return randomBytes(32).toString("base64url");
}

export type AttemptKeys = { device: string; address: string };

/** Hashed keys for this request; gives the browser a device-id cookie if it has none. */
export function attemptKeys(h: HeaderGetter, jar: CookieJar, pepper: string): AttemptKeys {
  let deviceId = jar.get(DEVICE_COOKIE)?.value;
  if (!isDeviceId(deviceId)) {
    deviceId = newDeviceId();
    jar.set(DEVICE_COOKIE, deviceId, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: DEVICE_COOKIE_MAX_AGE,
    });
  }
  return { device: hashDeviceKey(deviceId, pepper), address: hashAttemptKey(clientAddress(h), pepper) };
}

export type TryCounts = { device: number; address: number };

/** The lock message if either count is at its limit, else null. */
export function lockMessage(c: TryCounts): string | null {
  if (c.device >= MAX_WRONG_TRIES_PER_DEVICE) return DEVICE_LOCKED;
  if (c.address >= MAX_WRONG_TRIES_PER_ADDRESS) return ADDRESS_LOCKED;
  return null;
}

/** Tries left after one more wrong try (the smaller of the two). */
export function triesLeftAfterWrong(c: TryCounts): number {
  return Math.min(MAX_WRONG_TRIES_PER_DEVICE - c.device - 1, MAX_WRONG_TRIES_PER_ADDRESS - c.address - 1);
}

/** The lock message to show once the wrong try just made has used up the last one. */
export function lockMessageAfterWrong(c: TryCounts): string {
  return MAX_WRONG_TRIES_PER_DEVICE - c.device - 1 <= 0 ? DEVICE_LOCKED : ADDRESS_LOCKED;
}

export function tryWindowStart(now = Date.now()): string {
  return new Date(now - TRY_WINDOW_MINUTES * 60_000).toISOString();
}

type Admin = SupabaseClient<Database>;

async function wrongSince(admin: Admin, key: string, since: string) {
  const { count, error } = await admin
    .from("join_attempts")
    .select("id", { count: "exact", head: true })
    .eq("key_hash", key)
    .eq("ok", false)
    .gte("at", since);
  if (error) throw new Error("Couldn’t check the code just now. Try again in a minute.");
  return count ?? 0;
}

/** Wrong tries in the last 15 minutes, for this device and this address. */
export async function wrongTriesSoFar(admin: Admin, keys: AttemptKeys): Promise<TryCounts> {
  const since = tryWindowStart();
  const [device, address] = await Promise.all([wrongSince(admin, keys.device, since), wrongSince(admin, keys.address, since)]);
  return { device, address };
}

export async function recordAttempt(admin: Admin, keys: AttemptKeys, ok: boolean): Promise<void> {
  await admin.from("join_attempts").insert([
    { key_hash: keys.device, ok },
    { key_hash: keys.address, ok },
  ]);
}
