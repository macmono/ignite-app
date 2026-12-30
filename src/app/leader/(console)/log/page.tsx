import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { requireLeader } from "@/lib/auth";
import { dayHeading, timeSydney, todaySydney } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import {
  LOG_CATEGORIES,
  LOG_FILTERS,
  cleanSearch,
  describeAction,
  describeActor,
  escapeLike,
  namedCodes,
  parseCategory,
  parsePage,
  type LogCategory,
} from "../_lib/action-log";
import styles from "./log.module.css";

export const metadata: Metadata = { title: "Action log" };

const PER_PAGE = 30;

type Row = { id: number; action: string; detail: string | null; actor_name: string | null; at: string };

/** Builds a /leader/log link that keeps the other choices. */
function logHref(choice: { cat?: LogCategory; q?: string; page?: number }) {
  const params = new URLSearchParams();
  if (choice.cat) params.set("cat", choice.cat);
  if (choice.q) params.set("q", choice.q);
  if (choice.page && choice.page > 1) params.set("page", String(choice.page));
  const s = params.toString();
  return s ? `/leader/log?${s}` : "/leader/log";
}

async function Log({ searchParams }: { searchParams: PageProps<"/leader/log">["searchParams"] }) {
  await requireLeader();
  const sp = await searchParams;
  const cat = parseCategory(sp.cat);
  const q = cleanSearch(sp.q);
  const page = parsePage(sp.page);
  const today = todaySydney();

  const supabase = await supabaseServer();
  const from = (page - 1) * PER_PAGE;
  // One extra row tells us whether there's an older page.
  let query = supabase
    .from("audit_log")
    .select("id, action, detail, actor_name, at")
    .order("at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, from + PER_PAGE);

  // Action codes are fixed words from our own code (letters and underscores), never typed by anyone.
  if (cat && cat !== "other") {
    const rule = LOG_CATEGORIES[cat];
    const parts = [
      ...(rule.actions.length ? [`action.in.(${rule.actions.join(",")})`] : []),
      ...rule.prefixes.map((p) => `action.like.${escapeLike(p)}*`),
    ];
    query = query.or(parts.join(","));
  } else if (cat === "other") {
    const { actions, prefixes } = namedCodes();
    query = query.not("action", "in", `(${actions.join(",")})`);
    for (const p of prefixes) query = query.not("action", "like", `${escapeLike(p)}%`);
  }
  if (q) {
    // cleanSearch has already removed quotes, commas, brackets and wildcards; escape anyway, in two
    // layers: LIKE wildcards, then the double-quoted PostgREST value.
    const v = escapeLike(q).replace(/["\\]/g, (c) => `\\${c}`);
    query = query.or(`actor_name.ilike."%${v}%",detail.ilike."%${v}%"`);
  }

  const { data, error } = await query;
  const rows = (data ?? []) as Row[];
  const shown = rows.slice(0, PER_PAGE);
  const hasOlder = rows.length > PER_PAGE;

  // Group by Sydney day, newest first (rows are already in order).
  const days: { day: string; rows: Row[] }[] = [];
  for (const r of shown) {
    const day = todaySydney(new Date(r.at));
    const last = days.at(-1);
    if (last && last.day === day) last.rows.push(r);
    else days.push({ day, rows: [r] });
  }

  const filtered = !!cat || !!q;

  return (
    <>
      <h1>Action log</h1>
      <p className="m">Every leader decision and join is saved here. Only leaders can see it.</p>

      <Form action="/leader/log" className={styles.search} role="search">
        <label htmlFor="log-q" className={styles.searchLabel}>Search names or details</label>
        <div className={styles.searchRow}>
          <input id="log-q" name="q" type="search" className="field" defaultValue={q} maxLength={60} autoComplete="off" />
          {cat && <input type="hidden" name="cat" value={cat} />}
          <button className="btn-secondary">Search</button>
        </div>
      </Form>

      <nav aria-label="Show only" className={`chips ${styles.filters}`}>
        {LOG_FILTERS.map((f) => (
          <Link
            key={f.label}
            href={logHref({ cat: f.key, q })}
            className={`chip-btn ${styles.filter}`}
            aria-current={f.key === cat ? "page" : undefined}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      {q && (
        <p className="row m">
          Showing entries that mention “{q}”.
          <Link href={logHref({ cat })} className="btn-link">Clear search</Link>
        </p>
      )}

      {error ? (
        <p className="error" role="alert">The log couldn’t load. Refresh the page to try again.</p>
      ) : days.length === 0 ? (
        <p className="card soft">{filtered ? "Nothing matches. Try another word or “All”." : page > 1 ? "No older entries." : "Nothing yet. Leader actions show here."}</p>
      ) : (
        days.map((d) => (
          <section key={d.day} className="col" aria-labelledby={`day-${d.day}`}>
            <h2 id={`day-${d.day}`} className={styles.day}>{dayHeading(d.day, today)}</h2>
            <ul className={`list ${styles.entries}`}>
              {d.rows.map((e) => (
                <li key={e.id}>
                  <time dateTime={e.at} className={styles.time}>{timeSydney(e.at)}</time>
                  <span className="grow">
                    <span><b>{describeActor(e)}</b> {describeAction(e)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      {(page > 1 || hasOlder) && (
        <nav aria-label="More of the log" className={styles.pager}>
          {page > 1 ? (
            <Link href={logHref({ cat, q, page: page - 1 })} className="btn-secondary">
              <Icon name="back" /> Newer
            </Link>
          ) : (
            <span />
          )}
          {hasOlder && (
            <Link href={logHref({ cat, q, page: page + 1 })} className="btn-secondary">
              Older <Icon name="next" />
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

export default function Page(props: PageProps<"/leader/log">) {
  return (
    <Suspense fallback={<p className="m">Loading the log…</p>}>
      <Log searchParams={props.searchParams} />
    </Suspense>
  );
}
