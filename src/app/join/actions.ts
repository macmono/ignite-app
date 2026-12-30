"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { attemptKeys, lockMessage, lockMessageAfterWrong, recordAttempt, triesLeftAfterWrong, wrongTriesSoFar } from "@/lib/attempts";
import { hashCode, normaliseCode } from "@/lib/codes";
import { env } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { firstError, passcodeSchema, usernameSchema } from "@/lib/validation";

export type JoinState =
  | { step: "code"; error?: string; code?: string }
  | { step: "confirm"; code: string; name: string; group: string; error?: string; username?: string };

const WRONG = (left: number) =>
  `That code didn’t work. Check it and try again (${left} ${left === 1 ? "try" : "tries"} left).`;

/** Hashed device and address keys for the wrong-tries lock (see src/lib/attempts.ts). */
async function keysForThisRequest() {
  return attemptKeys(await headers(), await cookies(), env().CODE_PEPPER);
}

type Peek = { member_id: string; display_name: string; group_name: string | null; purpose: string; state: string };

async function peek(code: string): Promise<Peek | null> {
  const { data, error } = await supabaseAdmin().rpc("peek_code", { p_code_hash: hashCode(code, env().CODE_PEPPER) });
  if (error) throw new Error("Couldn’t check the code just now. Try again in a minute.");
  return (data as Peek[] | null)?.[0] ?? null;
}

/**
 * The one action the Join form calls. The previous state comes from the browser,
 * so nothing in it is trusted: the code is checked again, and wrong tries are
 * counted, on both steps.
 */
export async function joinStep(prev: JoinState, formData: FormData): Promise<JoinState> {
  if (formData.get("intent") === "back") return { step: "code" };
  return prev.step === "confirm" ? finishJoin(prev, formData) : checkCode(prev, formData);
}

/** Step 1: is this a live join code? Counts wrong tries per device and per address. */
async function checkCode(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const typed = String(formData.get("code") ?? "");
  const keys = await keysForThisRequest();
  const admin = supabaseAdmin();
  const tries = await wrongTriesSoFar(admin, keys);
  const locked = lockMessage(tries);
  if (locked) return { step: "code", error: locked, code: typed };

  const code = normaliseCode(typed);
  const found = code ? await peek(code) : null;

  if (!code || !found || found.purpose !== "join") {
    await recordAttempt(admin, keys, false);
    const left = triesLeftAfterWrong(tries);
    return { step: "code", error: left > 0 ? WRONG(left) : lockMessageAfterWrong(tries), code: typed };
  }
  if (found.state === "expired") return { step: "code", error: "This code has expired. Ask a leader for a new one.", code: typed };
  if (found.state === "used") return { step: "code", error: "This code has already been used. Ask a leader if that wasn’t you.", code: typed };

  await recordAttempt(admin, keys, true);
  return { step: "confirm", code, name: found.display_name, group: found.group_name ?? "your group" };
}

/** Step 2: create the login, link it to the member and use up the code, then sign in. */
async function finishJoin(prev: Extract<JoinState, { step: "confirm" }>, formData: FormData): Promise<JoinState> {
  const back = (error: string, username?: string): JoinState => ({ ...prev, error, username });

  const keys = await keysForThisRequest();
  const admin = supabaseAdmin();
  const locked = lockMessage(await wrongTriesSoFar(admin, keys));
  if (locked) return { step: "code", error: locked };
  const code = normaliseCode(String(prev.code ?? ""));
  if (!code) {
    await recordAttempt(admin, keys, false);
    return { step: "code", error: "Enter your code again." };
  }
  prev = { ...prev, code };

  const username = usernameSchema.safeParse(formData.get("username"));
  if (!username.success) return back(firstError(username.error), String(formData.get("username") ?? ""));
  const passcode = passcodeSchema.safeParse(formData.get("passcode"));
  if (!passcode.success) return back(firstError(passcode.error), username.data);

  // Check again: the code might have expired or been used since step 1.
  const found = await peek(prev.code);
  if (!found || found.purpose !== "join" || found.state !== "ok") {
    if (!found) await recordAttempt(admin, keys, false);
    return { step: "code", error: "That code can’t be used any more. Ask a leader for a new one." };
  }

  const { data: taken } = await admin.from("members").select("id").eq("username", username.data).maybeSingle();
  if (taken) return back("That username is taken. Try another.", username.data);

  // No real email is collected: the login email is made from the username.
  const email = `${username.data}@${env().YOUTH_EMAIL_DOMAIN}`;
  const created = await admin.auth.admin.createUser({
    email,
    password: passcode.data,
    email_confirm: true,
    app_metadata: { role: "youth" },
  });
  if (created.error || !created.data.user) {
    return back("That username is taken. Try another.", username.data);
  }

  const redeemed = await admin.rpc("redeem_join_code", {
    p_code_hash: hashCode(prev.code, env().CODE_PEPPER),
    p_auth_user: created.data.user.id,
    p_username: username.data,
  });
  if (redeemed.error) {
    await admin.auth.admin.deleteUser(created.data.user.id);
    return { step: "code", error: "That code can’t be used any more. Ask a leader for a new one." };
  }

  const supabase = await supabaseServer();
  const signedIn = await supabase.auth.signInWithPassword({ email, password: passcode.data });
  if (signedIn.error) redirect("/sign-in?joined=1");
  redirect("/welcome");
}
