import { describe, expect, it } from "vitest";
import {
  LOG_CATEGORIES,
  LOG_FILTERS,
  categoryOf,
  cleanSearch,
  describeAction,
  describeActor,
  escapeLike,
  namedCodes,
  parseCategory,
  parsePage,
} from "./action-log";

describe("categoryOf", () => {
  it.each([
    ["member_added", "members"],
    ["leader_added", "members"],
    ["code_issued", "members"],
    ["reset_code_issued", "members"],
    ["joined", "members"],
    ["passcode_reset", "members"],
    ["account_deleted", "members"],
    ["cleared_the_join_lock", "members"],
    ["report_restored", "reports"],
    ["report_removed", "reports"],
    ["report_closed", "reports"],
    ["report_passed", "reports"],
    ["prayer_approved", "prayer"],
    ["prayer_kept_to_group", "prayer"],
    ["plan_changed", "plan"],
  ])("files %s under %s", (action, cat) => {
    expect(categoryOf(action)).toBe(cat);
  });

  it("files new codes by prefix before they have words", () => {
    expect(categoryOf("group_created")).toBe("groups");
    expect(categoryOf("group_renamed")).toBe("groups");
    expect(categoryOf("member_moved")).toBe("groups");
    expect(categoryOf("prayer_reply_edited")).toBe("prayer");
    expect(categoryOf("prayer_reply_deleted")).toBe("prayer");
    expect(categoryOf("report_reopened")).toBe("reports");
  });

  it("puts anything else under Other", () => {
    expect(categoryOf("something_new")).toBe("other");
    expect(categoryOf("groups")).toBe("other");
    expect(categoryOf("")).toBe("other");
  });

  it("gives every known code its own wording (no raw codes on screen)", () => {
    for (const rule of Object.values(LOG_CATEGORIES)) {
      for (const action of rule.actions.filter((a) => a !== "member_moved")) {
        expect(describeAction({ action, detail: "Sam T." })).not.toContain("_");
      }
    }
  });

  it("lists each named code once, and every chip", () => {
    const { actions, prefixes } = namedCodes();
    expect(new Set(actions).size).toBe(actions.length);
    expect(prefixes).toEqual(expect.arrayContaining(["report_", "prayer_", "group_"]));
    expect(LOG_FILTERS.map((f) => f.label)).toEqual(["All", "Reports", "Members & codes", "Prayer", "Plan", "Groups", "Other"]);
  });
});

describe("log inputs", () => {
  it("only accepts known categories", () => {
    expect(parseCategory("reports")).toBe("reports");
    expect(parseCategory("other")).toBe("other");
    expect(parseCategory("toString")).toBeUndefined();
    expect(parseCategory("constructor")).toBeUndefined();
    expect(parseCategory(["reports"])).toBeUndefined();
    expect(parseCategory(undefined)).toBeUndefined();
  });

  it("reads the page number safely", () => {
    expect(parsePage("3")).toBe(3);
    expect(parsePage("0")).toBe(1);
    expect(parsePage("-2")).toBe(1);
    expect(parsePage("1e9")).toBe(1);
    expect(parsePage(undefined)).toBe(1);
  });

  it("cleans the search box so it can't change the filter", () => {
    expect(cleanSearch("  Sam   T. ")).toBe("Sam T.");
    expect(cleanSearch("Mary-Jo O’Neil")).toBe("Mary-Jo O’Neil");
    expect(cleanSearch('a,b),detail.ilike.*"\\%_')).toBe("a b detail.ilike.");
    expect(cleanSearch("x".repeat(100))).toHaveLength(60);
    expect(cleanSearch(["Sam"])).toBe("");
  });

  it("escapes LIKE wildcards", () => {
    expect(escapeLike("report_")).toBe("report\\_");
    expect(escapeLike("50%\\")).toBe("50\\%\\\\");
  });
});

describe("describeActor", () => {
  it("names the system when there's no person", () => {
    expect(describeActor({ actor_name: null })).toBe("Ignite");
    expect(describeActor({ actor_name: "Jay Y." })).toBe("Jay Y.");
  });
});
