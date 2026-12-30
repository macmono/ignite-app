// Splits the People list into sections: by fellowship group, by leader, or A–Z.

export type GroupBy = "group" | "leader" | "az";

/** An active group, in display order, with its leaders' names. */
export type GroupInfo = { id: string; name: string; leaders: string[] };
/** A leader and the active groups they lead. */
export type LeaderInfo = { id: string; name: string; groupIds: string[] };

export type Section<P> = { key: string; title: string; sub?: string; people: P[] };

/** "Josh P.", "Josh P. and Priya S.", "Ann B., Josh P. and Priya S." */
export function andList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name, "en-AU");

export function groupPeople<P extends { name: string; groupId: string | null }>(
  people: P[],
  by: GroupBy,
  groups: GroupInfo[],
  leaders: LeaderInfo[],
): Section<P>[] {
  if (by === "az") return [{ key: "all", title: "", people: [...people].sort(byName) }];

  const active = new Map(groups.map((g) => [g.id, g]));
  const inGroup = (ids: Set<string>) => people.filter((p) => p.groupId !== null && ids.has(p.groupId));
  const unplaced = people.filter((p) => !p.groupId || !active.has(p.groupId));

  if (by === "group") {
    const sections: Section<P>[] = groups.map((g) => ({
      key: g.id,
      title: g.name,
      sub: g.leaders.length ? `Leaders: ${andList(g.leaders)}` : "No leader yet",
      people: inGroup(new Set([g.id])),
    }));
    if (unplaced.length) sections.push({ key: "none", title: "No group", people: unplaced });
    return sections;
  }

  // By leader: a young person appears under each leader of their group.
  const sections: Section<P>[] = [...leaders]
    .sort(byName)
    .map((l) => ({ leader: l, ids: new Set(l.groupIds.filter((id) => active.has(id))) }))
    .filter(({ ids }) => ids.size > 0)
    .map(({ leader, ids }) => ({
      key: leader.id,
      title: leader.name,
      sub: andList(groups.filter((g) => ids.has(g.id)).map((g) => g.name)),
      people: inGroup(ids),
    }));

  const leaderless = groups.filter((g) => g.leaders.length === 0);
  const noLeader = [...inGroup(new Set(leaderless.map((g) => g.id))), ...unplaced];
  if (noLeader.length)
    sections.push({
      key: "no-leader",
      title: "No leader yet",
      sub: andList(leaderless.filter((g) => noLeader.some((p) => p.groupId === g.id)).map((g) => g.name)) || undefined,
      people: noLeader,
    });
  return sections;
}
