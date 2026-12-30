import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/icon";
import { InfoTip } from "@/components/info-tip";
import { requireLeader } from "@/lib/auth";
import { addDays, todaySydney } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { leaderSignOut } from "../sign-in/actions";
import { describeAction, describeActor } from "./_lib/action-log";
import { countConsentDue, countReportItems, frequentReporters, whenShort } from "./_lib/reports";
import styles from "./home.module.css";

export const metadata: Metadata = { title: "Home" };

const LOG_ON_HOME = 8;

type Tile = { n: number; short: string; label: string; href: "/leader/reports" | "/leader/prayer" | "/leader/people"; icon: IconName; urgent?: boolean };

async function Content() {
  const me = await requireLeader();
  const supabase = await supabaseServer();
  const today = todaySydney();

  // Reports from yesterday and today (Sydney), open or decided. The query fetches a
  // little more (from midnight UTC two days back); frequentReporters trims it.
  const since = addDays(today, -1);

  const [reports, recentReports, waiting, youth, consents, codes, log] = await Promise.all([
    supabase
      .from("reports")
      .select("target_type, target_id, target_author_id, target_author_name, target_snapshot, reason, reporter_name, created_at")
      .is("decision", null),
    supabase
      .from("reports")
      .select("reporter_id, reporter_name, reason, created_at")
      .gte("created_at", addDays(today, -2))
      .limit(1000),
    supabase.from("prayer_requests").select("id", { count: "exact", head: true }).eq("status", "waiting"),
    supabase.from("members").select("id").eq("role", "youth"),
    supabase.from("consents").select("member_id, received_on"),
    supabase.rpc("join_code_status"),
    supabase.from("audit_log").select("id, action, detail, actor_name, at").order("at", { ascending: false }).limit(LOG_ON_HOME),
  ]);

  const { concerns, others } = countReportItems(reports.data ?? []);
  const consentDue = countConsentDue(consents.data ?? [], (youth.data ?? []).map((m) => m.id), today);
  const expired = ((codes.data ?? []) as { expired: boolean }[]).filter((c) => c.expired).length;
  const frequent = frequentReporters(recentReports.data ?? [], since);
  const failed = [reports, recentReports, waiting, youth, consents, codes, log].some((r) => r.error);

  const tiles: Tile[] = [
    { n: concerns, short: "Urgent", label: "Urgent welfare concerns", href: "/leader/reports", icon: "alert", urgent: concerns > 0 },
    { n: others, short: "Reports", label: "Reports to review", href: "/leader/reports", icon: "flag" },
    { n: waiting.count ?? 0, short: "Prayer", label: "Prayer requests to check", href: "/leader/prayer", icon: "heart" },
    { n: consentDue, short: "Consent", label: "Consent forms due or lapsed", href: "/leader/people", icon: "calendar" },
    { n: expired, short: "Codes", label: "Expired join codes", href: "/leader/people", icon: "key" },
  ];

  return (
    <>
      <h1>Hi {me.name}</h1>
      {failed && <p className="error" role="alert">Some of this couldn’t load. Refresh the page to try again.</p>}

      <section className="col" aria-labelledby="attn">
        <h2 id="attn">Needs attention</h2>
        <div className="attention">
          {tiles.map((t) => (
            <Link key={t.label} href={t.href} className={t.n === 0 ? "zero" : t.urgent ? "urgent" : "busy"}>
              <Icon name={t.icon} size={16} />
              <span className="n">{t.n}</span>
              <span className="lab" aria-hidden="true">{t.short}</span>
              <span className="sr-only">{t.label}</span>
            </Link>
          ))}
        </div>
        {frequent.map((p) => (
          <p key={p.reporterId} className={styles.notice} role="note">
            <Icon name="flag" size={18} />
            <span className={styles.noticeText}>
              <b>{p.name}</b> has made {p.count} reports since yesterday. Check they’re fair; a gentle chat might help.
            </span>
            <Link href="/leader/reports" className={styles.noticeLink}>Review reports</Link>
          </p>
        ))}
      </section>

      <Link href="/leader/campfire" className={styles.campfire}>
        <Icon name="flame" size={20} />
        <span className={styles.campfireText}>
          <b>Campfire</b>
          <span className="m">how Ignite is reading this week</span>
        </span>
        <Icon name="next" size={18} />
      </Link>

      <section className="card" aria-labelledby="log">
        <div className={styles.logHead}>
          <div className="with-info">
            <h2 id="log">Action log</h2>
            <InfoTip><p>The latest {LOG_ON_HOME}. Every leader decision is saved in the full log, which you can search.</p></InfoTip>
          </div>
          <Link href="/leader/log" className="btn-link">See all</Link>
        </div>
        {(log.data ?? []).length === 0 ? (
          <p className="m">Nothing yet. Leader actions show here.</p>
        ) : (
          <ul className="list">
            {(log.data ?? []).map((e) => (
              <li key={e.id}>
                <span className="grow">
                  <span><b>{describeActor(e)}</b> {describeAction(e)}</span>
                  <span className="m"><time dateTime={e.at}>{whenShort(e.at)}</time></span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action={leaderSignOut} className={styles.signOut}>
        <button className="btn-secondary"><Icon name="logout" /> Sign out</button>
      </form>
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
