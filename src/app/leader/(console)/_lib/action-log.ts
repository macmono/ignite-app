// Turns audit_log codes into plain words for the leader Action log (Home and /leader/log).

export type AuditRow = { action: string; detail: string | null; actor_name: string | null };

const strip = (detail: string | null) => (detail ?? "").trim();
/** decide_reports logs "about Sam T."; fall back gracefully when it's missing. */
const about = (detail: string | null) => {
  const d = strip(detail);
  return d ? ` ${d.startsWith("about ") ? d : `about ${d}`}` : "";
};
const name = (detail: string | null, fallback: string) => strip(detail) || fallback;

const WORDS: Record<string, (detail: string | null) => string> = {
  member_added: (d) => `added ${name(d, "a member")}`,
  leader_added: (d) => `added ${name(d, "a leader")} as a leader`,
  code_issued: (d) => `gave a join code to ${name(d, "a member")}`,
  reset_code_issued: (d) => `gave a passcode reset code to ${name(d, "a member")}`,
  joined: () => "joined with a one-time code",
  passcode_reset: () => "reset their passcode with a reset code",
  account_deleted: () => "deleted their account and its data",
  report_restored: (d) => `restored a reported item${about(d)}`,
  report_removed: (d) => `removed a reported item${about(d)}`,
  report_closed: (d) => `recorded and closed a welfare concern${about(d)}`,
  report_passed: (d) => `passed a report${about(d)} to another leader`,
  prayer_approved: (d) => `approved a prayer request from ${name(d, "a member")} for all of Ignite`,
  prayer_kept_to_group: (d) => `kept a prayer request from ${name(d, "a member")} to their group`,
  prayer_reply_edited: (d) => (strip(d) ? `changed a prayer reply ${strip(d)}` : "changed a prayer reply"),
  prayer_reply_deleted: (d) => (strip(d) ? `deleted a prayer reply ${strip(d)}` : "deleted a prayer reply"),
  group_created: (d) => `created the group ${name(d, "a group")}`,
  group_renamed: (d) => (strip(d) ? `renamed a group: ${strip(d)}` : "renamed a group"),
  group_leaders_set: (d) => (strip(d) ? `changed group leaders (${strip(d)})` : "changed a group’s leaders"),
  member_moved: (d) => (strip(d) ? `moved ${strip(d)}` : "moved someone to another group"),
  group_retired: (d) => `retired the group ${name(d, "a group")}`,
  group_restored: (d) => `brought back the group ${name(d, "a group")}`,
  cleared_the_join_lock: (d) => (strip(d) ? `cleared the Join lock (${strip(d)})` : "cleared the Join lock"),
  plan_changed: (d) => (strip(d) ? `changed the plan: ${strip(d)}` : "changed the plan"),
};

/** What happened, in plain words, without the person ("gave a join code to Sam T."). */
export function describeAction(row: Pick<AuditRow, "action" | "detail">): string {
  const words = WORDS[row.action];
  if (words) return words(row.detail);
  const fallback = row.action.replace(/_/g, " ");
  return strip(row.detail) ? `${fallback}: ${strip(row.detail)}` : fallback;
}

/** Who did it: a deleted account keeps its name in the log; the system has none. */
export function describeActor(row: Pick<AuditRow, "actor_name">): string {
  return row.actor_name ?? "Ignite";
}

// ---- Categories, for the filter chips on /leader/log ----

export type LogCategory = "reports" | "members" | "prayer" | "plan" | "groups" | "other";

type CategoryRule = { label: string; actions: readonly string[]; prefixes: readonly string[] };

/**
 * Which action codes belong to which filter chip. Exact codes first, then prefixes, so new codes
 * from the same feature ("group_renamed", "prayer_reply_edited") are filtered before they get words.
 * "Other" is everything that matches none of these.
 */
export const LOG_CATEGORIES: Record<Exclude<LogCategory, "other">, CategoryRule> = {
  reports: {
    label: "Reports",
    actions: ["report_restored", "report_removed", "report_closed", "report_passed"],
    prefixes: ["report_"],
  },
  members: {
    label: "Members & codes",
    actions: [
      "member_added",
      "leader_added",
      "code_issued",
      "reset_code_issued",
      "joined",
      "passcode_reset",
      "account_deleted",
      "cleared_the_join_lock",
    ],
    prefixes: [],
  },
  prayer: { label: "Prayer", actions: ["prayer_approved", "prayer_kept_to_group"], prefixes: ["prayer_"] },
  plan: { label: "Plan", actions: ["plan_changed"], prefixes: ["plan_"] },
  groups: { label: "Groups", actions: ["member_moved"], prefixes: ["group_"] },
};

/** Chip order and labels, "All" first (undefined = no filter). */
export const LOG_FILTERS: { key: LogCategory | undefined; label: string }[] = [
  { key: undefined, label: "All" },
  { key: "reports", label: LOG_CATEGORIES.reports.label },
  { key: "members", label: LOG_CATEGORIES.members.label },
  { key: "prayer", label: LOG_CATEGORIES.prayer.label },
  { key: "plan", label: LOG_CATEGORIES.plan.label },
  { key: "groups", label: LOG_CATEGORIES.groups.label },
  { key: "other", label: "Other" },
];

const NAMED = Object.entries(LOG_CATEGORIES) as [Exclude<LogCategory, "other">, CategoryRule][];

/** The filter chip an action code belongs to. */
export function categoryOf(action: string): LogCategory {
  for (const [key, rule] of NAMED) if (rule.actions.includes(action)) return key;
  for (const [key, rule] of NAMED) if (rule.prefixes.some((p) => action.startsWith(p))) return key;
  return "other";
}

/** Reads ?cat= safely: anything unknown means "All". */
export function parseCategory(value: unknown): LogCategory | undefined {
  return typeof value === "string" && (value === "other" || Object.hasOwn(LOG_CATEGORIES, value)) ? (value as LogCategory) : undefined;
}

/** Every exact code and prefix with a named category (for the "Other" filter, which excludes them all). */
export function namedCodes(): { actions: string[]; prefixes: string[] } {
  return {
    actions: NAMED.flatMap(([, r]) => r.actions),
    prefixes: NAMED.flatMap(([, r]) => r.prefixes),
  };
}

/** Escapes LIKE wildcards so a prefix or search term matches literally. */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (c) => `\\${c}`);
}

/**
 * Tidies the log search box: letters, numbers, spaces and a little punctuation only (names like
 * "Sam O’Neil", "Mary-Jo T."), at most 60 characters. Other characters become spaces, so nothing
 * typed can change the shape of the database filter.
 */
export function cleanSearch(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[^\p{L}\p{N} .'’-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60)
    .trim();
}

/** Reads ?page= (1-based); anything odd means page 1. */
export function parsePage(value: unknown): number {
  const n = typeof value === "string" && /^\d{1,4}$/.test(value) ? Number(value) : 1;
  return n >= 1 ? n : 1;
}
