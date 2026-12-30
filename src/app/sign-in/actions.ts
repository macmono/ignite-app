"use server";

import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { usernameSchema } from "@/lib/validation";

export type SignInState = { error?: string; username?: string };

const NO_MATCH = "That username and passcode don’t match. Forgot your passcode? Ask a leader for a reset code.";

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const typed = String(formData.get("username") ?? "");
  const username = usernameSchema.safeParse(typed);
  const passcode = String(formData.get("passcode") ?? "");
  if (!username.success || passcode.length < 8) return { error: NO_MATCH, username: typed };

  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithPassword({
    email: `${username.data}@${env().YOUTH_EMAIL_DOMAIN}`,
    password: passcode,
  });
  if (error) return { error: NO_MATCH, username: typed };
  redirect("/welcome");
}
