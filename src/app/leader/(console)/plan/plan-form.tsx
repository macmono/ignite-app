"use client";

import { CountedTextarea } from "@/components/counted-textarea";
import { useActionState } from "react";
import { Icon } from "@/components/icon";
import { InfoTip } from "@/components/info-tip";
import { savePlan, type PlanState } from "./actions";
import type { WeekChoice } from "./plan-helpers";
import styles from "./plan.module.css";

export type PlanDay = { day: string; label: string; isToday: boolean; isPast: boolean; ref: string; question: string; preview: string | null };

type Props = { week: WeekChoice; weekOf: string; days: PlanDay[]; challenge: string; talk: string };

export function PlanForm({ week, weekOf, days, challenge, talk }: Props) {
  const [state, action, pending] = useActionState<PlanState, FormData>(savePlan, {});
  const errors = state.errors ?? {};
  const value = (name: string, fallback: string) => state.values?.[name] ?? fallback;
  const errorProps = (name: string) =>
    errors[name] ? { "aria-invalid": true as const, "aria-describedby": `${name}-error` } : {};

  return (
    <form key={state.at ?? 0} action={action} className="col" noValidate>
      <input type="hidden" name="week" value={week} />
      <section className="card">
        <div className="with-info">
          <h2>Passages, week of {weekOf}</h2>
          {/* Help in a pop-up (user testing: too much text for leaders). */}
          <InfoTip label="How to write a passage">
            <ul>
              <li>Like “Philippians 4:6–7”, “Psalm 23” or “John 15:4-5”.</li>
              <li>One chapter at most, up to 30 verses.</li>
              <li>Leave a day blank for a catch-up day.</li>
              <li>The question is optional. Youth see it first, marked “From your leaders”, when they want a nudge.</li>
              <li>Changes show on youth phones straight away. Earlier days this week can still be changed.</li>
            </ul>
          </InfoTip>
        </div>
        <p className="m">Blank day = catch-up day. NIV, through API.Bible.</p>
        <ul className={styles.days}>
          {days.map((d) => {
            const name = `ref-${d.day}`;
            const qName = `q-${d.day}`;
            return (
              <li key={d.day} className={`${styles.day} ${d.isToday ? styles.today : ""}`}>
                <label htmlFor={name}>
                  <span>{d.label}</span>
                  {d.isToday && <span className="tag warn">Today</span>}
                  {d.isPast && <span className="tag">Past</span>}
                </label>
                <div className="col" style={{ gap: 4 }}>
                  <input
                    id={name}
                    name={name}
                    className="field"
                    defaultValue={value(name, d.ref)}
                    placeholder="No reading (catch-up day)"
                    autoComplete="off"
                    maxLength={60}
                    {...errorProps(name)}
                  />
                  {errors[name] ? (
                    <p id={`${name}-error`} className="error" role="alert">{errors[name]}</p>
                  ) : d.preview && value(name, d.ref) === d.ref ? (
                    <p className={styles.preview}>
                      <Icon name="check" size={16} />
                      <span className={styles.previewLabel}>Loaded:</span>
                      <span className={styles.previewText}>{d.preview}</span>
                      <span className={styles.previewVersion}>NIV</span>
                    </p>
                  ) : null}
                  <label htmlFor={qName} className={styles.questionLabel}>Question for today (optional)</label>
                  <input
                    id={qName}
                    name={qName}
                    className={`field ${styles.question}`}
                    defaultValue={value(qName, d.question)}
                    placeholder="Like “What surprises you about Jesus here?”"
                    autoComplete="off"
                    maxLength={140}
                    {...errorProps(qName)}
                  />
                  {errors[qName] && <p id={`${qName}-error`} className="error" role="alert">{errors[qName]}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2>Youth night</h2>
        <label htmlFor="challenge">Challenge for the week</label>
        <CountedTextarea id="challenge" name="challenge" className="field" rows={2} maxLength={140} defaultValue={value("challenge", challenge)} {...errorProps("challenge")} />
        {errors.challenge && <p id="challenge-error" className="error" role="alert">{errors.challenge}</p>}
        <label htmlFor="talk">Talk in one line</label>
        <CountedTextarea id="talk" name="talk" className="field" rows={3} maxLength={240} defaultValue={value("talk", talk)} {...errorProps("talk")} />
        {errors.talk && <p id="talk-error" className="error" role="alert">{errors.talk}</p>}
        <p className="m">Shown on the youth Today screen.</p>
      </section>

      {errors.form && <p className="error" role="alert">{errors.form}</p>}
      {state.saved && (
        <p className="success row" role="status" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
          <Icon name="check" /> <span>{state.saved}</span>
        </p>
      )}
      <button className="btn-primary" disabled={pending}>{pending ? "Checking passages…" : "Save the plan"}</button>
    </form>
  );
}
