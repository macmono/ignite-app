import type { Metadata } from "next";
import { Suspense } from "react";
import { HelpBox } from "@/components/help-box";
import { canPost, POSTING_PAUSED, requireYouth } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { AskForm } from "./ask-form";
import { ChipTabs } from "./chip-tabs";
import { PrayerCardView, PrayerWall } from "./prayer-card";
import { PRAYER_COLUMNS, toCards } from "./prayer-data";
import { GROUP_LEADER_FILTERS, matchesFilter, WALL_FILTERS } from "./prayer-rules";

export const metadata: Metadata = { title: "Prayer" };

async function Content() {
  const me = await requireYouth();
  const supabase = await supabaseServer();
  // The access rules decide what's visible: your group's, All Ignite once approved,
  // and your own (including ones waiting for a leader). Archived ones stay off the wall.
  const { data, error } = await supabase
    .from("prayer_requests")
    .select(PRAYER_COLUMNS)
    .in("status", ["waiting", "active", "answered"])
    .is("hidden_at", null)
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw new Error("Couldn’t load prayer requests just now.");
  const cards = await toCards(supabase, me, data);

  // Group leaders also get "Leaders only" (requests from any group, for all youth leaders).
  const filters = me.isGroupLeader ? GROUP_LEADER_FILTERS : WALL_FILTERS;
  const panels = Object.fromEntries(
    filters.map((f) => {
      const list = cards.filter((c) => matchesFilter(f.value, c));
      return [
        f.value,
        list.length ? (
          <PrayerWall key={f.value}>
            {list.map((c) => <PrayerCardView key={c.id} card={c} />)}
          </PrayerWall>
        ) : (
          <div className="card soft" key={f.value}><p>Nothing to show here yet.</p></div>
        ),
      ];
    }),
  );

  return (
    <>
      {(await canPost()) ? <AskForm groupName={me.groupName} /> : <p className="card soft" role="status">{POSTING_PAUSED}</p>}
      <ChipTabs label="Show" options={filters} panels={panels} />
    </>
  );
}

export default function Page() {
  return (
    <>
      <h1>Prayer</h1>
      <Suspense fallback={<p className="m">Loading…</p>}>
        <Content />
      </Suspense>
      <HelpBox />
    </>
  );
}
