import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { canPost, POSTING_PAUSED, requireYouth } from "@/lib/auth";
import { ago } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { authorLabel, groupReplies, isLeaderRole, joinNames, prayingLine, thisWeekSince, type Person } from "./feed";
import { Composer, DeleteButton, PrayingButton, ReplyForm } from "./group-client";

export const metadata: Metadata = { title: "Share" };

async function Content({ searchParams }: { searchParams: PageProps<"/group">["searchParams"] }) {
  // Signing in reads the clock; keep it (and our own clock reads) out of every prerender, prefetches included.
  await io();
  const me = await requireYouth();
  const { reported } = await searchParams;
  const supabase = await supabaseServer();
  const since = thisWeekSince();
  const posting = await canPost();

  const [{ data: people }, { data: leaderRows }, { data: posts }] = await Promise.all([
    supabase.from("people").select("id, display_name, role, avatar"),
    supabase.from("group_leaders").select("member_id").eq("group_id", me.groupId),
    supabase
      .from("posts")
      .select("id, author_id, body, created_at")
      .eq("group_id", me.groupId)
      .is("hidden_at", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false }),
  ]);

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

      {posting ? <Composer groupName={me.groupName} /> : <p className="card soft" role="status">{POSTING_PAUSED}</p>}

      {(posts ?? []).length === 0 ? (
        <div className="card soft">
          <p><b>Nothing here yet this week.</b></p>
          <p>Finish today’s reading and share one thing you noticed.</p>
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

      <p className="m">
        Posts move off this page on Monday. There’s no endless scroll. Replies are seen by your group and its leaders.
      </p>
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
