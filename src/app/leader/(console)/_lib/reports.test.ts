import { describe, expect, it } from "vitest";
import { describeAction, describeActor } from "./action-log";
import {
  countConsentDue,
  countReportItems,
  dayHeading,
  decisionSentence,
  frequentReporters,
  groupByDay,
  groupDecided,
  timeShort,
  groupReports,
  monthsBefore,
  reportTag,
  type OpenReport,
  type RecentReport,
} from "./reports";

const r = (over: Partial<OpenReport>): OpenReport => ({
  target_type: "post",
  target_id: "a",
  target_author_id: "author",
  target_author_name: "Sam T.",
  target_snapshot: "hello",
  reason: "unkind",
  reporter_name: "Liam K.",
  created_at: "2026-12-30T01:00:00Z",
  ...over,
});

describe("groupReports", () => {
  it("makes one card per item and counts the reports on it", () => {
    const items = groupReports([
      r({ reporter_name: "Liam K." }),
      r({ reporter_name: "Grace W.", reason: "spam", created_at: "2026-12-30T02:00:00Z" }),
      r({ reporter_name: "Liam K.", created_at: "2026-12-30T03:00:00Z" }),
      r({ target_type: "reply", target_id: "a" }),
    ]);
    expect(items).toHaveLength(2);
    const post = items.find((i) => i.targetType === "post")!;
    expect(post.count).toBe(3);
    expect(post.reasons).toEqual(["Unkind or bullying", "Spam or not appropriate"]);
    expect(post.reporters).toEqual(["Liam K.", "Grace W."]);
    expect(reportTag(post)).toBe("Reported 3 times");
    expect(reportTag(items.find((i) => i.targetType === "reply")!)).toBe("Reported");
  });

  it("puts welfare concerns first, then the longest waiting", () => {
    const items = groupReports([
      r({ target_id: "new", created_at: "2026-12-30T05:00:00Z" }),
      r({ target_id: "old", created_at: "2026-12-29T05:00:00Z" }),
      r({ target_id: "worry", reason: "worried", created_at: "2026-12-30T09:00:00Z" }),
    ]);
    expect(items.map((i) => i.targetId)).toEqual(["worry", "old", "new"]);
    expect(items[0].concern).toBe(true);
    expect(reportTag(items[0])).toBe("Urgent concern");
  });

  it("names deleted accounts plainly", () => {
    const [item] = groupReports([r({ target_author_name: null, reporter_name: null })]);
    expect(item.authorName).toBe("A deleted account");
    expect(item.reporters).toEqual(["A deleted account"]);
  });

  it("counts items, not reports, for Home", () => {
    expect(
      countReportItems([
        r({ target_id: "a" }),
        r({ target_id: "a" }),
        r({ target_id: "b", reason: "worried" }),
        r({ target_id: "b" }),
        r({ target_id: "c", reason: "spam" }),
      ]),
    ).toEqual({ concerns: 1, others: 2 });
  });
});

describe("passed to another leader", () => {
  it("shows who passed it and keeps it open", () => {
    const [item] = groupReports([
      r({ passed_at: "2026-12-30T04:00:00Z", passer: "Josh M." }),
      r({ created_at: "2026-12-30T05:00:00Z" }), // a newer report, not passed yet
    ]);
    expect(item.passedBy).toBe("Josh M.");
    expect(item.passedAt).toBe("2026-12-30T04:00:00Z");
    expect(item.count).toBe(2);
  });

  it("uses the latest pass and copes with a deleted leader", () => {
    const [item] = groupReports([
      r({ passed_at: "2026-12-30T04:00:00Z", passer: "Josh M." }),
      r({ passed_at: "2026-12-30T06:00:00Z", passer: null }),
    ]);
    expect(item.passedBy).toBe("A leader");
    expect(item.passedAt).toBe("2026-12-30T06:00:00Z");
  });

  it("is empty when nobody has passed it", () => {
    const [item] = groupReports([r({})]);
    expect(item.passedBy).toBeNull();
    expect(item.passedAt).toBeNull();
  });
});

