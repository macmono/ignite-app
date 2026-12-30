import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { requireLeader } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { CreateGroup, GroupCard, RetiredGroups, type GroupView, type Person } from "./groups-client";
import styles from "./groups.module.css";

export const metadata: Metadata = { title: "Groups" };

async function Groups() {
  await requireLeader();
  const supabase = await supabaseServer();

  const [{ data: groups }, { data: youth }, { data: leaders }, { data: links }] = await Promise.all([
    supabase.from("groups").select("id, name, archived_at").order("sort").order("name"),
    supabase.from("members").select("id, display_name, group_id").eq("role", "youth").order("first_name"),
    supabase.from("members").select("id, display_name").eq("role", "leader").order("first_name"),
    supabase.from("group_leaders").select("group_id, member_id"),
  ]);

  const leaderList: Person[] = (leaders ?? []).map((l) => ({ id: l.id, name: l.display_name ?? "A leader" }));
  const leaderName = new Map(leaderList.map((l) => [l.id, l.name]));

  const views: GroupView[] = (groups ?? []).map((g) => {
    const leaderIds = (links ?? []).filter((l) => l.group_id === g.id).map((l) => l.member_id);
    return {
      id: g.id,
      name: g.name,
      retired: !!g.archived_at,
      leaderIds,
      leaderNames: leaderIds.map((id) => leaderName.get(id)).filter((n): n is string => !!n).sort(),
      members: (youth ?? [])
        .filter((m) => m.group_id === g.id)
        .map((m) => ({ id: m.id, name: m.display_name ?? "Unnamed" })),
    };
  });
  const active = views.filter((g) => !g.retired);
  const retired = views.filter((g) => g.retired);
  const choices = active.map((g) => ({ id: g.id, name: g.name }));

  return (
    <>
      <Link href="/leader/people" className={`btn-link row ${styles.back}`}>
        <Icon name="back" /> People
      </Link>
      <h1>Fellowship groups</h1>
      <p className="m">Young people see their own group’s posts and its leaders’ names. Changes here are recorded in the action log.</p>

      <div className="card soft">
        <p className="row"><Icon name="calendar" /> <b>New year?</b></p>
        <ol className={styles.steps}>
          <li>Create this year’s groups, or rename the ones you’re keeping.</li>
          <li>Tick each group’s leaders.</li>
          <li>Move each young person to their new group. They see the new group straight away. Their earlier posts stay with the old group.</li>
          <li>Retire the old groups once they’re empty. They’re kept for the record, just hidden.</li>
        </ol>
        <p className="m">Nobody needs to re-join or get a new code.</p>
      </div>

      <CreateGroup />

      {active.length === 0 ? (
        <p className="card dashed">No groups yet. Create the first one above.</p>
      ) : (
        <ul className={styles.groups} aria-label="Active groups">
          {active.map((g, i) => (
            <GroupCard
              key={g.id}
              group={g}
              first={i === 0}
              last={i === active.length - 1}
              leaders={leaderList}
              choices={choices}
            />
          ))}
        </ul>
      )}

      {retired.length > 0 && <RetiredGroups groups={retired} />}
    </>
  );
}

export default function GroupsPage() {
  return (
    <Suspense fallback={<p className="m">Loading groups…</p>}>
      <Groups />
    </Suspense>
  );
}
