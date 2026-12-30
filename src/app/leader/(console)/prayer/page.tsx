import type { Metadata } from "next";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { InfoTip } from "@/components/info-tip";
import { requireLeader } from "@/lib/auth";
import { ago } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { ChipTabs } from "@/app/(youth)/prayer/chip-tabs";
import { GroupFilter, PrayingButton, ReplyForm, ReplyItem, ReviewButtons } from "./prayer-client";
import { audienceText, groupChips, isOwnReply, prayingText, statusLabel, type Audience, type PrayerStatus } from "./prayer-helpers";
import styles from "./prayer.module.css";

export const metadata: Metadata = { title: "Prayer requests" };

type Name = { display_name: string | null } | null;
type Reply = { id: string; body: string; created_at: string; edited_at: string | null; author_id: string; members: Name };

const AUTHOR = "members!prayer_requests_author_id_fkey(display_name)";
const REPLIES = "prayer_replies(id, body, created_at, edited_at, author_id, members!prayer_replies_author_id_fkey(display_name))";

const who = (m: Name) => m?.display_name ?? "A member";

/** Name, group, who it was shared with, when, and "Answered" if it was. */
function CardHead({
  name,
  group,
  audience,
  status,
  createdAt,
}: {
  name: string;
  group: string;
  audience?: Audience;
  status?: PrayerStatus;
  createdAt: string;
}) {
  const label = status ? statusLabel(status) : null;
  return (
    <div className={styles.meta}>
      <div>
        <b>{name}</b>
        <p className="m">
          {group}
          {audience && ` · ${audienceText(audience)}`} · {ago(createdAt)}
        </p>
      </div>
      {label && (
        <span className={`tag ok ${styles.answered}`}>
          <Icon name="check" size={14} /> {label}
        </span>
      )}
    </div>
  );
}

function Replies({ replies, meId, to, prayerId }: { replies: Reply[]; meId: string; to: string; prayerId: string }) {
  const sorted = [...replies].sort((a, b) => a.created_at.localeCompare(b.created_at));
  return (
    <>
      {sorted.map((r) => (
        <ReplyItem
          key={r.id}
          id={r.id}
          who={who(r.members)}
          body={r.body}
          edited={r.edited_at !== null}
          mine={isOwnReply({ authorId: r.author_id }, meId)}
        />
      ))}
      <ReplyForm prayerId={prayerId} to={to} />
    </>
  );
}