describe("frequentReporters", () => {
  const rep = (over: Partial<RecentReport>): RecentReport => ({
    reporter_id: "liam",
    reporter_name: "Liam K.",
    reason: "unkind",
    created_at: "2026-12-30T01:00:00Z", // 30 Dec, 12 pm in Sydney
    ...over,
  });

  it("names someone with 3 or more hiding reports since the given day", () => {
    const out = frequentReporters(
      [
        rep({}),
        rep({ reason: "spam" }),
        rep({ created_at: "2026-12-28T14:00:00Z" }), // 29 Dec, 1 am in Sydney
        rep({ reporter_id: "grace", reporter_name: "Grace W." }),
        rep({ reporter_id: "grace", reporter_name: "Grace W." }),
      ],
      "2026-12-29",
    );
    expect(out).toEqual([{ reporterId: "liam", name: "Liam K.", count: 3 }]);
  });

  it("doesn't count welfare concerns, older reports or deleted accounts", () => {
    const out = frequentReporters(
      [
        rep({}),
        rep({}),
        rep({ reason: "worried" }),
        rep({ created_at: "2026-12-28T12:59:00Z" }), // 28 Dec, 11:59 pm in Sydney
        rep({ reporter_id: null }),
        rep({ reporter_id: null }),
        rep({ reporter_id: null }),
      ],
      "2026-12-29",
    );
    expect(out).toEqual([]);
  });

  it("counts by person, not name, and puts the most reports first", () => {
    const many = (id: string, name: string | null, n: number) => Array.from({ length: n }, () => rep({ reporter_id: id, reporter_name: name }));
    const out = frequentReporters(
      [...many("sam1", "Sam T.", 2), ...many("sam2", "Sam T.", 2), ...many("aiden", "Aiden R.", 3), ...many("mia", null, 5)],
      "2026-12-29",
    );
    expect(out).toEqual([
      { reporterId: "mia", name: "Someone", count: 5 },
      { reporterId: "aiden", name: "Aiden R.", count: 3 },
    ]);
  });
});

describe("groupDecided", () => {
  it("groups reports decided together and sorts newest first", () => {
    const base = { target_type: "post" as const, target_author_name: "Sam T.", target_snapshot: "x", decider: "Josh M." };
    const out = groupDecided([
      { ...base, target_id: "a", decision: "removed", decided_at: "2026-12-29T01:00:00Z" },
      { ...base, target_id: "a", decision: "removed", decided_at: "2026-12-29T01:00:00Z" },
      { ...base, target_id: "b", decision: "closed", decided_at: "2026-12-30T01:00:00Z", decider: null },
    ]);
    expect(out).toHaveLength(2);
    expect(out[0].decision).toBe("Concern recorded and closed");
    expect(out[0].decider).toBe("A leader");
    expect(out[1].count).toBe(2);
  });

  it("writes a short sentence and keeps the concern record", () => {
    const base = { target_snapshot: "x", decider: "Josh M." };
    const out = groupDecided([
      { ...base, target_type: "post", target_id: "a", target_author_name: "Ella T.", decision: "closed", decided_at: "2026-12-30T02:00:00Z", steps: ["Tell the safeguarding lead today"], note: " Talked after youth " },
      { ...base, target_type: "post", target_id: "a", target_author_name: "Ella T.", decision: "closed", decided_at: "2026-12-30T02:00:00Z", steps: null, note: null },
      { ...base, target_type: "reply", target_id: "b", target_author_name: "Liam N.", decision: "removed", decided_at: "2026-12-30T01:00:00Z" },
    ]);
    expect(out[0]).toMatchObject({ sentence: "Closed a welfare concern about Ella T.", concern: true, count: 2, steps: ["Tell the safeguarding lead today"], note: "Talked after youth" });
    expect(out[1]).toMatchObject({ sentence: "Removed a reply by Liam N.", concern: false, steps: [], note: "", outcome: "removed" });
  });
});

describe("decisionSentence", () => {
  it("says what happened in plain words", () => {
    expect(decisionSentence("restored", "post", "Sam K.")).toBe("Restored Sam K.’s post");
    expect(decisionSentence("removed", "reply", "Liam N.")).toBe("Removed a reply by Liam N.");
    expect(decisionSentence("removed", "prayer", null)).toBe("Removed a prayer request by a deleted account");
    expect(decisionSentence("restored", "reply", null)).toBe("Restored a reply from a deleted account");
    expect(decisionSentence("closed", "prayer", "Ella T.")).toBe("Closed a welfare concern about Ella T.");
    expect(decisionSentence("passed", "post", "Sam K.")).toBe("Passed Sam K.’s post to another leader");
  });
});

