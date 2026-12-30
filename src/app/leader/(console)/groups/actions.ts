"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireLeader } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { firstError } from "@/lib/validation";

export type GroupFormState = { error?: string; ok?: string; name?: string };
export type GroupResult = { error?: string; ok?: string };

const idSchema = z.uuid();
const nameSchema = z
  .string()
  .trim()
  .min(1, "Give the group a name.")
  .max(40, "Keep the name to 40 characters or fewer.");

/** Turns a database refusal into plain words. */
function explain(error: { code?: string; message?: string } | null): string {
  switch (error?.code) {
    case "23505":
      return "There’s already a group with that name. Pick another name.";
    case "55006":
      return "Move everyone out of this group first.";
    case "P0002":
      return "That group isn’t available any more. Refresh the page.";
    case "42501":
      return "Only leaders can do this.";
    case "22023":
      return error.message?.includes("1 to 40")
        ? "Keep the name to 40 characters or fewer."
        : error.message?.includes("Only leaders")
          ? "Only leaders can lead a group."
          : error.message?.includes("young people")
            ? "Only young people can be moved between groups."
            : "That didn’t work. Check and try again.";
    default:
      return "That didn’t work just now. Try again.";
  }
}

export async function createGroup(_prev: GroupFormState, formData: FormData): Promise<GroupFormState> {
  await requireLeader();
  const typed = String(formData.get("name") ?? "");
  const name = nameSchema.safeParse(typed);
  if (!name.success) return { error: firstError(name.error), name: typed };

  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("create_group", { p_name: name.data });
  if (error) return { error: explain(error), name: typed };
  refresh();
  return { ok: `“${name.data}” is ready. Add leaders and move people in below.` };
}

export async function renameGroup(_prev: GroupFormState, formData: FormData): Promise<GroupFormState> {
  await requireLeader();
  const typed = String(formData.get("name") ?? "");
  const parsed = z.object({ id: idSchema, name: nameSchema }).safeParse({ id: formData.get("id"), name: typed });
  if (!parsed.success) return { error: firstError(parsed.error), name: typed };

  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("rename_group", { p_id: parsed.data.id, p_name: parsed.data.name });
  if (error) return { error: explain(error), name: typed };
  refresh();
  return { ok: "Name saved." };
}

export async function setGroupLeaders(_prev: GroupFormState, formData: FormData): Promise<GroupFormState> {
  await requireLeader();
  const parsed = z
    .object({ id: idSchema, leaders: z.array(idSchema).max(50) })
    .safeParse({ id: formData.get("id"), leaders: formData.getAll("leaders").map(String) });
  if (!parsed.success) return { error: "Choose from the leaders listed." };

  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("set_group_leaders", {
    p_group: parsed.data.id,
    p_leaders: [...new Set(parsed.data.leaders)],
  });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: "Leaders saved." };
}

export async function moveGroup(id: string, direction: -1 | 1): Promise<GroupResult> {
  await requireLeader();
  const parsed = z.object({ id: idSchema, direction: z.union([z.literal(-1), z.literal(1)]) }).safeParse({ id, direction });
  if (!parsed.success) return { error: "That group isn’t available." };

  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("move_group", { p_id: parsed.data.id, p_direction: parsed.data.direction });
  if (error) return { error: explain(error) };
  refresh();
  return {};
}

export async function moveMember(memberId: string, groupId: string): Promise<GroupResult> {
  await requireLeader();
  const parsed = z.object({ memberId: idSchema, groupId: idSchema }).safeParse({ memberId, groupId });
  if (!parsed.success) return { error: "Choose a group to move them to." };

  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("move_member", { p_member: parsed.data.memberId, p_group: parsed.data.groupId });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: "Moved." };
}

export async function retireGroup(id: string): Promise<GroupResult> {
  await requireLeader();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { error: "That group isn’t available." };

  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("retire_group", { p_id: parsed.data });
  if (error) return { error: explain(error) };
  refresh();
  return { ok: "Group retired." };
}

export async function restoreGroup(id: string): Promise<GroupResult> {
  await requireLeader();
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) return { error: "That group isn’t available." };

  const supabase = await supabaseServer();
  const { error } = await supabase.rpc("restore_group", { p_id: parsed.data });
  if (error) {
    return {
      error:
        error.code === "23505"
          ? "There’s already an active group with this name. Rename that one first, then restore this."
          : explain(error),
    };
  }
  refresh();
  return { ok: "Group restored." };
}
