"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireYouth } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { firstError } from "@/lib/validation";
import { GONE, idSchema, PAUSED, postBodySchema, replyBodySchema, reportSchema, TRY_AGAIN } from "./schemas";

export type FormState = { error?: string; body?: string; done?: number };

type DbError = { code?: string; message?: string } | null;
// Row-level security refused the insert. Author and group are set here on the
// server, so for a youth this means their consent has lapsed (or the post is gone).
const refused = (e: DbError) => e?.code === "42501" || /row-level security/i.test(e?.message ?? "");

/** Share something with your own group. */
export async function createPost(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireYouth();
  const raw = String(formData.get("body") ?? "");
  const body = postBodySchema.safeParse(raw);
  if (!body.success) return { error: firstError(body.error), body: raw };

  const supabase = await supabaseServer();
  const { error } = await supabase.from("posts").insert({ group_id: me.groupId, author_id: me.memberId, body: body.data });
  if (error) return { error: refused(error) ? PAUSED : TRY_AGAIN, body: raw };
  refresh();
  return { done: Date.now() };
}

/** Reply to a post in your group. */
export async function createReply(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireYouth();
  const raw = String(formData.get("body") ?? "");
  const postId = idSchema.safeParse(formData.get("postId"));
  if (!postId.success) return { error: GONE, body: raw };
  const body = replyBodySchema.safeParse(raw);
  if (!body.success) return { error: firstError(body.error), body: raw };

  const supabase = await supabaseServer();
  const { error } = await supabase.from("replies").insert({ post_id: postId.data, author_id: me.memberId, body: body.data });
  if (error) {
    if (!refused(error)) return { error: TRY_AGAIN, body: raw };
    const { data: post } = await supabase.from("posts").select("id").eq("id", postId.data).maybeSingle();
    return { error: post ? PAUSED : GONE, body: raw };
  }
  refresh();
  return { done: Date.now() };
}

/** Turn "Praying" on or off for a post. */
export async function togglePraying(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireYouth();
  const postId = idSchema.safeParse(formData.get("postId"));
  if (!postId.success) return { error: GONE };

  const supabase = await supabaseServer();
  const removed = await supabase
    .from("post_praying")
    .delete()
    .eq("post_id", postId.data)
    .eq("member_id", me.memberId)
    .select("post_id");
  if (removed.error) return { error: TRY_AGAIN };
  if (!removed.data?.length) {
    const { error } = await supabase.from("post_praying").insert({ post_id: postId.data, member_id: me.memberId });
    if (error && error.code !== "23505") return { error: refused(error) ? GONE : TRY_AGAIN };
  }
  refresh();
  return { done: Date.now() };
}

/** Delete one of your own posts or replies. */
export async function deleteMine(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireYouth();
  const id = idSchema.safeParse(formData.get("id"));
  const type = formData.get("type");
  if (!id.success || (type !== "post" && type !== "reply")) return { error: GONE };

  const supabase = await supabaseServer();
  const table = type === "post" ? "posts" : "replies";
  const { error } = await supabase.from(table).delete().eq("id", id.data).eq("author_id", me.memberId);
  if (error) return { error: TRY_AGAIN };
  refresh();
  return { done: Date.now() };
}

/** Report a post or reply. The database fills in the record and hides it (unless "worried"). */
export async function reportItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireYouth();
  const parsed = reportSchema.safeParse({
    type: formData.get("type"),
    id: formData.get("id"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) return { error: firstError(parsed.error) };

  const supabase = await supabaseServer();
  const { error } = await supabase.from("reports").insert({
    target_type: parsed.data.type,
    target_id: parsed.data.id,
    reason: parsed.data.reason,
    reporter_id: me.memberId,
  });
  if (error) {
    const gone = error.code === "P0002" || /nothing to report/i.test(error.message);
    return { error: gone ? GONE : TRY_AGAIN };
  }

  // The report hides the post on /group, which the browser may hold in its cache.
  revalidatePath("/group");
  redirect(parsed.data.reason === "worried" ? "/group/report/thanks" : "/group?reported=1");
}
