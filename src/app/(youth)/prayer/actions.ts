"use server";

import { refresh } from "next/cache";
import { requireYouth } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { firstError } from "@/lib/validation";
import { REPLY_MAX, replySchema } from "@/app/leader/(console)/prayer/prayer-helpers";
import { askSchema, canChangeStatus, idSchema, statusChangeSchema, type Audience } from "./prayer-rules";

export type AskState = { ok?: boolean; waiting?: boolean; error?: string; body?: string; audience?: Audience };

const TRY_AGAIN = "That didn’t work. Try again in a minute.";

export async function askForPrayer(_prev: AskState, formData: FormData): Promise<AskState> {
  const me = await requireYouth();
  const typed = String(formData.get("body") ?? "");
  const parsed = askSchema.safeParse({ body: typed, audience: formData.get("audience") });
  if (!parsed.success) return { error: firstError(parsed.error), body: typed };

  const supabase = await supabaseServer();
  // The database sets the status: a request for all of Ignite waits for a leader.
  const { error } = await supabase.from("prayer_requests").insert({
    author_id: me.memberId,
    group_id: me.groupId,
    audience: parsed.data.audience,
    body: parsed.data.body,
  });
  if (error) {
    const blocked = error.code === "42501";
    return {
      error: blocked
        ? "You can’t post right now. Your parent or carer’s consent form may need renewing: ask a youth leader."
        : TRY_AGAIN,
      body: typed,
      audience: parsed.data.audience,
    };
  }
  refresh();
  return { ok: true, waiting: parsed.data.audience === "all" };
}

/** Tap Praying on, or off again. */
export async function togglePraying(formData: FormData): Promise<void> {
  const me = await requireYouth();
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return;

  const supabase = await supabaseServer();
  const { data: existing } = await supabase
    .from("prayer_praying")
    .select("prayer_id")
    .eq("prayer_id", id.data)
    .eq("member_id", me.memberId)
    .maybeSingle();
  const { error } = existing
    ? await supabase.from("prayer_praying").delete().eq("prayer_id", id.data).eq("member_id", me.memberId)
    : await supabase.from("prayer_praying").insert({ prayer_id: id.data, member_id: me.memberId });
  // A duplicate tap (two quick clicks) is fine; anything else is a real failure.
  if (error && error.code !== "23505") throw new Error(TRY_AGAIN);
  refresh();
}

/** Answered, Archive, or Put back on the wall: own requests only. */
export async function setPrayerStatus(formData: FormData): Promise<void> {
  const me = await requireYouth();
  const parsed = statusChangeSchema.safeParse({ id: formData.get("id"), to: formData.get("to") });
  if (!parsed.success) return;

  const supabase = await supabaseServer();
  const { data: row } = await supabase
    .from("prayer_requests")
    .select("status")
    .eq("id", parsed.data.id)
    .eq("author_id", me.memberId)
    .maybeSingle();
  if (!row || !canChangeStatus(row.status, parsed.data.to)) return;

  const { error } = await supabase
    .from("prayer_requests")
    .update({ status: parsed.data.to })
    .eq("id", parsed.data.id)
    .eq("author_id", me.memberId);
  if (error) throw new Error(TRY_AGAIN);
  refresh();
}

export async function deletePrayer(formData: FormData): Promise<void> {
  const me = await requireYouth();
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await supabaseServer();
  const { error } = await supabase.from("prayer_requests").delete().eq("id", id.data).eq("author_id", me.memberId);
  if (error) throw new Error(TRY_AGAIN);
  refresh();
}

export type GroupLeaderReplyState = { error?: string; sent?: number; body?: string };

/**
 * A group leader's reply: to a Leaders-only request, or one in their own group.
 * The database checks both again (prayer_replies_insert) and logs later edits and deletes.
 */
export async function groupLeaderReply(prev: GroupLeaderReplyState, formData: FormData): Promise<GroupLeaderReplyState> {
  const me = await requireYouth();
  if (!me.isGroupLeader) return { error: "Only leaders can reply to prayer requests." };
  const raw = String(formData.get("body") ?? "");
  const parsed = replySchema.safeParse({ prayerId: formData.get("prayerId"), body: raw });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your reply.", body: raw.slice(0, REPLY_MAX) };

  const supabase = await supabaseServer();
  const { error } = await supabase
    .from("prayer_replies")
    .insert({ prayer_id: parsed.data.prayerId, author_id: me.memberId, body: parsed.data.body });
  if (error) return { error: "Couldn’t send your reply. Try again.", body: parsed.data.body };
  refresh();
  return { sent: (prev.sent ?? 0) + 1 };
}

/** A group leader deletes their own reply. The database keeps its text in the action log. */
export async function deleteMyReply(formData: FormData): Promise<void> {
  const me = await requireYouth();
  const id = idSchema.safeParse(formData.get("id"));
  if (!me.isGroupLeader || !id.success) return;
  const supabase = await supabaseServer();
  const { error } = await supabase.from("prayer_replies").delete().eq("id", id.data).eq("author_id", me.memberId);
  if (error) throw new Error(TRY_AGAIN);
  refresh();
}
