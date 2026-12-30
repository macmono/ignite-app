"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireYouth } from "@/lib/auth";
import { todaySydney } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { firstError } from "@/lib/validation";
import { canSaveReadingDay, readingDaySchema } from "../reading-days";
import { CONSENT_PAUSED, postBodySchema } from "../soap-helpers";

/**
 * Saves the date of a reading: the day the screen was showing (today, or an earlier day this
 * week when catching up). Nothing else about the reading is stored. The day comes from the
 * browser, so it is checked again here, and the database checks the window once more.
 */
export async function markRead(day?: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await requireYouth();
  const today = todaySydney();
  const parsed = readingDaySchema.optional().safeParse(day);
  const target = parsed.success ? (parsed.data ?? today) : null;
  // Also allows yesterday when it was last week: a Sunday reading finished after midnight.
  if (!target || !canSaveReadingDay(target, today)) {
    return { ok: false, error: "This reading is from last week, so it can’t be saved now. Head back to Today for this week’s." };
  }

  const supabase = await supabaseServer();
  if (target !== today) {
    const { data: plan, error: planError } = await supabase.from("reading_plan").select("passage_ref").eq("day", target).maybeSingle();
    if (planError) return { ok: false, error: "Couldn’t save that reading. Check your connection and try again." };
    if (!plan?.passage_ref) return { ok: false, error: "There was no reading set for that day, so there’s nothing to save." };
  }

  const { error } = await supabase.from("reading_days").insert({ member_id: me.memberId, day: target });
  // 23505: already saved for that day (reading it again).
  if (error && error.code !== "23505") {
    return { ok: false, error: "Couldn’t save that reading. Check your connection and try again." };
  }
  // Today and Me show reading days too: don't let a cached copy say "not read yet".
  revalidatePath("/today");
  revalidatePath("/me");
  refresh();
  return { ok: true };
}

export type ShareState = { error?: string };

/**
 * Shares a reflection with the member's own group at the end of a SOAP reading, then shows
 * that day on Share. Reflections can only come from a finished reading (user testing): the
 * reading day must be saved for this person first.
 */
export async function sharePost(_prev: ShareState, formData: FormData): Promise<ShareState> {
  const me = await requireYouth();
  const parsed = postBodySchema.safeParse(formData.get("body"));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const day = readingDaySchema.safeParse(formData.get("day"));
  if (!day.success) return { error: "Couldn’t tell which reading this is for. Go back to Today and try again." };

  const supabase = await supabaseServer();
  const { data: read } = await supabase
    .from("reading_days")
    .select("day")
    .eq("member_id", me.memberId)
    .eq("day", day.data)
    .maybeSingle();
  if (!read) return { error: "Finish the reading first, then you can share a reflection." };

  const { error } = await supabase
    .from("posts")
    .insert({ group_id: me.groupId, author_id: me.memberId, body: parsed.data, day: day.data });
  if (error) {
    // 42501: the access rules refused it, which for a youth posting to their own group means consent has lapsed.
    return { error: error.code === "42501" ? CONSENT_PAUSED : "Couldn’t share that. Try again." };
  }
  revalidatePath("/group");
  redirect(`/group?day=${day.data}`);
}
