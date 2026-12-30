import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { InfoTip } from "@/components/info-tip";
import { canPost, POSTING_PAUSED, requireYouth } from "@/lib/auth";
import { ago, dayHeading, isIsoDate, todaySydney, weekdayName, weekDays, weekStart } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { authorLabel, daysWithReflections, groupReplies, isLeaderRole, joinNames, prayingLine, type Person } from "./feed";
import { DeleteButton, PrayingButton, ReplyForm } from "./group-client";
import styles from "./share.module.css";

export const metadata: Metadata = { title: "Share" };

async function Content({ searchParams }: { searchParams: PageProps<"/group">["searchParams"] }) {
  // Signing in reads the clock; keep it (and our own clock reads) out of every prerender, prefetches included.
  await io();
  const me = await requireYouth();
  const { reported, day: dayParam } = await searchParams;
  const supabase = await supabaseServer();
  const posting = await canPost();

  // One day at a time (user testing): this week, Monday up to today. Default: today.
  const today = todaySydney();
  const days = weekDays(weekStart(today)).filter((d) => d <= today);
  const day = isIsoDate(dayParam) && days.includes(dayParam) ? dayParam : today;
  const readHref = day === today ? "/today/read" : `/today/read?day=${day}`;

  const [{ data: people }, { data: leaderRows }, { data: posts }, { data: plan }, { data: readRow }, { data: othersRows }] = await Promise.all([
    supabase.from("people").select("id, display_name, role, avatar"),
    supabase.from("group_leaders").select("member_id").eq("group_id", me.groupId),
    supabase
      .from("posts")
      .select("id, author_id, body, created_at")
      .eq("group_id", me.groupId)
      .is("hidden_at", null)
      .eq("day", day)
      .order("created_at", { ascending: true }),
    supabase.from("reading_plan").select("passage_ref, question").eq("day", day).maybeSingle(),
    supabase.from("reading_days").select("day").eq("member_id", me.memberId).eq("day", day).maybeSingle(),
    // Which days have reflections from others (a dot on the day picker; never a count).
    supabase.from("posts").select("day").eq("group_id", me.groupId).is("hidden_at", null).neq("author_id", me.memberId).in("day", days),
  ]);
  const daysWithOthers = daysWithReflections(othersRows);
  const iRead = !!readRow;
  const iShared = (posts ?? []).some((p) => p.author_id === me.memberId);

  const postIds = (posts ?? []).map((p) => p.id);
  const [{ data: replies }, { data: praying }] = postIds.length
    ? await Promise.all([
        supabase.from("replies").select("id, post_id, author_id, body, created_at, hidden_at").in("post_id", postIds),
        supabase.from("post_praying").select("post_id, member_id").in("post_id", postIds),
      ])
    : [{ data: [] }, { data: [] }];

  const byId = new Map<string, Person>();
  for (const p of people ?? []) if (p.id) byId.set(p.id, { id: p.id, display_name: p.display_name, role: p.role, avatar: p.avatar });
  const names = new Map([...byId].map(([id, p]) => [id, p.display_name ?? "Someone"]));
  const leaders = joinNames(
    (leaderRows ?? []).map((l) => byId.get(l.member_id)?.display_name).filter((n): n is string => !!n).sort(),
  );
  const repliesByPost = groupReplies(replies ?? []);
  const prayingByPost = new Map<string, string[]>();
  for (const p of praying ?? []) prayingByPost.set(p.post_id, [...(prayingByPost.get(p.post_id) ?? []), p.member_id]);

  return (
    <>
      <div className="col" style={{ gap: 4 }}>
        <h1>{me.groupName}</h1>
        {leaders && <p className="m">Leaders: {leaders}</p>}
      </div>

      {reported && <p className="success" role="status">Hidden. A leader will check it.</p>}

      <nav aria-label="Which day" className={styles.days}>
        {days.map((d) => (
          <Link
            key={d}
            href={d === today ? "/group" : `/group?day=${d}`}
            className={styles.day}
            aria-current={d === day ? "page" : undefined}
          >
            {d === today ? "Today" : weekdayName(d).slice(0, 3)}
            {daysWithOthers.has(d) && (
              <>
                <span className={styles.dot} aria-hidden="true" />
                <span className="sr-only">, has reflections</span>
              </>
            )}
          </Link>
        ))}
      </nav>

      {/* The day's reading comes first; reflections on it follow, then replies under each. */}
      <section className={`card ${styles.reading}`} aria-labelledby="day-reading">
        <p className="m">{day === today ? "Today’s reading" : `${dayHeading(day, today)}’s reading`}</p>
        {plan?.passage_ref ? (
          <>
            <h2 id="day-reading" className="row"><Icon name="book" /> {plan.passage_ref}</h2>
            {plan.question && <p><b>From your leaders:</b> {plan.question}</p>}
            {!iRead ? (
              <Link className="btn-primary" href={readHref}>Read it, then share a reflection</Link>
            ) : !iShared && posting ? (
              <p className="m">You’ve read this. Reflections are shared at the end of the reading: <Link href={readHref}>go through it again</Link> to share one.</p>
            ) : null}
          </>
        ) : day === today ? (
          <h2 id="day-reading">No reading set (catch-up day)</h2>
        ) : (
          <>
            <h2 id="day-reading">Catch-up day</h2>
            <p className="m">No reading was set for this day. A good time to catch up on one you missed.</p>
          </>
        )}
      </section>

      {!posting && <p className="card soft" role="status">{POSTING_PAUSED}</p>}

      <h2>Reflections</h2>
      {(posts ?? []).length === 0 ? (
        <div className="card soft">
          <p>No reflections on this reading yet.</p>
        </div>
      ) : (
        (posts ?? []).map((post) => {
          const mine = post.author_id === me.memberId;
          const author = authorLabel(byId.get(post.author_id), me.memberId);
          const prayers = prayingByPost.get(post.id) ?? [];
          return (
            <article key={post.id} className={isLeaderRole(byId.get(post.author_id)?.role) ? "card from-leader" : "card"} aria-label={`Post by ${author}`}>
              <div className="row">
                <Avatar name={author} avatar={byId.get(post.author_id)?.avatar} />
                <div>
                  <b>{author}</b>
                  <p className="m">{ago(post.created_at)}</p>
                </div>
              </div>
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{post.body}</p>

              {(repliesByPost.get(post.id) ?? []).map((r) => {
                const replyMine = r.author_id === me.memberId;
                return (
                  <div key={r.id} className={isLeaderRole(byId.get(r.author_id)?.role) ? "reply col from-leader" : "reply col"} style={{ gap: 4 }}>
                    <p style={{ overflowWrap: "anywhere" }}>
                      <b>{authorLabel(byId.get(r.author_id), me.memberId)}:</b> {r.body}
                    </p>
                    {replyMine ? (
                      <DeleteButton type="reply" id={r.id} />
                    ) : (
                      <Link className="btn-link" href={`/group/report?type=reply&id=${r.id}`}>
                        <Icon name="flag" /> Report reply
                      </Link>
                    )}
                  </div>
                );
              })}

              <div className="row" style={{ justifyContent: "space-between" }}>
                <PrayingButton postId={post.id} pressed={prayers.includes(me.memberId)} />
                {mine ? (
                  <DeleteButton type="post" id={post.id} />
                ) : (
                  <Link className="btn-link" href={`/group/report?type=post&id=${post.id}`}>
                    <Icon name="flag" /> Report
                  </Link>
                )}
              </div>
              <p className="m">{prayingLine(prayers, names, me.memberId)}</p>

              {posting && <ReplyForm postId={post.id} authorName={author} />}
            </article>
          );
        })
      )}

      <div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
        <p className="m">Replies are seen by your group and its leaders.</p>
        <InfoTip><p>Reflections are shared at the end of each day’s reading. They move off on Monday.</p></InfoTip>
      </div>
    </>
  );
}

export default function Page(props: PageProps<"/group">) {
  return (
    <Suspense fallback={<p className="m">Loading your group…</p>}>
      <Content searchParams={props.searchParams} />
    </Suspense>
  );
}
