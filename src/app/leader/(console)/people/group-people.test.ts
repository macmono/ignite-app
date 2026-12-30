import { describe, expect, it } from "vitest";
import { andList, groupPeople, type GroupInfo, type LeaderInfo } from "./group-people";

const groups: GroupInfo[] = [
  { id: "g1", name: "Jay’s Boys", leaders: ["Jay Y.", "Priya S."] },
  { id: "g2", name: "Linda C’s Group", leaders: ["Linda C."] },
  { id: "g3", name: "New group", leaders: [] },
];
const leaders: LeaderInfo[] = [
  { id: "l2", name: "Priya S.", groupIds: ["g1"] },
  { id: "l1", name: "Jay Y.", groupIds: ["g1"] },
  { id: "l3", name: "Linda C.", groupIds: ["g2", "retired"] },
  { id: "l4", name: "Ann B.", groupIds: [] },
];
const people = [
  { name: "Sam K.", groupId: "g1" },
  { name: "Grace L.", groupId: "g2" },
  { name: "Aiden Q.", groupId: "g3" },
  { name: "Mia T.", groupId: "g1" },
];

describe("andList", () => {
  it("joins names in plain English", () => {
    expect(andList([])).toBe("");
    expect(andList(["Josh P."])).toBe("Josh P.");
    expect(andList(["Josh P.", "Priya S."])).toBe("Josh P. and Priya S.");
    expect(andList(["Ann B.", "Josh P.", "Priya S."])).toBe("Ann B., Josh P. and Priya S.");
  });
});

describe("groupPeople", () => {
  it("A–Z is one list sorted by name", () => {
    const [all] = groupPeople(people, "az", groups, leaders);
    expect(all.people.map((p) => p.name)).toEqual(["Aiden Q.", "Grace L.", "Mia T.", "Sam K."]);
  });

  it("by group keeps the group order, names the leaders and keeps empty groups", () => {
    const s = groupPeople(people, "group", groups, leaders);
    expect(s.map((x) => x.title)).toEqual(["Jay’s Boys", "Linda C’s Group", "New group"]);
    expect(s[0].sub).toBe("Leaders: Jay Y. and Priya S.");
    expect(s[0].people.map((p) => p.name)).toEqual(["Sam K.", "Mia T."]);
    expect(s[2].sub).toBe("No leader yet");
  });

  it("by group puts anyone outside the active groups under No group", () => {
    const s = groupPeople([...people, { name: "Zoe R.", groupId: "retired" }], "group", groups, leaders);
    expect(s.at(-1)).toMatchObject({ title: "No group", people: [{ name: "Zoe R." }] });
  });

  it("by leader lists each leader's youth, repeats shared groups, and ends with No leader yet", () => {
    const s = groupPeople(people, "leader", groups, leaders);
    expect(s.map((x) => x.title)).toEqual(["Jay Y.", "Linda C.", "Priya S.", "No leader yet"]);
    expect(s[0].people.map((p) => p.name)).toEqual(["Sam K.", "Mia T."]);
    expect(s[2].people.map((p) => p.name)).toEqual(["Sam K.", "Mia T."]);
    expect(s[1].sub).toBe("Linda C’s Group");
    expect(s[3]).toMatchObject({ sub: "New group", people: [{ name: "Aiden Q." }] });
  });
});
