"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireLeader } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { CONCERN_STEPS } from "../_lib/reports";

export type DecideResult = { ok?: true; error?: string };
export type CloseState = { error?: string; done?: boolean; note?: string; steps?: string[] };

const targetSchema = z.object({
  targetType: z.enum(["post", "reply", "prayer"]),
  targetId: z.uuid(),
});

const decideSchema = targetSchema.extend({
  decision: z.enum(["restored", "removed", "passed"]),
});

const STEP_KEYS = CONCERN_STEPS.map((s) => s.key) as [string, ...string[]];

const closeSchema = targetSchema.extend({
  steps: z.array(z.enum(STEP_KEYS)).max(CONCERN_STEPS.length),
  note: z.string().trim().max(2000, { error: "Keep the note under 2000 characters." }),
});

function friendly(message: string | undefined): string {
  if (!message) return "Couldn’t save that. Try again.";
  if (message.includes("No open reports")) return "Another leader has already decided this one.";
  if (message.includes("your own post")) return "This is about your own post, so another leader must review it.";
  return "Couldn’t save that. Try again.";
}

/**
 * Restore or remove: decides every open report on the item. Pass to another leader
 * (own post): records who passed it and keeps the item open for another leader.
 */
export async function decideReport(input: { targetType: string; targetId: string; decision: string }): Promise<DecideResult> {
  await requireLeader();
  const parsed = decideSchema.safeParse(input);
  if (!parsed.success) return { error: "That report couldn’t be found." };

  const supabase = await supabaseServer();
  const { targetType, targetId, decision } = parsed.data;
  const { error } = await supabase.rpc("decide_reports", {
    p_target_type: targetType,
    p_target_id: targetId,
    p_decision: decision,
  });
  if (error) return { error: friendly(error.message) };
  refresh();
  return { ok: true };
}

/** Record the steps taken for a welfare concern and close it. */
export async function closeConcern(_prev: CloseState, formData: FormData): Promise<CloseState> {
  await requireLeader();
  const parsed = closeSchema.safeParse({
    targetType: formData.get("targetType"),
    targetId: formData.get("targetId"),
    steps: formData.getAll("steps"),
    note: String(formData.get("note") ?? ""),
  });
  // Sent back so the form keeps what the leader typed when something's missing.
  const keep = { note: String(formData.get("note") ?? "").slice(0, 2000), steps: formData.getAll("steps").map(String) };
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form and try again.", ...keep };

  const { targetType, targetId, steps, note } = parsed.data;
  const labels = CONCERN_STEPS.filter((s) => steps.includes(s.key)).map((s) => s.label);
  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("decide_reports", {
    p_target_type: targetType,
    p_target_id: targetId,
    p_decision: "closed",
    p_steps: labels,
    p_note: note,
  });
  if (error) {
    // The database checks the record is complete; its message says what's missing.
    if (error.code === "22023") return { error: `${error.message}.`, ...keep };
    return { error: friendly(error.message), ...keep };
  }
  refresh();
  return { done: true };
}
