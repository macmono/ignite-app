// Pure helpers for the leader Reports and Home screens (no database, no clock).

export type TargetType = "post" | "reply" | "prayer";
export type Reason = "unkind" | "spam" | "worried";
export type Decision = "restored" | "removed" | "closed" | "passed";

export type OpenReport = {
  target_type: TargetType;
  target_id: string;
  target_author_id: string | null;
  target_author_name: string | null;
  target_snapshot: string | null;
  reason: Reason;
  reporter_name: string | null;
  created_at: string;
};

/** Every open report on one post, reply or prayer request, as one card. */
export type ReportItem = {
  key: string;
  targetType: TargetType;
  targetId: string;
  authorId: string | null;
  authorName: string;
  snapshot: string;
  count: number;
  concern: boolean;
  reasons: string[];
  reporters: string[];
  firstAt: string;
};

export const REASON_LABEL: Record<Reason, string> = {
  unkind: "Unkind or bullying",
  spam: "Spam or not appropriate",
  worried: "Worried about this person",
};

export const KIND_LABEL: Record<TargetType, string> = {
  post: "Post",
  reply: "Reply",
  prayer: "Prayer request",
};

export const DECISION_LABEL: Record<Decision, string> = {
  restored: "Restored",
  removed: "Removed",
  closed: "Concern recorded and closed",
  passed: "Passed to another leader",
};

/** The escalation steps for a welfare concern. The label is what's kept in the record. */
export const CONCERN_STEPS = [
  { key: "talk", label: "Talk with them in person this week, with another leader nearby" },
  { key: "lead", label: "Tell the safeguarding lead today" },
  { key: "danger", label: "If anyone is in immediate danger: call 000, then the safeguarding lead" },
  { key: "parent", label: "Agree with the safeguarding lead whether to contact a parent or carer" },
] as const;
export type StepKey = (typeof CONCERN_STEPS)[number]["key"];

const unique = (xs: string[]) => Array.from(new Set(xs));

/**
 * Groups open reports by the item they're about: one card per item, however many
 * times it was reported. Welfare concerns come first, then the longest waiting.
 */
export function groupReports(rows: OpenReport[]): ReportItem[] {
  const byTarget = new Map<string, OpenReport[]>();
  for (const r of rows) {
    const key = `${r.target_type}:${r.target_id}`;
    const list = byTarget.get(key);
    if (list) list.push(r);
    else byTarget.set(key, [r]);
  }

  const items: ReportItem[] = [];
  for (const [key, list] of byTarget) {
    const sorted = [...list].sort((a, b) => a.created_at.localeCompare(b.created_at));
    const first = sorted[0];
    items.push({
      key,
      targetType: first.target_type,
      targetId: first.target_id,
      authorId: first.target_author_id,
      authorName: first.target_author_name ?? "A deleted account",
      snapshot: first.target_snapshot ?? "",
      count: sorted.length,
      concern: sorted.some((r) => r.reason === "worried"),
      reasons: unique(sorted.map((r) => REASON_LABEL[r.reason])),
      reporters: unique(sorted.map((r) => r.reporter_name ?? "A deleted account")),
      firstAt: first.created_at,
    });
  }

  return items.sort((a, b) => Number(b.concern) - Number(a.concern) || a.firstAt.localeCompare(b.firstAt));
}

/** "Urgent welfare concerns" and "Reports to review", counted per item. */
export function countReportItems(rows: OpenReport[]): { concerns: number; others: number } {
  const items = groupReports(rows);
  const concerns = items.filter((i) => i.concern).length;
  return { concerns, others: items.length - concerns };
}

export function reportTag(item: Pick<ReportItem, "concern" | "count">): string {
  if (item.concern) return "Urgent concern";
  return item.count > 1 ? `Reported ${item.count} times` : "Reported";
}

export type DecidedReport = {
  target_type: TargetType;
  target_id: string;
  target_author_name: string | null;
  target_snapshot: string | null;
  decision: Decision;
  decided_at: string;
  decider: string | null;
};

export type DecidedItem = {
  key: string;
  kind: string;
  authorName: string;
  snapshot: string;
  decision: string;
  decider: string;
  decidedAt: string;
  count: number;
};

/** One line per decision (all the reports on an item decided together), newest first. */
export function groupDecided(rows: DecidedReport[]): DecidedItem[] {
  const map = new Map<string, DecidedItem>();
  for (const r of rows) {
    const key = `${r.target_type}:${r.target_id}:${r.decision}:${r.decided_at}`;
    const found = map.get(key);
    if (found) {
      found.count += 1;
      continue;
    }
    map.set(key, {
      key,
      kind: KIND_LABEL[r.target_type],
      authorName: r.target_author_name ?? "A deleted account",
      snapshot: r.target_snapshot ?? "",
      decision: DECISION_LABEL[r.decision],
      decider: r.decider ?? "A leader",
      decidedAt: r.decided_at,
      count: 1,
    });
  }
  return [...map.values()].sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));
}

/** The date `n` whole months before a "YYYY-MM-DD" date (clamped to the month's last day). */
export function monthsBefore(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const total = y * 12 + (m - 1) - n;
  const ty = Math.floor(total / 12);
  const tm = total - ty * 12;
  const last = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

/** Youth whose latest signed consent form is older than 11 months (due soon or lapsed). */
export function countConsentDue(consents: { member_id: string; received_on: string }[], youthIds: string[], today: string): number {
  const latest = new Map<string, string>();
  for (const c of consents) {
    const prev = latest.get(c.member_id);
    if (!prev || c.received_on > prev) latest.set(c.member_id, c.received_on);
  }
  const cutoff = monthsBefore(today, 11);
  return youthIds.filter((id) => {
    const on = latest.get(id);
    return on !== undefined && on < cutoff;
  }).length;
}

/** "30 Dec, 7:42 pm" in Sydney time. */
export function whenShort(iso: string): string {
  return new Date(iso).toLocaleString("en-AU", {
    timeZone: "Australia/Sydney",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
