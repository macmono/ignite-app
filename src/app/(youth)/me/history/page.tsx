import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { requireYouth } from "@/lib/auth";
import { ago, longDay, shortDay } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { deletePrayer, setPrayerStatus } from "../../prayer/actions";
import { ChipTabs } from "../../prayer/chip-tabs";
import { PendingButton } from "../../prayer/pending-button";
import { PRAYER_COLUMNS, toCards, type PrayerCard } from "../../prayer/prayer-data";
import { audienceLabel } from "../../prayer/prayer-rules";
import { deleteMyPost } from "../actions";

export const metadata: Metadata = { title: "My history" };

const TABS = [
  { value: "reading", label: "Reading" },
  { value: "posts", label: "My posts" },
  { value: "prayers", label: "My prayers" },
] as const;

const STATUS_TABS = [
  { value: "active", label: "Active" },
  { value: "answered", label: "Answered" },
  { value: "archived", label: "Archived" },
] as const;

const Empty = ({ text }: { text: string }) => <div className="card soft"><p>{text}</p></div>;

function PrayerItem({ q }: { q: PrayerCard }) {
  return (
    <div className="card">
      <p className="m">{audienceLabel(q.audience, q.status)} · {ago(q.createdAt)}</p>
      <p style={{ whiteSpace: "pre-wrap" }}>{q.body}</p>
      {q.hidden && <p className="m row"><Icon name="clock" /> Hidden while a leader checks it.</p>}
      {q.replies.map((r) => (
        <div key={r.id} className="reply"><p><b>{r.who}:</b> {r.body}</p></div>
      ))}
      <div className="row">
        <form action={setPrayerStatus} className="row">
          <input type="hidden" name="id" value={q.id} />
          {q.status === "active" && (
            <>
              <PendingButton className="btn-secondary" name="to" value="answered">Answered</PendingButton>
              <PendingButton className="btn-secondary" name="to" value="archived">Archive</PendingButton>
            </>
          )}
          {(q.status === "answered" || q.status === "archived") && (
            <PendingButton className="btn-secondary" name="to" value="active">Put back on the wall</PendingButton>
          )}
        </form>
        <form action={deletePrayer}>
          <input type="hidden" name="id" value={q.id} />
          <PendingButton className="btn-link row"><Icon name="trash" /> Delete</PendingButton>
        </form>
      </div>
    </div>
  );
}

async function Content() {
  const me = await requireYouth();
  const supabase = await supabaseServer();

  const [days, posts, prayers] = await Promise.all([
    supabase.from("reading_days").select("day").eq("member_id", me.memberId).order("day", { ascending: false }),
    supabase.from("posts").select("id, body, created_at, day").eq("author_id", me.memberId).order("created_at", { ascending: false }),
    supabase.from("prayer_requests").select(PRAYER_COLUMNS).eq("author_id", me.memberId).order("created_at", { ascending: false }),
  ]);
  if (days.error || posts.error || prayers.error) throw new Error("Couldn’t load your history just now.");

  const dayList = days.data.map((d) => d.day);
  const plan = dayList.length
    ? await supabase.from("reading_plan").select("day, passage_ref").in("day", dayList)
    : { data: [], error: null };
  const postDays = [...new Set(posts.data.map((p) => p.day).filter((d): d is string => !!d))].filter((d) => !dayList.includes(d));
  const postPlan = postDays.length
    ? await supabase.from("reading_plan").select("day, passage_ref").in("day", postDays)
    : { data: [], error: null };
  const refOf = new Map([...(plan.data ?? []), ...(postPlan.data ?? [])].map((p) => [p.day, p.passage_ref]));
  const cards = await toCards(supabase, me, prayers.data);

  const reading = (
    <div className="col">
      {dayList.length ? (
        <ul className="list">
          {dayList.map((day) => (
            <li key={day}>
              <Icon name="flame" />
              <div className="grow">
                <b>{refOf.get(day) ?? "Catch-up day"}</b>
                <span className="m">{longDay(day)}</span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty text="No reading days yet. Start with today’s passage." />
      )}
    </div>
  );

  const myPosts = posts.data.length ? (
    <div className="col">
      {posts.data.map((p) => (
        <div key={p.id} className="card">
          <p className="m">{p.day ? [shortDay(p.day), refOf.get(p.day)].filter(Boolean).join(" · ") : ago(p.created_at)}</p>
          <p style={{ whiteSpace: "pre-wrap" }}>{p.body}</p>
          <form action={deleteMyPost}>
            <input type="hidden" name="id" value={p.id} />
            <PendingButton className="btn-link row"><Icon name="trash" /> Delete</PendingButton>
          </form>
        </div>
      ))}
    </div>
  ) : (
    <Empty text="You haven’t posted yet." />
  );

  const byStatus = Object.fromEntries(
    STATUS_TABS.map((s) => {
      const list = cards.filter((q) => (s.value === "active" ? q.status === "active" || q.status === "waiting" : q.status === s.value));
      return [
        s.value,
        <div className="col" key={s.value}>
          {list.length ? list.map((q) => <PrayerItem key={q.id} q={q} />) : <Empty text="Nothing here yet." />}
        </div>,
      ];
    }),
  );

  return (
    <ChipTabs
      label="History"
      options={TABS}
      panels={{
        reading,
        posts: myPosts,
        prayers: (
          <div className="col">
            <ChipTabs label="Status" options={STATUS_TABS} panels={byStatus} variant="sub" />
          </div>
        ),
      }}
    />
  );
}

export default function Page() {
  return (
    <>
      <Link className="btn-link row" href="/me"><Icon name="back" /> Me</Link>
      <h1>My history</h1>
      <Suspense fallback={<p className="m">Loading…</p>}>
        <Content />
      </Suspense>
    </>
  );
}
