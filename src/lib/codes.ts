import { createHmac, randomInt } from "node:crypto";

// Letters and digits that can't be confused when read aloud or typed (no 0/O, 1/I/L).
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 6;
export const MAX_WRONG_TRIES = 5;
export const TRY_WINDOW_MINUTES = 15;

/** A new one-time code such as "IG-K7Q4M9". 31^6 ≈ 887 million possibilities. */
export function generateCode(): string {
  let body = "";
  for (let i = 0; i < CODE_LENGTH; i++) body += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `IG-${body}`;
}

/**
 * Accepts what a young person might type ("ig k7q4m9", "IGK7Q4M9", "k7q4m9")
 * and returns the canonical "IG-K7Q4M9", or null if it can't be a code.
 */
export function normaliseCode(input: string): string | null {
  const cleaned = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = cleaned.startsWith("IG") && cleaned.length === CODE_LENGTH + 2 ? cleaned.slice(2) : cleaned;
  if (body.length !== CODE_LENGTH) return null;
  for (const ch of body) if (!CODE_ALPHABET.includes(ch)) return null;
  return `IG-${body}`;
}

/** Only this keyed hash is stored, so a database leak doesn't reveal live codes. */
export function hashCode(code: string, pepper: string): string {
  if (pepper.length < 32) throw new Error("CODE_PEPPER must be at least 32 characters");
  return createHmac("sha256", pepper).update(code).digest("hex");
}

/** Keyed hash of the caller's network address, for the per-address try cap (no raw IPs stored). See attempts.ts. */
export function hashAttemptKey(address: string, pepper: string): string {
  return createHmac("sha256", pepper).update(`attempt:${address}`).digest("hex");
}
