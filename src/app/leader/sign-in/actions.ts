"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";

export type LeaderSignInState = { step: "password" | "code"; error?: string; email?: string };

const emailSchema = z.email();
const totpSchema = z.string().trim().regex(/^\d{6}$/);

export async function leaderSignInStep(prev: LeaderSignInState, formData: FormData): Promise<LeaderSignInState> {
  const supabase = await supabaseServer();

  if (prev.step === "password") {
    const email = emailSchema.safeParse(String(formData.get("email") ?? "").trim());
    const password = String(formData.get("password") ?? "");
    if (!email.success || !password) return { step: "password", error: "Enter your email and passcode.", email: String(formData.get("email") ?? "") };

    const { error } = await supabase.auth.signInWithPassword({ email: email.data, password });
    if (error) return { step: "password", error: "That email and passcode don’t match.", email: email.data };

    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel !== "aal2") redirect("/leader/two-step");
    return { step: "code" };
  }

  const code = totpSchema.safeParse(formData.get("code"));
  if (!code.success) return { step: "code", error: "Enter the 6-digit code from your authenticator app." };

  const { data: factors } = await supabase.auth.mfa.listFactors();
  const totp = factors?.totp?.find((f) => f.status === "verified");
  if (!totp) redirect("/leader/two-step");

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: totp.id, code: code.data });
  if (error) return { step: "code", error: "That code didn’t work. Codes change every 30 seconds: try the current one." };

  const { data: isLeader } = await supabase.rpc("is_leader");
  if (!isLeader) {
    // Group leaders use the youth app (with Leaders-only prayer requests).
    const { data: isGroupLeader } = await supabase.rpc("is_group_leader");
    if (isGroupLeader) redirect("/today");
    await supabase.auth.signOut();
    return { step: "password", error: "This account isn’t set up as a leader. Ask the coordinator." };
  }
  redirect("/leader");
}

export async function leaderSignOut() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/leader/sign-in");
}