async function Content() {
  const me = await requireLeader();
  const supabase = await supabaseServer();

  const [waiting, leadersOnly, wall, groups] = await Promise.all([
    supabase
      .from("prayer_requests")
      .select(`id, body, created_at, group_id, ${AUTHOR}`)
      .eq("status", "waiting")
      .order("created_at"),
    supabase
      .from("prayer_requests")
      .select(`id, body, status, created_at, group_id, ${AUTHOR}, ${REPLIES}`)
      .eq("audience", "leaders")
      .neq("status", "archived")
      .order("created_at", { ascending: false }),
    // What young people shared with their group or all of Ignite. Requests are archived
    // after 30 days, so active and answered ones are the last month's.
    supabase
      .from("prayer_requests")
      .select(
        `id, body, status, audience, created_at, group_id, ${AUTHOR}, ${REPLIES}, prayer_praying(member_id, members(display_name))`,
      )
      .in("audience", ["group", "all"])
      .in("status", ["active", "answered"])
      .is("hidden_at", null)
      .order("created_at", { ascending: false })
      .limit(80),
    // Only id, name and sort: group archiving may add a column, and this screen doesn't need it.
    supabase.from("groups").select("id, name, sort, archived_at"),
  ]);

  const groupName = new Map((groups.data ?? []).map((g) => [g.id, g.name]));
  const groupOf = (id: string) => groupName.get(id) ?? "Unknown group";
  const failed = waiting.error || leadersOnly.error || wall.error || groups.error;

  const wallItems = (wall.data ?? []).map((q) => {
    const praying = q.prayer_praying.filter((p) => p.member_id !== me.memberId);
    const mePraying = q.prayer_praying.some((p) => p.member_id === me.memberId);
    const names = praying.map((p) => p.members?.display_name).filter((n): n is string => !!n);
    return {
      id: q.id,
      groupId: q.group_id,
      audience: q.audience,
      node: (
        <article className="card">
          <CardHead name={who(q.members)} group={groupOf(q.group_id)} audience={q.audience} status={q.status} createdAt={q.created_at} />
          <p className={styles.body}>{q.body}</p>
          <div className={styles.praying}>
            <PrayingButton prayerId={q.id} on={mePraying} />
            <p className="m">{prayingText(names, mePraying)}</p>
          </div>
          <Replies replies={q.prayer_replies} meId={me.memberId} to={who(q.members)} prayerId={q.id} />
        </article>
      ),
    };
  });

  const waitingList = waiting.data ?? [];
  const leadersList = leadersOnly.data ?? [];
  const groupItems = wallItems.filter((i) => i.audience === "group");
  const igniteItems = wallItems.filter((i) => i.audience === "all");

  // Tabs instead of one long page (user testing): To check, Leaders only, Groups, All Ignite.
  const panels = {
    check: (
      <section className={styles.section} aria-labelledby="check">
        <div className="with-info">
          <h2 id="check">To check</h2>
          <InfoTip>
            <p>These were asked for all of Ignite.</p>
            <p>“Approve” shows a request to the whole youth group. “Keep it to their group” shares it with their own group only.</p>
          </InfoTip>
        </div>
        <p className={`m ${styles.explain}`}>Nobody else sees these until a leader decides.</p>
        {waitingList.length === 0 ? (
          <div className="card soft"><p>Nothing to check right now.</p></div>
        ) : (
          waitingList.map((q) => (
            <article key={q.id} className="card">
              <CardHead name={who(q.members)} group={groupOf(q.group_id)} createdAt={q.created_at} />
              <p className={styles.body}>{q.body}</p>
              <ReviewButtons id={q.id} />
            </article>
          ))
        )}
      </section>
    ),
    leaders: (
      <section className={styles.section} aria-labelledby="leaders">
        <div className="with-info">
          <h2 id="leaders">Leaders only</h2>
          <InfoTip>
            <p>Sent to the leaders, never just one. Every youth leader and group leader sees them.</p>
            <p>You can edit or delete your own reply. Youth see “(edited)”, and the earlier text is kept in the action log.</p>
          </InfoTip>
        </div>
        <p className={`m row ${styles.explain}`}>
          <Icon name="users" /> All leaders see these. The young person sees your replies.
        </p>
        {leadersList.length === 0 ? (
          <div className="card soft"><p>Nothing sent to leaders right now.</p></div>
        ) : (
          leadersList.map((q) => (
            <article key={q.id} className="card">
              <CardHead name={who(q.members)} group={groupOf(q.group_id)} status={q.status} createdAt={q.created_at} />
              <p className={styles.body}>{q.body}</p>
              <Replies replies={q.prayer_replies} meId={me.memberId} to={who(q.members)} prayerId={q.id} />
            </article>
          ))
        )}
      </section>
    ),
    groups: (
      <section className={styles.section} aria-labelledby="groups-heading">
        <div className="with-info">
          <h2 id="groups-heading">Groups</h2>
          <InfoTip><p>Requests from the last 30 days. Pick a group to see just its requests.</p></InfoTip>
        </div>
        <p className={`m ${styles.explain}`}>Seen by one fellowship group and its leaders.</p>
        <GroupFilter chips={groupChips(groups.data ?? [])} items={groupItems} />
      </section>
    ),
    ignite: (
      <section className={styles.section} aria-labelledby="ignite-heading">
        <div className="with-info">
          <h2 id="ignite-heading">All Ignite</h2>
          <InfoTip><p>Requests a leader approved for everyone, from the last 30 days.</p></InfoTip>
        </div>
        <p className={`m ${styles.explain}`}>Seen by the whole youth group.</p>
        {igniteItems.length ? (
          <div className="col">{igniteItems.map((i) => <div key={i.id}>{i.node}</div>)}</div>
        ) : (
          <div className="card soft"><p>Nothing shared with all of Ignite right now.</p></div>
        )}
      </section>
    ),
  };

  return (
    <>
      <h1>Prayer requests</h1>
      {failed && <p className="error" role="alert">Some requests couldn’t load. Refresh the page to try again.</p>}
      <ChipTabs
        label="Show"
        options={[
          { value: "check", label: waitingList.length ? `To check (${waitingList.length})` : "To check" },
          { value: "leaders", label: "Leaders only" },
          { value: "groups", label: "Groups" },
          { value: "ignite", label: "All Ignite" },
        ]}
        panels={panels}
      />
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="m">Loading…</p>}>
      <Content />
    </Suspense>
  );
}
