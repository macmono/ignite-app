// Pure helpers for the leader Reports and Home screens (no database, no clock).

// Relative path so Vitest (no "@/" alias) can load this file.
import { addDays, todaySydney } from "../../../../lib/dates";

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
  /** Set when the author leader passed it on; it stays open for another leader. */
  passed_at?: string | null;
  /** The name of the leader who passed it on (null if their account was deleted). */
  passer?: string | null;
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
  /** Who passed it to another leader, or null if nobody has. */
  passedBy: string | null;
  passedAt: string | null;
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
    const passed = sorted
      .filter((r) => r.passed_at)
      .sort((a, b) => b.passed_at!.localeCompare(a.passed_at!))[0];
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
      passedBy: passed ? (passed.passer ?? "A leader") : null,
      passedAt: passed?.passed_at ?? null,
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

/** A report for counting who has reported a lot lately (open or decided). */
export type RecentReport = {
  reporter_id: string | null;
  reporter_name: string | null;
  reason: Reason;
  created_at: string;
};

export type FrequentReporter = { reporterId: string; name: string; count: number };

/** How many hiding reports from one person, since `sinceDay`, earn a warning on Home. */
export const FREQUENT_REPORTS = 3;

/**
 * People who have made `min` or more reports that hide something (unkind or spam)
 * on or after `sinceDay` ("YYYY-MM-DD", Sydney time). One report hides a post at once,
 * so one person reporting a lot could hide a whole group's posts: leaders should know.
 * Welfare concerns ("worried") don't hide anything and aren't counted.
 * Most reports first.
 */
export function frequentReporters(rows: RecentReport[], sinceDay: string, min = FREQUENT_REPORTS): FrequentReporter[] {
  const byPerson = new Map<string, FrequentReporter>();
  for (const r of rows) {
    if (r.reason === "worried" || !r.reporter_id) continue;
    if (todaySydney(new Date(r.created_at)) < sinceDay) continue;
    const found = byPerson.get(r.reporter_id);
    if (found) found.count += 1;
    else byPerson.set(r.reporter_id, { reporterId: r.reporter_id, name: r.reporter_name ?? "Someone", count: 1 });
  }
  return [...byPerson.values()]
    .filter((p) => p.count >= min)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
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
  /** Escalation steps recorded when a welfare concern was closed (their labels). */
  steps?: string[] | null;
  /** The leader's note kept with a closed welfare concern. */
  note?: string | null;
};

export type DecidedItem = {
  key: string;
  kind: string;
  authorName: string;
  snapshot: string;
  /** The decision as a label ("Restored"). */
  decision: string;
  /** The raw decision, for picking an icon and style. */
  outcome: Decision;
  /** A short plain sentence: "Restored Sam K.’s post". */
  sentence: string;
  /** A closed welfare concern (shown with the alert style and its record). */
  concern: boolean;
  steps: string[];
  note: string;
  decider: string;
  decidedAt: string;
  count: number;
};

const KIND_WORD: Record<TargetType, string> = { post: "post", reply: "reply", prayer: "prayer request" };

/**
 * One short sentence for a decision: "Restored Sam K.’s post", "Removed a reply by Liam N.",
 * "Closed a welfare concern about Ella T.", "Passed Sam K.’s post to another leader".
 * `authorName` is null when the author's account has been deleted.
 */
export function decisionSentence(decision: Decision, targetType: TargetType, authorName: string | null): string {
  const kind = KIND_WORD[targetType];
  const theirs = authorName ? `${authorName}’s ${kind}` : `a ${kind} from a deleted account`;
  switch (decision) {
    case "restored":
      return `Restored ${theirs}`;
    case "removed":
      return `Removed a ${kind} by ${authorName ?? "a deleted account"}`;
    case "closed":
      return `Closed a welfare concern about ${authorName ?? "a deleted account"}`;
    case "passed":
      return `Passed ${theirs} to another leader`;
  }
}

/** One line per decision (all the reports on an item decided together), newest first. */
export function groupDecided(rows: DecidedReport[]): DecidedItem[] {
  const map = new Map<string, DecidedItem>();
  for (const r of rows) {
    const key = `${r.target_type}:${r.target_id}:${r.decision}:${r.decided_at}`;
    const found = map.get(key);
    if (found) {
      found.count += 1;
      if (!found.steps.length && r.steps?.length) found.steps = [...r.steps];
      if (!found.note && r.note?.trim()) found.note = r.note.trim();
      continue;
    }
    map.set(key, {
      key,
      kind: KIND_LABEL[r.target_type],
      authorName: r.target_author_name ?? "A deleted account",
      snapshot: r.target_snapshot ?? "",
      decision: DECISION_LABEL[r.decision],
      outcome: r.decision,
      sentence: decisionSentence(r.decision, r.target_type, r.target_author_name),
      concern: r.decision === "closed",
      steps: r.steps ? [...r.steps] : [],
      note: r.note?.trim() ?? "",
      decider: r.decider ?? "A leader",
      decidedAt: r.decided_at,
      count: 1,
    });
  }
  return [...map.values()].sort((a, b) => b.decidedAt.localeCompare(a.decidedAt));
}

/** How many decisions the Reports screen shows before linking to the action log. */
export const RECENT_DECISIONS = 10;

export type DecidedDay = { day: string; heading: string; items: DecidedItem[] };

const sydneyParts = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  Object.fromEntries(
    new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", ...opts })
      .formatToParts(new Date(iso))
      .map((p) => [p.type, p.value]),
  );

/** "7:27 pm" in Sydney time. */
export function timeShort(iso: string): string {
  const p = sydneyParts(iso, { hour: "numeric", minute: "2-digit", hour12: true });
  return `${p.hour}:${p.minute} ${String(p.dayPeriod ?? "").toLowerCase()}`.trim();
}

/** "Today", "Yesterday" or "Mon 28 Dec" for a "YYYY-MM-DD" date, given today's date in Sydney. */
export function dayHeading(day: string, today: string): string {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  const d = new Date(`${day}T12:00:00Z`);
  const weekday = d.toLocaleDateString("en-AU", { timeZone: "UTC", weekday: "short" });
  const month = d.toLocaleDateString("en-AU", { timeZone: "UTC", month: "short" });
  const year = day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${day.slice(0, 4)}`;
  return `${weekday} ${d.getUTCDate()} ${month}${year}`;
}

/** Splits decisions (newest first) into Sydney days, keeping their order. */
export function groupByDay(items: DecidedItem[], today: string): DecidedDay[] {
  const days: DecidedDay[] = [];
  for (const item of items) {
    const day = todaySydney(new Date(item.decidedAt));
    const last = days[days.length - 1];
    if (last && last.day === day) last.items.push(item);
    else days.push({ day, heading: dayHeading(day, today), items: [item] });
  }
  return days;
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
