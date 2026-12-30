"use server";

import { refresh } from "next/cache";
import { requireLeader } from "@/lib/auth";
import { parseReference, type ParsedRef, type Verse } from "@/lib/bible";
import { fetchNiv, TRANSLATION } from "@/lib/scripture";
import { todaySydney, weekDays } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { dayMonth, dayQuestionSchema, parseWeekChoice, planLogDetail, planWeekStart, youthNightSchema } from "./plan-helpers";

export type PlanState = {
  /** Field name → message. Field names: "ref-YYYY-MM-DD", "q-YYYY-MM-DD", "challenge", "talk", "form". */
  errors?: Record<string, string>;
  values?: Record<string, string>;
  saved?: string;
  /** Changes on every submit so the form remounts with the returned values. */
  at?: number;
};

export async function savePlan(_prev: PlanState, formData: FormData): Promise<PlanState> {
  const leader = await requireLeader();
  const at = Date.now();
  const week = parseWeekChoice(formData.get("week"));
  const days = weekDays(planWeekStart(todaySydney(), week));

  const values: Record<string, string> = {
    challenge: String(formData.get("challenge") ?? ""),
    talk: String(formData.get("talk") ?? ""),
  };
  for (const d of days) {
    values[`ref-${d}`] = String(formData.get(`ref-${d}`) ?? "");
    values[`q-${d}`] = String(formData.get(`q-${d}`) ?? "");
  }

  const errors: Record<string, string> = {};
  const youthNight = youthNightSchema.safeParse({ challenge: values.challenge, talk: values.talk });
  if (!youthNight.success) {
    for (const issue of youthNight.error.issues) errors[String(issue.path[0])] ??= issue.message;
  }

  // Each day's optional question. It only shows with a passage, so a question needs one.
  const questions = new Map<string, string | null>();
  for (const d of days) {
    const q = dayQuestionSchema.safeParse(values[`q-${d}`]);
    if (!q.success) errors[`q-${d}`] = q.error.issues[0]?.message ?? "Check the question.";
    else if (q.data && !values[`ref-${d}`].trim()) errors[`q-${d}`] = "Add a passage for this day, or clear the question.";
    else questions.set(d, q.data);
  }

  // 1. Check every reference.
  const refs = new Map<string, ParsedRef | null>();
  for (const d of days) {
    const raw = values[`ref-${d}`].trim();
    if (!raw) {
      refs.set(d, null);
      continue;
    }
    const parsed = parseReference(raw);
    if (parsed.ok) refs.set(d, parsed.value);
    else errors[`ref-${d}`] = parsed.error;
  }
  // 2. Fetch the NIV text for passages we don't have, or stored over 14 days ago (API.Bible's
  //    terms need stored text refreshed within 30 days). Also for the valid ones when others
  //    have errors, so every problem shows at once. Nothing is written while any field has an error.
  const supabase = await supabaseServer();
  const wanted = [...new Map([...refs.values()].filter((r): r is ParsedRef => !!r).map((r) => [r.ref, r])).values()];
  const { data: stored, error: readError } = wanted.length
    ? await supabase.from("passages").select("ref, fetched_at").eq("translation", TRANSLATION).in("ref", wanted.map((r) => r.ref))
    : { data: [], error: null };
  if (readError) return { errors: { form: "Couldn’t check the stored passages. Try again." }, values, at };
  const fresh = new Set((stored ?? []).filter((p) => (at - Date.parse(p.fetched_at)) / 864e5 <= 14).map((p) => p.ref));

  const toFetch = wanted.filter((r) => !fresh.has(r.ref));
  const fetched = await Promise.all(toFetch.map(async (r) => ({ ref: r, result: await fetchNiv(r) })));
  const newRows: { ref: string; translation: string; verses: Verse[]; fums_token: string | null; fetched_at: string }[] = [];
  for (const { ref, result } of fetched) {
    if (result.ok) {
      newRows.push({ ref: ref.ref, translation: TRANSLATION, verses: result.verses, fums_token: result.fumsToken, fetched_at: new Date(at).toISOString() });
      continue;
    }
    for (const d of days) if (refs.get(d)?.ref === ref.ref) errors[`ref-${d}`] = result.error;
  }
  if (Object.keys(errors).length > 0 || !youthNight.success) return { errors, values, at };

  if (newRows.length) {
    const { error } = await supabase.from("passages").upsert(newRows, { onConflict: "ref,translation" });
    if (error) return { errors: { form: "Couldn’t store the Bible text. Try again." }, values, at };
  }

  // 3. Save the week's plan. Challenge and talk go on every day of the week.
  const { challenge, talk } = youthNight.data;
  const rows = days.map((day) => ({
    day,
    passage_ref: refs.get(day)?.ref ?? null,
    question: refs.get(day) ? (questions.get(day) ?? null) : null,
    challenge,
    talk,
    updated_by: leader.memberId,
    updated_at: new Date(at).toISOString(),
  }));
  const { error: planError } = await supabase.from("reading_plan").upsert(rows, { onConflict: "day" });
  if (planError) return { errors: { form: "Couldn’t save the plan. Try again." }, values, at };

  await supabase.rpc("log_plan_change", {
    p_detail: planLogDetail(dayMonth(days[0]), rows.filter((r) => r.passage_ref).length, rows.filter((r) => r.question).length),
  });

  refresh();
  const savedValues: Record<string, string> = { ...values, challenge: challenge ?? "", talk: talk ?? "" };
  for (const r of rows) {
    savedValues[`ref-${r.day}`] = r.passage_ref ?? "";
    savedValues[`q-${r.day}`] = r.question ?? "";
  }
  return { saved: `Saved the week of ${dayMonth(days[0])}. Youth see it straight away.`, values: savedValues, at };
}
