import type { Metadata } from "next";
import { Suspense } from "react";
import { requireLeader } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { Brand } from "../../brand";
import { leaderSignOut } from "../sign-in/actions";
import { AddMember, PeopleList, type PersonRow } from "./people-client";

export const metadata: Metadata = { title: "People" };

const fmt = (d: string) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });

function todaySydney() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(new Date());
}

async function People() {
  const leader = await requireLeader();
  const supabase = await supabaseServer();
  const today = todaySydney();

  const [{ data: groups }, { data: members }, { data: consents }, { data: codes }] = await Promise.all([
    supabase.from("groups").select("id, name").order("sort").order("name"),
    supabase.from("members").select("id, display_name, group_id, age_band, joined_at").eq("role", "youth").order("first_name"),
    supabase.from("consents").select("member_id, received_on").order("received_on", { ascending: false }),
    // Leaders can't read join codes; this says only whether one is live or expired.
    supabase.rpc("join_code_status"),
  ]);

  const groupName = new Map((groups ?? []).map((g) => [g.id, g.name]));
  const codeExpired = new Map(((codes ?? []) as { member_id: string; expired: boolean }[]).map((c) => [c.member_id, c.expired]));
  const latestConsent = new Map<string, string>();
  for (const c of consents ?? []) if (!latestConsent.has(c.member_id)) latestConsent.set(c.member_id, c.received_on);

  const people: PersonRow[] = (members ?? []).map((m) => {
    const consent = latestConsent.get(m.id) ?? today;
    const due = new Date(`${consent}T00:00:00`);
    due.setFullYear(due.getFullYear() + 1);
    const daysToDue = Math.round((due.getTime() - new Date(`${today}T00:00:00`).getTime()) / 864e5);
    const expired = codeExpired.get(m.id);
    const status: PersonRow["status"] = !m.joined_at
      ? expired === undefined ? "Not joined" : expired ? "Code expired" : "Code sent"
      : daysToDue < 0 ? "Consent lapsed" : daysToDue <= 30 ? "Consent due" : "Active";
    return {
      id: m.id,
      name: m.display_name,
      group: groupName.get(m.group_id) ?? "No group",
      age: m.age_band === "12-14" ? "12–14" : "15–18",
      consent: fmt(consent),
      status,
      joined: !!m.joined_at,
    };
  });

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h1>People</h1>
        <form action={leaderSignOut}><button className="btn-link">Sign out {leader.name}</button></form>
      </div>
      {(groups ?? []).length === 0 ? (
        <div className="card soft">
          <p><b>No fellowship groups yet.</b></p>
          <p>Add the real group names in Supabase (table “groups”) before adding members.</p>
        </div>
      ) : (
        <AddMember groups={groups ?? []} today={today} />
      )}
      <PeopleList people={people} />
    </>
  );
}

export default function PeoplePage() {
  return (
    <main className="page wide">
      <Brand sub="Leaders" />
      <Suspense fallback={<p className="m">Loading people…</p>}>
        <People />
      </Suspense>
    </main>
  );
}
