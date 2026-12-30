// Pure helpers for the Group page. No clock reads unless `now` is passed in.
// Relative import so Vitest (which has no "@/" alias) can load this file.
import { todaySydney, weekStart } from "../../../lib/dates";

const TZ = "Australia/Sydney";

/** Sydney wall-clock hour (0–23) at an instant. */
function sydneyHour(ms: number): number {
  const h = new Intl.DateTimeFormat("en-AU", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(ms);
  return Number(h);
}

/**
 * The instant midnight starts on `day` ("YYYY-MM-DD") in Sydney, as an ISO string.
 * Sydney is UTC+10 or +11 (daylight saving); daylight saving never changes at midnight.
 */
export function sydneyMidnight(day: string): string {
  for (const offset of ["+11:00", "+10:00"]) {
    const ms = Date.parse(`${day}T00:00:00${offset}`);
    if (todaySydney(new Date(ms)) === day && sydneyHour(ms) === 0) return new Date(ms).toISOString();
  }
  return new Date(Date.parse(`${day}T00:00:00+10:00`)).toISOString();
}

/** When this week's posts start: Monday 00:00 Sydney time, as an ISO string. */
export function thisWeekSince(now: Date = new Date()): string {
  return sydneyMidnight(weekStart(todaySydney(now)));
}

export type Person = { id: string; display_name: string | null; role: string | null; avatar?: string | null };

/** Leaders and group leaders both show as leaders to youth. */
export function isLeaderRole(role: string | null | undefined): boolean {
  return role === "leader" || role === "group_leader";
}

/** "Josh P. (leader)", "Sam K. (you)", "Mia T." */
export function authorLabel(person: Person | undefined, meId: string): string {
  if (!person) return "Someone";
  const name = person.display_name ?? "Someone";
  if (person.id === meId) return `${name} (you)`;
  if (isLeaderRole(person.role)) return `${name} (leader)`;
  return name;
}

/** Replies grouped by post, oldest first within each post. Hidden replies are left out. */
export function groupReplies<R extends { post_id: string; created_at: string; hidden_at?: string | null }>(
  replies: R[],
): Map<string, R[]> {
  const out = new Map<string, R[]>();
  const sorted = [...replies].filter((r) => !r.hidden_at).sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const r of sorted) {
    const list = out.get(r.post_id);
    if (list) list.push(r);
    else out.set(r.post_id, [r]);
  }
  return out;
}

/**
 * "Praying: Mia T., Josh P., You" or "Be the first to pray". Names only, never a number.
 * Other people are sorted by name; "You" comes last.
 */
export function prayingLine(memberIds: string[], names: Map<string, string>, meId: string): string {
  const unique = [...new Set(memberIds)];
  const me = unique.includes(meId);
  const others = unique
    .filter((id) => id !== meId)
    .map((id) => names.get(id))
    .filter((n): n is string => !!n)
    .sort((a, b) => a.localeCompare(b));
  const all = me ? [...others, "You"] : others;
  return all.length ? `Praying: ${all.join(", ")}` : "Be the first to pray";
}

/** The days that have a reflection (a row from the query), as a set. A presence marker only: never counted. */
export function daysWithReflections(rows: { day: string | null }[] | null | undefined): Set<string> {
  return new Set((rows ?? []).map((r) => r.day).filter((d): d is string => !!d));
}

/** "Josh P.", "Josh P. and Priya S.", "A, B and C" */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}
