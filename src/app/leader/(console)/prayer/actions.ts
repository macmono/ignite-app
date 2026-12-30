"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireLeader } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { editReplySchema, idSchema, REPLY_MAX, replySchema } from "./prayer-helpers";

export type Result = { ok?: true; error?: string };
export type ReplyState = { error?: string; sent?: number; body?: string };

const reviewSchema = z.object({ id: z.uuid(), toAll: z.boolean() });
const TRY_AGAIN = "Couldn’t save that. Try again.";

/** Approve a waiting request for all of Ignite, or keep it to the person's group. */
export async function reviewPrayer(id: string, toAll: boolean): Promise<Result> {
  await requireLeader();
  const parsed = reviewSchema.safeParse({ id, toAll });
  if (!parsed.success) return { error: "That request couldn’t be found." };

  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("review_prayer", { p_id: parsed.data.id, p_to_all: parsed.data.toAll });
  if (error) {
    return {
      error: error.message.includes("no longer waiting") ? "Another leader has already checked this one." : TRY_AGAIN,
    };
  }
  refresh();
  return { ok: true };
}

/** A leader's reply to a request. Seen by the young person and everyone who can see the request. */
export async function replyToPrayer(_prev: ReplyState, formData: FormData): Promise<ReplyState> {
  const me = await requireLeader();
  const raw = String(formData.get("body") ?? "");
  const parsed = replySchema.safeParse({ prayerId: formData.get("prayerId"), body: raw });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your reply.", body: raw.slice(0, REPLY_MAX) };

  const supabase = await supabaseServer();
  const { error } = await supabase
    .from("prayer_replies")
    .insert({ prayer_id: parsed.data.prayerId, author_id: me.memberId, body: parsed.data.body });
  if (error) return { error: "Couldn’t send your reply. Try again.", body: parsed.data.body };
  refresh();
  return { sent: (_prev.sent ?? 0) + 1 };
}

/** Change the text of your own reply. The database keeps the old text in the action log. */
export async function editReply(id: string, body: string): Promise<Result> {
  const me = await requireLeader();
  const parsed = editReplySchema.safeParse({ id, body });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your reply." };

  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("prayer_replies")
    .update({ body: parsed.data.body })
    .eq("id", parsed.data.id)
    .eq("author_id", me.memberId)
    .select("id");
  if (error) return { error: TRY_AGAIN };
  if (!data.length) return { error: "You can only change your own replies." };
  refresh();
  return { ok: true };
}

/** Delete your own reply. The database keeps its text in the action log. */
export async function deleteReply(id: string): Promise<Result> {
  const me = await requireLeader();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { error: "That reply couldn’t be found." };

  const supabase = await supabaseServer();
  const { data, error } = await supabase
    .from("prayer_replies")
    .delete()
    .eq("id", parsed.data)
    .eq("author_id", me.memberId)
    .select("id");
  if (error) return { error: "Couldn’t delete that. Try again." };
  if (!data.length) return { error: "You can only delete your own replies." };
  refresh();
  return { ok: true };
}

/** Tap Praying on, or off again. The young person sees your name, never a number. */
export async function togglePraying(prayerId: string): Promise<Result> {
  const me = await requireLeader();
  const parsed = idSchema.safeParse(prayerId);
  if (!parsed.success) return { error: "That request couldn’t be found." };

  const supabase = await supabaseServer();
  const { data: existing, error: readError } = await supabase
    .from("prayer_praying")
    .select("prayer_id")
    .eq("prayer_id", parsed.data)
    .eq("member_id", me.memberId)
    .maybeSingle();
  if (readError) return { error: TRY_AGAIN };
  const { error } = existing
    ? await supabase.from("prayer_praying").delete().eq("prayer_id", parsed.data).eq("member_id", me.memberId)
    : await supabase.from("prayer_praying").insert({ prayer_id: parsed.data, member_id: me.memberId });
  // A duplicate tap (two quick clicks) is fine; anything else is a real failure.
  if (error && error.code !== "23505") return { error: TRY_AGAIN };
  refresh();
  return { ok: true };
}
