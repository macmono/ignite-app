// Turns audit_log codes into plain words for the leader Home "Action log".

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
