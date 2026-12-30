// Pure rules for the leader Prayer screen (no server or browser APIs, so they're unit-tested).
import { z } from "zod";

export const REPLY_MAX = 300;

const replyBody = z
  .string()
  .trim()
  .min(1, { error: "Write a reply first." })
  .max(REPLY_MAX, { error: `Keep replies to ${REPLY_MAX} characters.` });

export const replySchema = z.object({ prayerId: z.uuid(), body: replyBody });
export const editReplySchema = z.object({ id: z.uuid(), body: replyBody });
export const idSchema = z.uuid();

export type Audience = "group" | "leaders" | "all";
export type PrayerStatus = "waiting" | "active" | "answered" | "archived";

/** Who the young person shared it with, from a leader's point of view. */
export function audienceText(audience: Audience): string {
  if (audience === "all") return "All of Ignite";
  if (audience === "leaders") return "Leaders only";
  return "Their group";
}

/** The only status worth a label: open requests get none, so the screen stays calm. */
export function statusLabel(status: PrayerStatus): string | null {
  return status === "answered" ? "Answered" : null;
}

/** "Praying: Mia T., You". Names only, never a number. */
export function prayingText(names: string[], me: boolean): string {
  const shown = [...[...names].sort((a, b) => a.localeCompare(b)), ...(me ? ["You"] : [])];
  return shown.length ? `Praying: ${shown.join(", ")}` : "Nobody has tapped Praying yet";
}

export const ALL_GROUPS = "all";

export type GroupOption ={ id: string; name: string; sort?: number; archived_at?: string | null };

/**
 * Chips for the group filter: "All", then each group in its usual order. Archived groups
 * are left out when the row says so (the filter works the same without that column).
 */
export function groupChips(groups: GroupOption[]): { value: string; label: string }[] {
  const live = groups
    .filter((g) => !g.archived_at)
    .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || a.name.localeCompare(b.name));
  return [{ value: ALL_GROUPS, label: "All" }, ...live.map((g) => ({ value: g.id, label: g.name }))];
}

export function filterByGroup<T extends { groupId: string }>(items: T[], group: string): T[] {
  return group === ALL_GROUPS ? items : items.filter((i) => i.groupId === group);
}

/** A leader may change or delete a reply only if they wrote it (the database checks too). */
export function isOwnReply(reply: { authorId: string }, myMemberId: string): boolean {
  return reply.authorId === myMemberId;
}
