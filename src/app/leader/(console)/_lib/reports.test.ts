import { describe, expect, it } from "vitest";
import { describeAction, describeActor } from "./action-log";
import {
  countConsentDue,
  countReportItems,
  groupDecided,
  groupReports,
  monthsBefore,
  reportTag,
  type OpenReport,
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
