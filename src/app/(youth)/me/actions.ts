"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireYouth } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";
import { idSchema } from "../prayer/prayer-rules";

export async function signOut(): Promise<void> {
  await requireYouth();
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/");
}

/** Delete one of my own posts (the access rules only allow your own). */
export async function deleteMyPost(formData: FormData): Promise<void> {
  const me = await requireYouth();
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await supabaseServer();
  const { error } = await supabase.from("posts").delete().eq("id", id.data).eq("author_id", me.memberId);
  if (error) throw new Error("That didn’t work. Try again in a minute.");
  refresh();
}

export type DeleteState = { error?: string };

/**
 * Deletes the member's data as themselves (the database function only ever deletes
 * the caller), signs out, then removes the login with the admin client.
 */
export async function deleteMyAccount(): Promise<DeleteState> {
  await requireYouth();
  const supabase = await supabaseServer();
  const { data: authUserId, error } = await supabase.rpc("delete_my_account");
  if (error || !authUserId) return { error: "Couldn’t delete your account just now. Try again, or ask a youth leader." };

  await supabase.auth.signOut();
  const removed = await supabaseAdmin().auth.admin.deleteUser(authUserId);
  // The member and all their data are already gone; a stray login can't reach anything.
  if (removed.error) console.error("delete_my_account: login not removed", removed.error.message);
  redirect("/goodbye");
}
