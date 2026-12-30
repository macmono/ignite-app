"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireLeader } from "@/lib/auth";
import { generateCode, hashCode } from "@/lib/codes";
import { env } from "@/lib/env";
import { supabaseServer } from "@/lib/supabase/server";
import { addMemberSchema, firstError } from "@/lib/validation";

export type IssuedCode = { kind: "join" | "reset"; name: string; code: string; expires: string };
export type AddMemberState = { error?: string; issued?: IssuedCode; values?: Record<string, string> };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "short", year: "numeric" });

async function issue(memberId: string, name: string, purpose: "join" | "reset"): Promise<IssuedCode> {
  const supabase = await supabaseServer();
  const code = generateCode();
  const { data: expires, error } = await supabase.rpc("create_member_code", {
    p_member: memberId,
    p_code_hash: hashCode(code, env().CODE_PEPPER),
    p_purpose: purpose,
  });
  if (error || !expires) throw new Error(error?.message ?? "Couldn’t create a code");
  return { kind: purpose, name, code, expires: fmt(expires as string) };
}

export async function addMember(_prev: AddMemberState, formData: FormData): Promise<AddMemberState> {
  await requireLeader();
  const values = Object.fromEntries(
    ["name", "groupId", "ageBand", "consentOn"].map((k) => [k, String(formData.get(k) ?? "")]),
  );
  const parsed = addMemberSchema.safeParse({ ...values, formFiled: formData.get("formFiled") ?? undefined });
  if (!parsed.success) return { error: firstError(parsed.error), values };

  const supabase = await supabaseServer();
  const { name, groupId, ageBand, consentOn } = parsed.data;
  const { data: memberId, error } = await supabase.rpc("add_member", {
    p_first_name: name.firstName,
    p_last_initial: name.lastInitial,
    p_group: groupId,
    p_age: ageBand,
    p_consent_on: consentOn,
  });
  if (error || !memberId) {
    const msg = error?.message.includes("Consent date")
      ? "The consent date must be within the last 12 months, and not in the future."
      : "Couldn’t add this member. Try again.";
    return { error: msg, values };
  }

  const issued = await issue(memberId as string, `${name.firstName} ${name.lastInitial}.`, "join");
  refresh();
  return { issued };
}

const memberIdSchema = z.uuid();

/** A new join code (old one stops working) or a passcode reset code. */
export async function issueCode(memberId: string, purpose: "join" | "reset"): Promise<IssuedCode | { error: string }> {
  await requireLeader();
  const id = memberIdSchema.safeParse(memberId);
  if (!id.success || (purpose !== "join" && purpose !== "reset")) return { error: "Not a valid member." };

  const supabase = await supabaseServer();
  const { data: m } = await supabase.from("members").select("display_name").eq("id", id.data).single();
  if (!m) return { error: "Not a valid member." };
  try {
    const issued = await issue(id.data, m.display_name ?? "this member", purpose);
    refresh();
    return issued;
  } catch {
    return { error: purpose === "join" ? "They’ve already joined: give a passcode reset code instead." : "They haven’t joined yet: give a join code instead." };
  }
}
