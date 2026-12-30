"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireYouth } from "@/lib/auth";
import { todaySydney } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { firstError } from "@/lib/validation";
import { CONSENT_PAUSED, postBodySchema } from "../soap-helpers";

/** Saves today's date as a reading day. Nothing else about the reading is stored. */
export async function markRead(): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await requireYouth();
  const supabase = await supabaseServer();
  const { error } = await supabase.from("reading_days").insert({ member_id: me.memberId, day: todaySydney() });
  // 23505: already saved today (reading it again).
  if (error && error.code !== "23505") {
    return { ok: false, error: "Couldn’t save today’s reading. Check your connection and try again." };
  }
  // Today and Me show reading days too: don't let a cached copy say "not read yet".
  revalidatePath("/today");
  revalidatePath("/me");
  refresh();
  return { ok: true };
}

export type ShareState = { error?: string };

/** Shares a post with the member's own group, then goes to the group page. */
export async function sharePost(_prev: ShareState, formData: FormData): Promise<ShareState> {
  const me = await requireYouth();
  const parsed = postBodySchema.safeParse(formData.get("body"));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await supabaseServer();
  const { error } = await supabase.from("posts").insert({ group_id: me.groupId, author_id: me.memberId, body: parsed.data });
  if (error) {
    // 42501: the access rules refused it, which for a youth posting to their own group means consent has lapsed.
    return { error: error.code === "42501" ? CONSENT_PAUSED : "Couldn’t share that. Try again." };
  }
  revalidatePath("/group");
  redirect("/group");
}
