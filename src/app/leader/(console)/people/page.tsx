import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { requireLeader } from "@/lib/auth";
import { todaySydney } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import type { GroupInfo, LeaderInfo } from "./group-people";
import { AddMember, ClearJoinLock, PeopleList, type PersonRow } from "./people-client";
import styles from "./people.module.css";

export const metadata: Metadata = { title: "People" };

const fmt = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });

async function People() {
  await requireLeader();
  const supabase = await supabaseServer();
  const today = todaySydney();

  const [{ data: allGroups }, { data: members }, { data: consents }, { data: codes }, { data: leaderRows }, { data: links }] =
    await Promise.all([
      supabase.from("groups").select("id, name, archived_at").order("sort").order("name"),
      supabase.from("members").select("id, display_name, group_id, age_band, joined_at").eq("role", "youth").order("first_name"),
      supabase.from("consents").select("member_id, received_on").order("received_on", { ascending: false }),
      // Leaders can't read join codes; this says only whether one is live or expired.
      supabase.rpc("join_code_status"),
      supabase.from("members").select("id, display_name").eq("role", "leader").order("first_name"),
      supabase.from("group_leaders").select("group_id, member_id"),
    ]);

  // Retired groups keep their names for the record but can't take new members.
  const groups = (allGroups ?? []).filter((g) => !g.archived_at).map((g) => ({ id: g.id, name: g.name }));
  const groupName = new Map((allGroups ?? []).map((g) => [g.id, g.name]));
  const leaderName = new Map((leaderRows ?? []).map((l) => [l.id, l.display_name ?? "A leader"]));
  const groupInfo: GroupInfo[] = groups.map((g) => ({
    ...g,
    leaders: (links ?? [])
      .filter((l) => l.group_id === g.id)
      .map((l) => leaderName.get(l.member_id))
      .filter((n): n is string => !!n)
      .sort(),
  }));
  const leaderInfo: LeaderInfo[] = (leaderRows ?? []).map((l) => ({
    id: l.id,
    name: l.display_name ?? "A leader",
    groupIds: (links ?? []).filter((x) => x.member_id === l.id).map((x) => x.group_id),
  }));
  const codeExpired = new Map(((codes ?? []) as { member_id: string; expired: boolean }[]).map((c) => [c.member_id, c.expired]));
  const latestConsent = new Map<string, string>();
  for (const c of consents ?? []) if (!latestConsent.has(c.member_id)) latestConsent.set(c.member_id, c.received_on);

  const people: PersonRow[] = (members ?? []).map((m) => {
    // No consent on file counts as lapsed, as it does in the database (consent_current).
    const consent = latestConsent.get(m.id);
    const due = new Date(`${consent ?? today}T00:00:00`);
    due.setFullYear(due.getFullYear() + 1);
    const daysToDue = consent ? Math.round((due.getTime() - new Date(`${today}T00:00:00`).getTime()) / 864e5) : -1;
    const expired = codeExpired.get(m.id);
    // On the anniversary itself the database already treats consent as lapsed, so 0 is lapsed here too.
    const status: PersonRow["status"] = !m.joined_at
      ? expired === undefined ? "Not joined" : expired ? "Code expired" : "Code sent"
      : daysToDue <= 0 ? "Consent lapsed" : daysToDue <= 30 ? "Consent due" : "Active";
    return {
      id: m.id,
      name: m.display_name ?? "Unnamed",
      groupId: m.group_id,
      group: (m.group_id && groupName.get(m.group_id)) || "No group",
      age: m.age_band === "12-14" ? "12–14" : "15–18",
      consent: consent ? fmt(consent) : "None on file",
      status,
      joined: !!m.joined_at,
    };
  });

  return (
    <>
      <div className={styles.top}>
        <h1>People</h1>
        <Link href="/leader/groups" className="btn-secondary">
          <Icon name="users" /> Manage groups
        </Link>
      </div>
      {groups.length === 0 ? (
        <div className="card soft">
          <p><b>No fellowship groups yet.</b></p>
          <p>Create your groups in <Link href="/leader/groups">Manage groups</Link> before adding members.</p>
        </div>
      ) : (
        <AddMember groups={groups} today={today} />
      )}
      <PeopleList people={people} groups={groupInfo} leaders={leaderInfo} />
      <ClearJoinLock />
    </>
  );
}

export default function PeoplePage() {
  return (
    <Suspense fallback={<p className="m">Loading people…</p>}>
      <People />
    </Suspense>
  );
}
