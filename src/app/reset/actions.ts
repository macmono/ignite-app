"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { attemptKeys, lockMessage, lockMessageAfterWrong, recordAttempt, triesLeftAfterWrong, wrongTriesSoFar } from "@/lib/attempts";
import { hashCode, normaliseCode } from "@/lib/codes";
import { env } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { firstError, passcodeSchema, usernameSchema } from "@/lib/validation";
import { NOT_SAVED, USED_OR_EXPIRED, wrongMessage } from "./reset-rules";

export type ResetState = { error?: string; username?: string; code?: string };

/** Sets a new passcode with a one-time reset code from a leader, then signs in. */
export async function resetPasscode(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const typedUser = String(formData.get("username") ?? "");
  const typedCode = String(formData.get("code") ?? "");
  const keep = { username: typedUser, code: typedCode };

  // The same wrong-tries lock as Join (per device, plus a cap per address): src/lib/attempts.ts.
  const admin = supabaseAdmin();
  const keys = attemptKeys(await headers(), await cookies(), env().CODE_PEPPER);
  const tries = await wrongTriesSoFar(admin, keys);
  const locked = lockMessage(tries);
  if (locked) return { ...keep, error: locked };

  const passcode = passcodeSchema.safeParse(formData.get("passcode"));
  if (!passcode.success) return { ...keep, error: firstError(passcode.error) };

  const wrong = async (): Promise<ResetState> => {
    await recordAttempt(admin, keys, false);
    const left = triesLeftAfterWrong(tries);
    return { ...keep, error: left > 0 ? wrongMessage(left) : lockMessageAfterWrong(tries) };
  };

  const username = usernameSchema.safeParse(typedUser);
  const code = normaliseCode(typedCode);
  if (!username.success || !code) return wrong();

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
  await recordAttempt(admin, keys, true);

  const supabase = await supabaseServer();
  const signedIn = await supabase.auth.signInWithPassword({
    email: `${username.data}@${env().YOUTH_EMAIL_DOMAIN}`,
    password: passcode.data,
  });
  if (signedIn.error) redirect("/sign-in");
  redirect("/today");
}
