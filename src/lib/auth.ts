import "server-only";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export type Leader = { memberId: string; name: string };
export type Youth = {
  memberId: string;
  /** A group leader: an adult who uses the youth app and also sees Leaders-only prayer requests. */
  isGroupLeader: boolean;
  avatar: string | null;
  firstName: string;
  displayName: string;
  groupId: string;
  groupName: string;
};

/**
 * The signed-in young person. Anyone signed out goes to /sign-in; a leader goes
 * to the leader console. Call this in every youth page AND every youth Server
 * Action. The database's access rules still apply to every query.
 */
export async function requireYouth(): Promise<Youth> {
  const supabase = await supabaseServer();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/sign-in");

  const { data: me } = await supabase
    .from("members")
    // Name the foreign key: members and groups are also linked through group_leaders.
    .select("id, role, first_name, display_name, group_id, avatar, groups!members_group_id_fkey(name)")
    .eq("auth_user_id", auth.user.id)
    .maybeSingle();
  if (!me) redirect("/sign-in");
  if (me.role === "leader") redirect("/leader");
  if (!me.group_id) redirect("/sign-in");
  // Group leaders sign in like leaders: with an authenticator code. Until then, no app.
  if (me.role === "group_leader") {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.currentLevel !== "aal2") {
      redirect(aal?.nextLevel === "aal2" ? "/leader/sign-in?step=code" : "/leader/two-step");
    }
  }

  return {
    memberId: me.id,
    isGroupLeader: me.role === "group_leader",
    avatar: me.avatar,
    firstName: me.first_name,
    displayName: me.display_name ?? me.first_name,
    groupId: me.group_id,
    groupName: me.groups?.name ?? "your group",
  };
}

/**
 * Whether the signed-in person may post right now (a signed consent form under 12 months
 * old). Only for showing a calm notice up front: the database's access rules still decide.
 */
export async function canPost(): Promise<boolean> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.rpc("my_consent_current");
  // If the check fails, show the normal form: the access rules still refuse a lapsed post.
  return error ? true : data === true;
}

/** The notice shown instead of posting forms while consent has lapsed. */
export const POSTING_PAUSED =
  "Posting is paused until a leader has your parent or carer’s renewed consent form. You can still read, and tap Praying.";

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
    // Group leaders belong in the youth app.
    const { data: isGroupLeader } = await supabase.rpc("is_group_leader");
    redirect(isGroupLeader ? "/today" : "/leader/sign-in?error=not-leader");
  }

  const { data: me } = await supabase
    .from("members")
    .select("id, first_name")
    .eq("auth_user_id", auth.user.id)
    .single();
  if (!me) redirect("/leader/sign-in?error=not-leader");
  return { memberId: me.id, name: me.first_name };
}
