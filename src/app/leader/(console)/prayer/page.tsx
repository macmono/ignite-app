import type { Metadata } from "next";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { requireLeader } from "@/lib/auth";
import { ago } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { ReplyForm, ReviewButtons } from "./prayer-client";

export const metadata: Metadata = { title: "Prayer requests" };

const STATUS: Record<string, string> = { waiting: "Waiting", active: "Active", answered: "Answered", archived: "Archived" };

async function Content() {
  await requireLeader();
  const supabase = await supabaseServer();

  const [waiting, leadersOnly, groups] = await Promise.all([
    supabase
      .from("prayer_requests")
      .select("id, body, created_at, group_id, members!prayer_requests_author_id_fkey(display_name)")
      .eq("status", "waiting")
      .order("created_at"),
    supabase
      .from("prayer_requests")
      .select("id, body, status, created_at, group_id, members!prayer_requests_author_id_fkey(display_name), prayer_replies(id, body, created_at, members!prayer_replies_author_id_fkey(display_name))")
      .eq("audience", "leaders")
      .neq("status", "archived")
      .order("created_at", { ascending: false }),
    supabase.from("groups").select("id, name"),
  ]);

  const groupName = new Map((groups.data ?? []).map((g) => [g.id, g.name]));
  const who = (m: { display_name: string | null } | null) => m?.display_name ?? "A member";
  const failed = waiting.error || leadersOnly.error;

  return (
    <>
      <h1>Prayer requests</h1>
      {failed && <p className="error" role="alert">Some requests couldn’t load. Refresh the page to try again.</p>}

      <section className="col" aria-labelledby="check">
        <h2 id="check">Check before all of Ignite sees it</h2>
        {(waiting.data ?? []).length === 0 ? (
          <div className="card soft"><p>None waiting.</p></div>
        ) : (
          (waiting.data ?? []).map((q) => (
            <article key={q.id} className="card">
              <p className="m">
                {who(q.members)} · {groupName.get(q.group_id) ?? "Unknown group"} · {ago(q.created_at)}
              </p>
              <p>{q.body}</p>
              <ReviewButtons id={q.id} />
            </article>
          ))
        )}
      </section>

      <section className="col" aria-labelledby="leaders">
        <h2 id="leaders">Leaders only</h2>
        <p className="m row"><Icon name="users" /> Seen by all youth leaders, never just one. Replies are seen by the young person and all leaders.</p>
        {(leadersOnly.data ?? []).length === 0 ? (
          <div className="card soft"><p>None right now.</p></div>
        ) : (
          (leadersOnly.data ?? []).map((q) => {
            const replies = [...q.prayer_replies].sort((a, b) => a.created_at.localeCompare(b.created_at));
            return (
              <article key={q.id} className="card">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className="m">
                    {who(q.members)} · {groupName.get(q.group_id) ?? "Unknown group"} · {ago(q.created_at)}
                  </span>
                  <span className={q.status === "answered" ? "tag ok" : "tag"}>{STATUS[q.status]}</span>
                </div>
                <p>{q.body}</p>
                {replies.map((r) => (
                  <div key={r.id} className="reply">
                    <b>{who(r.members)}:</b> {r.body}
                  </div>
                ))}
                <ReplyForm prayerId={q.id} to={who(q.members)} />
              </article>
            );
          })
        )}
      </section>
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
