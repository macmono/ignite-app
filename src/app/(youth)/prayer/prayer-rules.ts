// Pure rules and schemas for Prayer (no server or browser APIs, so they're unit-tested).
import { z } from "zod";

export const AUDIENCES = ["group", "leaders", "all"] as const;
export type Audience = (typeof AUDIENCES)[number];
export type PrayerStatus = "waiting" | "active" | "answered" | "archived";

export const PRAYER_MAX = 400;

export const askSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, { error: "Write what you’d like prayer for." })
    .max(PRAYER_MAX, { error: `Keep it to ${PRAYER_MAX} characters or fewer.` }),
  audience: z.enum(AUDIENCES, { error: "Choose who can see it." }),
});

export const idSchema = z.uuid();

export const statusChangeSchema = z.object({
  id: z.uuid(),
  to: z.enum(["answered", "archived", "active"]),
});

export const AUDIENCE_OPTIONS: { value: Audience; label: string }[] = [
  { value: "group", label: "My group" },
  { value: "leaders", label: "Leaders only" },
  { value: "all", label: "All Ignite" },
];

/** Who will see it, said before posting. */
export function audienceNote(audience: Audience, groupName: string): string {
  if (audience === "all") return "A leader checks it first, then the whole youth group can see it.";
  if (audience === "leaders") return "Seen by all youth leaders, never just one. Their replies are seen by you and the leaders.";
  return `Seen by your ${groupName} group and its leaders.`;
}

/** The label on a card: where it's shared, or that it's still waiting for a leader. */
export function audienceLabel(audience: Audience, status: PrayerStatus): string {
  if (status === "waiting") return "Waiting for a leader to check";
  return AUDIENCE_OPTIONS.find((o) => o.value === audience)?.label ?? "My group";
}

/**
 * "Praying: Mia T., You". Names only, never a number. People the reader isn't
 * allowed to see by name (other groups, on All Ignite requests) are mentioned without a count.
 */
export function prayingLine(names: string[], me: boolean, others: boolean, own = false): string {
  const shown = [...names, ...(me ? ["You"] : [])];
  if (!shown.length && !others) return own ? "Nobody has tapped Praying yet" : "Be the first to pray";
  if (!shown.length) return "Praying: friends from other groups";
  return `Praying: ${shown.join(", ")}${others ? ", and friends from other groups" : ""}`;
}

export const NOTE_TINTS = ["butter", "peach", "rose", "sage"] as const;
export type NoteTint = (typeof NOTE_TINTS)[number];
const NOTE_TILTS = [-0.8, 0.6, -0.4, 0.9] as const;

/** A sticky note's colour and tilt, worked out from the request id so it never changes between visits. */
export function noteLook(id: string): { tint: NoteTint; tilt: number } {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return { tint: NOTE_TINTS[h % NOTE_TINTS.length], tilt: NOTE_TILTS[(h >>> 4) % NOTE_TILTS.length] };
}

export const WALL_FILTERS = [
  { value: "everything", label: "Everything" },
  { value: "group", label: "My group" },
  { value: "ignite", label: "All Ignite" },
  { value: "mine", label: "Mine" },
] as const;
/** Group leaders also get "Leaders only": requests from any group, for all youth leaders. */
export const GROUP_LEADER_FILTERS = [
  WALL_FILTERS[0],
  { value: "leaders", label: "Leaders only" },
  ...WALL_FILTERS.slice(1),
] as const;
export type WallFilter = (typeof GROUP_LEADER_FILTERS)[number]["value"];

export function matchesFilter(filter: WallFilter, item: { audience: Audience; mine: boolean }): boolean {
  if (filter === "everything") return true;
  if (filter === "leaders") return item.audience === "leaders";
  if (filter === "mine") return item.mine;
  if (filter === "ignite") return item.audience === "all";
  return item.audience === "group";
}

/**
 * Status changes a young person may make to their own request. A waiting request
 * can't be archived and put back (that would skip the leader's check), and only a
 * leader approves.
 */
export function canChangeStatus(from: PrayerStatus, to: "answered" | "archived" | "active"): boolean {
  if (to === "answered") return from === "active";
  if (to === "archived") return from === "active" || from === "answered";
  return from === "answered" || from === "archived";
}
