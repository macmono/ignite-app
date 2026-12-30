import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { Icon, type IconName } from "@/components/icon";
import { InfoTip } from "@/components/info-tip";
import { requireLeader } from "@/lib/auth";
import { todaySydney } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import {
  KIND_LABEL,
  RECENT_DECISIONS,
  groupByDay,
  groupDecided,
  groupReports,
  reportTag,
  timeShort,
  whenShort,
  type Decision,
} from "../_lib/reports";
import { ReportActions } from "./reports-client";
import styles from "./reports.module.css";

export const metadata: Metadata = { title: "Reports" };

type Target = { groupId: string | null; hidden: boolean };

const DECISION_ICON: Record<Decision, IconName> = {
  restored: "eye",
  removed: "trash",
  closed: "shield",
  passed: "next",
};

async function Content() {
  const me = await requireLeader();
  const supabase = await supabaseServer();

  const [open, decided, groups] = await Promise.all([
    supabase
      .from("reports")
      .select(
        "target_type, target_id, target_author_id, target_author_name, target_snapshot, reason, reporter_name, created_at, passed_at, passed_by_member:members!reports_passed_by_fkey(display_name)",
      )
      .is("decision", null),
    supabase
      .from("reports")
      .select(
        "target_type, target_id, target_author_name, target_snapshot, decision, decided_at, steps, note, decider:members!reports_decided_by_fkey(display_name)",
      )
      .not("decision", "is", null)
      .order("decided_at", { ascending: false })
      .limit(200),
    supabase.from("groups").select("id, name"),
  ]);

  const items = groupReports(
    (open.data ?? []).map(({ passed_by_member, ...r }) => ({ ...r, passer: passed_by_member?.display_name ?? null })),
  );
  const ids = (t: string) => items.filter((i) => i.targetType === t).map((i) => i.targetId);
  const none = { data: [] as never[] };
  const [posts, replies, prayers] = await Promise.all([
    ids("post").length ? supabase.from("posts").select("id, group_id, hidden_at").in("id", ids("post")) : none,
    ids("reply").length ? supabase.from("replies").select("id, hidden_at, posts(group_id)").in("id", ids("reply")) : none,
    ids("prayer").length ? supabase.from("prayer_requests").select("id, group_id, hidden_at").in("id", ids("prayer")) : none,
  ]);

  const targets = new Map<string, Target>();
  for (const p of posts.data ?? []) targets.set(`post:${p.id}`, { groupId: p.group_id, hidden: !!p.hidden_at });
  for (const r of replies.data ?? []) targets.set(`reply:${r.id}`, { groupId: r.posts?.group_id ?? null, hidden: !!r.hidden_at });
  for (const q of prayers.data ?? []) targets.set(`prayer:${q.id}`, { groupId: q.group_id, hidden: !!q.hidden_at });
  const groupName = new Map((groups.data ?? []).map((g) => [g.id, g.name]));

  const recent = groupDecided(
    (decided.data ?? []).map((d) => ({
      target_type: d.target_type,
      target_id: d.target_id,
      target_author_name: d.target_author_name,
      target_snapshot: d.target_snapshot,
      decision: d.decision!,
      decided_at: d.decided_at!,
      decider: d.decider?.display_name ?? null,
      steps: d.steps,
      note: d.note,
    })),
  ).slice(0, RECENT_DECISIONS);
  const days = groupByDay(recent, todaySydney());

  return (
    <>
      <div className="with-info">
        <h1>Reports</h1>
        <InfoTip>
          <p>Urgent welfare concerns come first. Repeat reports on the same item are grouped.</p>
          <p>A leader never reviews a report about their own post or reply.</p>
        </InfoTip>
      </div>
      {(open.error || decided.error) && <p className="error" role="alert">Some reports couldn’t load. Refresh the page to try again.</p>}

      {items.length === 0 ? (
        <div className="card soft">
          <p><b>Nothing to review.</b></p>
          <p>New reports show here and on Home.</p>
        </div>
      ) : (
        items.map((item) => {
          const target = targets.get(item.key);
          const group = target ? (target.groupId && groupName.get(target.groupId)) || "Unknown group" : null;
          const visible = item.concern && target && !target.hidden;
          return (
            <article key={item.key} className={item.concern ? "card alert-card" : "card"} aria-label={`${reportTag(item)}: ${KIND_LABEL[item.targetType]}`}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className={item.concern ? "tag alert" : "tag warn"}>{reportTag(item)}</span>
                <span className="m">
                  {KIND_LABEL[item.targetType]} · {group ?? "This item has since been deleted"}
                </span>
              </div>
              <blockquote className="quote">
                <b>{item.authorName}:</b> {item.snapshot}
              </blockquote>
              <p className="m">
                {item.reasons.join(", ")} · reported by {item.reporters.join(", ")}
              </p>
              {target && (
                <p className="m">
                  {visible ? "Still visible to the group, so leaders can respond." : "Hidden from members until a leader decides."}
                </p>
              )}
              {item.passedBy && item.passedAt && (
                <p className="m">
                  Passed to another leader by {item.passedBy} · <time dateTime={item.passedAt}>{whenShort(item.passedAt)}</time>
                </p>
              )}
              <ReportActions
                targetType={item.targetType}
                targetId={item.targetId}
                concern={item.concern}
                own={item.authorId !== null && item.authorId === me.memberId}
                passed={item.passedBy !== null}
                gone={!target}
              />
            </article>
          );
        })
      )}

      <section className="card" aria-labelledby="recent">
        <h2 id="recent">Recently decided</h2>
        {days.length === 0 ? (
          <p className="m">No decisions yet.</p>
        ) : (
          <div>
            {days.map((day) => (
              <Fragment key={day.day}>
                <h3 className={styles.day}>{day.heading}</h3>
                <ul className={styles.list}>
                  {day.items.map((d) => (
                    <li key={d.key} className={d.concern ? `${styles.row} ${styles.concern}` : styles.row}>
                      <span className={styles.icon} aria-hidden="true">
                        <Icon name={DECISION_ICON[d.outcome]} size={18} />
                      </span>
                      <span className={styles.body}>
                        <span className={styles.sentence}>{d.sentence}</span>
                        <span className="m">
                          by {d.decider} · <time dateTime={d.decidedAt}>{timeShort(d.decidedAt)}</time>
                          {d.count > 1 ? ` · ${d.count} reports` : ""}
                        </span>
                        {d.concern && (d.steps.length > 0 || d.note) && (
                          <details className={styles.details}>
                            <summary>Steps and note</summary>
                            <div className={styles.record}>
                              {d.steps.length > 0 && (
                                <ul aria-label="Steps taken">
                                  {d.steps.map((s) => (
                                    <li key={s}>{s}</li>
                                  ))}
                                </ul>
                              )}
                              {d.note && <p>{d.note}</p>}
                            </div>
                          </details>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </Fragment>
            ))}
          </div>
        )}
        <p className={styles.more}>
          <Link href="/leader/log?cat=reports" className="btn-link">See every decision in the action log</Link>
        </p>
      </section>

      <p className="m">Every decision is saved in the action log. Reports and concern records are kept under the church’s child-safe rules, even if an account is deleted.</p>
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
