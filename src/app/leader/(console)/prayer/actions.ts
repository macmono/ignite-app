"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireLeader } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";

export type ReviewResult = { ok?: true; error?: string };
export type ReplyState = { error?: string; sent?: number; body?: string };

const reviewSchema = z.object({ id: z.uuid(), toAll: z.boolean() });

const replySchema = z.object({
  prayerId: z.uuid(),
  body: z
    .string()
    .trim()
    .min(1, { error: "Write a reply first." })
    .max(300, { error: "Keep replies to 300 characters." }),
});

/** Approve a waiting request for all of Ignite, or keep it to the person's group. */
export async function reviewPrayer(id: string, toAll: boolean): Promise<ReviewResult> {
  await requireLeader();
  const parsed = reviewSchema.safeParse({ id, toAll });
  if (!parsed.success) return { error: "That request couldn’t be found." };

  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("review_prayer", { p_id: parsed.data.id, p_to_all: parsed.data.toAll });
  if (error) {
    return {
      error: error.message.includes("no longer waiting")
        ? "Another leader has already checked this one."
        : "Couldn’t save that. Try again.",
    };
  }
  refresh();
  return { ok: true };
}

/** A leader's reply to a request. Seen by the young person and all leaders. */
export async function replyToPrayer(_prev: ReplyState, formData: FormData): Promise<ReplyState> {
  const me = await requireLeader();
  const raw = String(formData.get("body") ?? "");
  const parsed = replySchema.safeParse({ prayerId: formData.get("prayerId"), body: raw });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your reply.", body: raw.slice(0, 300) };

  const supabase = await supabaseServer();
  const { error } = await supabase
    .from("prayer_replies")
    .insert({ prayer_id: parsed.data.prayerId, author_id: me.memberId, body: parsed.data.body });
  if (error) return { error: "Couldn’t send your reply. Try again.", body: parsed.data.body };
  refresh();
  return { sent: (_prev.sent ?? 0) + 1 };
}
