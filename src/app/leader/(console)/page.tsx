import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon, type IconName } from "@/components/icon";
import { requireLeader } from "@/lib/auth";
import { addDays, todaySydney } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { describeAction, describeActor } from "./_lib/action-log";
import { countConsentDue, countReportItems, frequentReporters, whenShort } from "./_lib/reports";

export const metadata: Metadata = { title: "Home" };

type Tile = { n: number; label: string; href: "/leader/reports" | "/leader/prayer" | "/leader/people"; icon: IconName; urgent?: boolean };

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
    supabase.from("audit_log").select("id, action, detail, actor_name, at").order("at", { ascending: false }).limit(10),
  ]);

  const { concerns, others } = countReportItems(reports.data ?? []);
  const consentDue = countConsentDue(consents.data ?? [], (youth.data ?? []).map((m) => m.id), today);
  const expired = ((codes.data ?? []) as { expired: boolean }[]).filter((c) => c.expired).length;
  const frequent = frequentReporters(recentReports.data ?? [], since);
  const failed = [reports, recentReports, waiting, youth, consents, codes, log].some((r) => r.error);

  const tiles: Tile[] = [
    { n: concerns, label: "Urgent welfare concerns", href: "/leader/reports", icon: "alert", urgent: concerns > 0 },
    { n: others, label: "Reports to review", href: "/leader/reports", icon: "flag" },
    { n: waiting.count ?? 0, label: "Prayer requests to check", href: "/leader/prayer", icon: "heart" },
    { n: consentDue, label: "Consent forms due or lapsed", href: "/leader/people", icon: "calendar" },
    { n: expired, label: "Expired join codes", href: "/leader/people", icon: "key" },
  ];

  return (
    <>
      <h1>Hi {me.name}</h1>
      {failed && <p className="error" role="alert">Some of this couldn’t load. Refresh the page to try again.</p>}

      <section className="col" aria-labelledby="attn">
        <h2 id="attn">Needs attention</h2>
        <div className="attention">
          {tiles.map((t) => (
            <Link key={t.label} href={t.href} className={t.urgent ? "urgent" : undefined}>
              <Icon name={t.icon} />
              <span className="n">{t.n}</span>
              <span>{t.label}</span>
            </Link>
          ))}
        </div>
        {frequent.map((p) => (
          <div key={p.reporterId} className="card soft col" role="note">
            <p className="row" style={{ fontWeight: 700 }}>
              <Icon name="flag" /> {p.name} has made {p.count} reports since yesterday.
            </p>
            <p>
              Each one hides what was reported straight away, until a leader looks at it. Check the reports are fair. If something’s
              going on, a gentle chat with {p.name} might help.
            </p>
            <p>
              <Link href="/leader/reports" className="btn-link">Review reports</Link>
            </p>
          </div>
        ))}
      </section>

      <section className="card" aria-labelledby="log">
        <h2 id="log">Action log</h2>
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
        <p className="m">Every leader decision is saved here.</p>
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