describe("decisions by day", () => {
  it("labels days in Sydney time", () => {
    expect(dayHeading("2026-12-30", "2026-12-30")).toBe("Today");
    expect(dayHeading("2026-12-29", "2026-12-30")).toBe("Yesterday");
    expect(dayHeading("2026-12-28", "2026-12-30")).toBe("Mon 28 Dec");
    expect(dayHeading("2025-12-28", "2026-01-02")).toBe("Sun 28 Dec 2025");
    expect(dayHeading("2026-12-31", "2027-01-01")).toBe("Yesterday");
  });

  it("formats the time in Sydney", () => {
    expect(timeShort("2026-12-30T08:27:00Z")).toBe("7:27 pm"); // AEDT, UTC+11
    expect(timeShort("2026-06-30T00:05:00Z")).toBe("10:05 am"); // AEST, UTC+10
  });

  it("groups newest-first decisions by Sydney day", () => {
    const item = (decidedAt: string) => ({ ...groupDecided([{ target_type: "post", target_id: decidedAt, target_author_name: "Sam K.", target_snapshot: "x", decision: "restored", decided_at: decidedAt, decider: "Josh M." }])[0] });
    const days = groupByDay(
      [
        item("2026-12-30T08:00:00Z"), // 7 pm 30 Dec
        item("2026-12-29T14:00:00Z"), // 1 am 30 Dec in Sydney
        item("2026-12-29T12:00:00Z"), // 11 pm 29 Dec
        item("2026-12-27T01:00:00Z"),
      ],
      "2026-12-30",
    );
    expect(days.map((d) => [d.heading, d.items.length])).toEqual([
      ["Today", 2],
      ["Yesterday", 1],
      ["Sun 27 Dec", 1],
    ]);
  });
});

describe("consent due", () => {
  it("works out 11 months before, clamping short months", () => {
    expect(monthsBefore("2026-12-30", 11)).toBe("2026-01-30");
    expect(monthsBefore("2027-01-31", 11)).toBe("2026-02-28");
    expect(monthsBefore("2026-03-15", 3)).toBe("2025-12-15");
  });

  it("counts youth whose latest form is older than 11 months", () => {
    const consents = [
      { member_id: "old", received_on: "2025-11-01" },
      { member_id: "renewed", received_on: "2025-06-01" },
      { member_id: "renewed", received_on: "2026-12-01" },
      { member_id: "fresh", received_on: "2026-06-01" },
    ];
    expect(countConsentDue(consents, ["old", "renewed", "fresh", "none"], "2026-12-30")).toBe(1);
  });
});

describe("action log wording", () => {
  it("maps codes to plain words", () => {
    expect(describeAction({ action: "member_added", detail: "Ella T." })).toBe("added Ella T.");
    expect(describeAction({ action: "code_issued", detail: "Ella T." })).toBe("gave a join code to Ella T.");
    expect(describeAction({ action: "reset_code_issued", detail: "Sam T." })).toBe("gave a passcode reset code to Sam T.");
    expect(describeAction({ action: "joined", detail: "with a one-time code" })).toBe("joined with a one-time code");
    expect(describeAction({ action: "passcode_reset", detail: "with a reset code" })).toBe("reset their passcode with a reset code");
    expect(describeAction({ action: "account_deleted", detail: "and its data" })).toBe("deleted their account and its data");
    expect(describeAction({ action: "report_restored", detail: "about Sam T." })).toBe("restored a reported item about Sam T.");
    expect(describeAction({ action: "report_removed", detail: "about Sam T." })).toBe("removed a reported item about Sam T.");
    expect(describeAction({ action: "report_closed", detail: "about Sam T." })).toBe("recorded and closed a welfare concern about Sam T.");
    expect(describeAction({ action: "report_passed", detail: "about Josh M." })).toBe("passed a report about Josh M. to another leader");
    expect(describeAction({ action: "prayer_approved", detail: "Grace W." })).toBe("approved a prayer request from Grace W. for all of Ignite");
    expect(describeAction({ action: "prayer_kept_to_group", detail: "Grace W." })).toBe("kept a prayer request from Grace W. to their group");
    expect(describeAction({ action: "plan_changed", detail: "Monday: John 1:1-5" })).toBe("changed the plan: Monday: John 1:1-5");
    expect(describeAction({ action: "leader_added", detail: "Priya S." })).toBe("added Priya S. as a leader");
  });

  it("copes with missing details and unknown codes", () => {
    expect(describeAction({ action: "report_removed", detail: null })).toBe("removed a reported item");
    expect(describeAction({ action: "plan_changed", detail: null })).toBe("changed the plan");
    expect(describeAction({ action: "something_new", detail: "x" })).toBe("something new: x");
    expect(describeActor({ actor_name: null })).toBe("Ignite");
  });
});
