"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase/server";

export type EnrolState =
  | { step: "start"; error?: string }
  | { step: "scan"; factorId: string; qr: string; secret: string; error?: string };

const totpSchema = z.string().trim().regex(/^\d{6}$/);

export async function enrolStep(prev: EnrolState, formData: FormData): Promise<EnrolState> {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/leader/sign-in");

  const { data: me } = await supabase.from("members").select("role").eq("auth_user_id", auth.user.id).maybeSingle();
  if (me?.role !== "leader" && me?.role !== "group_leader") return { step: "start", error: "This account isn’t set up as a leader. Ask the coordinator." };

  if (prev.step === "start") {
    // Clear any half-finished setup first, so only one authenticator is pending.
    const { data: factors } = await supabase.auth.mfa.listFactors();
    for (const f of factors?.all ?? []) {
      if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Ignite" });
    if (error || !data) return { step: "start", error: "Couldn’t start setup. Try again." };
    const qr = data.totp.qr_code.startsWith("data:")
      ? data.totp.qr_code
      : `data:image/svg+xml;utf-8,${encodeURIComponent(data.totp.qr_code)}`;
    return { step: "scan", factorId: data.id, qr, secret: data.totp.secret };
  }

  const code = totpSchema.safeParse(formData.get("code"));
  if (!code.success) return { ...prev, error: "Enter the 6-digit code from your authenticator app." };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: prev.factorId, code: code.data });
  if (error) return { ...prev, error: "That code didn’t work. Codes change every 30 seconds: try the current one." };
  redirect("/leader");
}
