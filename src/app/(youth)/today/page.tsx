import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { requireYouth } from "@/lib/auth";
import { longDay } from "@/lib/dates";
import { Brand } from "../../brand";
import { STEPS } from "./soap-helpers";
import { loadToday } from "./today-data";
import styles from "./today.module.css";

export const metadata: Metadata = { title: "Today" };

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

async function Today() {
  const me = await requireYouth();
  const t = await loadToday(me.memberId);

  return (
    <>
      <Brand />
      <p className="m">Hey {me.firstName} · {longDay(t.today)}</p>

      <section className="card soft strong" aria-labelledby="passage-heading">
        {t.ref ? (
          <>
            <p className="m">Today’s passage</p>
            <h1 id="passage-heading">
              {t.ref} <span className={styles.translation}>NIV</span>
            </h1>
            <div className={styles.soapDots} role="img" aria-label="Four steps: Scripture, Observation, Application, Prayer">
              {STEPS.map((s) => (
                <span key={s.letter} aria-hidden="true">{s.letter}</span>
              ))}
            </div>
            {t.readToday ? (
              <>
                <p className="success row"><Icon name="check" /> <span>Done for today. Nice one.</span></p>
                <Link href="/today/read" className="btn-secondary">Read it again</Link>
              </>
            ) : (
              <Link href="/today/read" className="btn-primary">Start reading <Icon name="next" /></Link>
            )}
          </>
        ) : (
          <>
            <p className="m">Today</p>
            <h1 id="passage-heading">Catch-up day</h1>
            <p>No new passage today. Catch up on one you missed, or rest.</p>
          </>
        )}
      </section>

      <section className="card" aria-labelledby="week-heading">
        <h2 id="week-heading">My week</h2>
        <div className="week">
          {t.week.map((d, i) => (
            <div key={d.day}>
              <div className={`day${d.read ? " read" : ""}${d.isToday ? " today" : ""}`}>
                {d.read && <Icon name="flame" size={18} />}
              </div>
              {DOW[i]}
              <span className="sr-only">{d.read ? ", read" : ", not read"}{d.isToday ? ", today" : ""}</span>
            </div>
          ))}
        </div>
        <p className="m">Aim for 3 days this week. Missed one? Just pick up today.</p>
      </section>

      {(t.challenge || t.talk) && (
        <section className="card dashed" aria-labelledby="challenge-heading">
          <h2 id="challenge-heading" className="row"><Icon name="bulb" /> Youth night challenge</h2>
          {t.challenge && <p>{t.challenge}</p>}
          {t.talk && (
            <details className={styles.details}>
              <summary>Friday’s talk in one line</summary>
              <p>{t.talk}</p>
            </details>
          )}
        </section>
      )}
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="m">Loading…</p>}>
      <Today />
    </Suspense>
  );
}
