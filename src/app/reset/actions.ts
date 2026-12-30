"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { hashAttemptKey, hashCode, MAX_WRONG_TRIES, normaliseCode, TRY_WINDOW_MINUTES } from "@/lib/codes";
import { env } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { firstError, passcodeSchema, usernameSchema } from "@/lib/validation";
import { LOCKED, NOT_SAVED, USED_OR_EXPIRED, wrongMessage } from "./reset-rules";

export type ResetState = { error?: string; username?: string; code?: string };

// The same 5-wrong-tries-per-device lock as Join (shared join_attempts table, hashed key).
async function attemptKey() {
  const h = await headers();
  const address = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return hashAttemptKey(address, env().CODE_PEPPER);
}

async function wrongTriesSoFar(key: string) {
  const since = new Date(Date.now() - TRY_WINDOW_MINUTES * 60_000).toISOString();
  const { count } = await supabaseAdmin()
    .from("join_attempts")
    .select("id", { count: "exact", head: true })
    .eq("key_hash", key)
    .eq("ok", false)
    .gte("at", since);
  return count ?? 0;
}

async function recordAttempt(key: string, ok: boolean) {
  await supabaseAdmin().from("join_attempts").insert({ key_hash: key, ok });
}

/** Sets a new passcode with a one-time reset code from a leader, then signs in. */
export async function resetPasscode(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const typedUser = String(formData.get("username") ?? "");
  const typedCode = String(formData.get("code") ?? "");
  const keep = { username: typedUser, code: typedCode };

  const key = await attemptKey();
  const tries = await wrongTriesSoFar(key);
  if (tries >= MAX_WRONG_TRIES) return { ...keep, error: LOCKED };

  const passcode = passcodeSchema.safeParse(formData.get("passcode"));
  if (!passcode.success) return { ...keep, error: firstError(passcode.error) };

  const wrong = async (): Promise<ResetState> => {
    await recordAttempt(key, false);
    return { ...keep, error: wrongMessage(MAX_WRONG_TRIES - tries - 1) };
  };

  const username = usernameSchema.safeParse(typedUser);
  const code = normaliseCode(typedCode);
  if (!username.success || !code) return wrong();

  const admin = supabaseAdmin();
  const codeHash = hashCode(code, env().CODE_PEPPER);
  const { data: peeked, error: peekError } = await admin.rpc("peek_code", { p_code_hash: codeHash });
  if (peekError) return { ...keep, error: "Couldn’t check the code just now. Try again in a minute." };
  const found = peeked?.[0];
  if (!found || found.purpose !== "reset") return wrong();
  if (found.state !== "ok") return { ...keep, error: USED_OR_EXPIRED };

  // Youth logins only; leaders reset through the leader sign-in.
  const { data: member } = await admin.from("members").select("id, role").eq("username", username.data).maybeSingle();
  if (!member || member.role !== "youth" || member.id !== found.member_id) return wrong();

  // Uses up the code, and checks again that it belongs to this username.
  const { data: authUserId, error: redeemError } = await admin.rpc("redeem_reset_code", {
    p_code_hash: codeHash,
    p_username: username.data,
  });
  if (redeemError || !authUserId) return wrong();

  const updated = await admin.auth.admin.updateUserById(authUserId, { password: passcode.data });
  if (updated.error) return { ...keep, error: NOT_SAVED };
  await recordAttempt(key, true);

  const supabase = await supabaseServer();
  const signedIn = await supabase.auth.signInWithPassword({
    email: `${username.data}@${env().YOUTH_EMAIL_DOMAIN}`,
    password: passcode.data,
  });
  if (signedIn.error) redirect("/sign-in");
  redirect("/today");
}
