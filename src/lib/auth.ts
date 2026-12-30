import "server-only";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export type Leader = { memberId: string; name: string };

/**
 * The signed-in leader, after two-step verification. Anyone else is sent to sign in.
 * Call this in every leader page AND every leader Server Action: hiding a button
 * doesn't protect data.
 */
export async function requireLeader(): Promise<Leader> {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/leader/sign-in");

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") {
    redirect(aal?.nextLevel === "aal2" ? "/leader/sign-in?step=code" : "/leader/two-step");
  }

  const { data: isLeader } = await supabase.rpc("is_leader");
  if (!isLeader) {
    await supabase.auth.signOut();
    redirect("/leader/sign-in?error=not-leader");
  }

  const { data: me } = await supabase
    .from("members")
    .select("id, first_name")
    .eq("auth_user_id", auth.user.id)
    .single();
  if (!me) redirect("/leader/sign-in?error=not-leader");
  return { memberId: me.id, name: me.first_name };
}
