"use client";

import { CountedTextarea } from "@/components/counted-textarea";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { FumsView } from "@/components/fums-view";
import { Icon } from "@/components/icon";
import type { Verse } from "@/lib/bible";
import {
  applyStarter,
  canShowWhole,
  chapterContext,
  CONSENT_PAUSED,
  currentStarter,
  markChosen,
  nudgesFor,
  STARTERS,
  STEPS,
  togglePick,
  versesToQuote,
} from "../soap-helpers";
import styles from "../today.module.css";
import { markRead, sharePost, type ShareState } from "./actions";

type Props = {
  /** The day being read ("YYYY-MM-DD"): today, or an earlier day this week when catching up. */
  day: string;
  /** "Monday" when catching up on an earlier day; null for today's reading. */
  dayName: string | null;
  passageRef: string;
  verses: Verse[];
  fumsToken: string | null;
  /** The leaders' question for the day, if they set one. */
  question: string | null;
  firstName: string;
  groupName: string;
  canPost: boolean;
};

// The verses someone picks stay in this component's state: they are never sent anywhere.
export function Soap({ day, dayName, passageRef, verses, fumsToken, question, firstName, groupName, canPost }: Props) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [stuck, setStuck] = useState(false);
  // User testing: the whole passage, with the picked verses highlighted, gave the most context.
  const [whole, setWhole] = useState(true);
  const [finished, setFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    // Move focus to the new step's title (not on first load).
    if (moved.current) heading.current?.focus();
  }, [step, finished]);

  const go = (i: number) => {
    moved.current = true;
    setStuck(false);
    setStep(i);
  };

  const finish = () =>
    start(async () => {
      setError(null);
      const r = await markRead(day);
      if (r.ok) {
        moved.current = true;
        setFinished(true);
      } else setError(r.error);
    });

  if (finished) return <Done day={day} dayName={dayName} firstName={firstName} groupName={groupName} canPost={canPost} headingRef={heading} />;

  const s = STEPS[step];
  const nudges = nudgesFor(s, question);
  const leaderNudge = nudges.find((n) => n.fromLeaders);
  const ownNudges = nudges.filter((n) => !n.fromLeaders);
  const wholeToggle = canShowWhole(verses, picked);
  const showWhole = wholeToggle && whole;
  const shown = showWhole ? markChosen(verses, picked) : versesToQuote(verses, picked).map((v) => ({ ...v, chosen: false }));
  const pickedCount = picked.filter((n) => verses.some((v) => v.n === n)).length;
  const chapterLink = chapterContext(passageRef);

  return (
    <>
      <Link href="/today" className="btn-link row"><Icon name="back" /> Save for later</Link>
      {dayName && <p><span className="tag warn">Catching up: {dayName}’s reading</span></p>}
      {/* Reports one view of the licensed text to API.Bible per visit, not per step. */}
      <FumsView token={fumsToken} />

      <div className={`step-dots ${styles.stepDots}`} role="group" aria-label="SOAP steps">
        {STEPS.map((x, i) => (
          <button
            key={x.letter}
            type="button"
            className={i < step ? "done" : undefined}
            aria-current={i === step ? "step" : undefined}
            aria-label={x.title + (i < step ? ", done" : "")}
            onClick={() => go(i)}
          >
            {i < step ? <Icon name="check" /> : x.letter}
          </button>
        ))}
      </div>

      <p className="m">Step {step + 1} of 4 · {passageRef}</p>
      <h1 ref={heading} tabIndex={-1}>{s.title}</h1>
      <p>{s.prompt}</p>

      {step === 0 ? (
        <div className={styles.verses}>
          <p className={`row ${styles.tapHint}`} role="status">
            <Icon name="pen" size={18} />
            <span>
              {pickedCount === 0
                ? "Tap a verse to highlight it. Tap again to remove it."
                : `${pickedCount} ${pickedCount === 1 ? "verse" : "verses"} highlighted. It stays on the next steps.`}
            </span>
          </p>
          {verses.map((v) => (
            <button
              key={v.n}
              type="button"
              className="verse"
              aria-pressed={picked.includes(v.n)}
              onClick={() => setPicked((p) => togglePick(p, v.n))}
            >
              {picked.includes(v.n) && <Icon name="check" size={18} className={styles.verseTick} />}
              <b>{v.n}</b> {v.text}
            </button>
          ))}
          <p className="m">
            <b>{passageRef} (NIV)</b> · Scripture via <a href="https://api.bible" target="_blank" rel="noopener noreferrer">API.Bible</a> ·{" "}
            <Link href="/copyright">Copyright</Link>
          </p>
          {chapterLink && (
            <a className="btn-link row" style={{ flexWrap: "nowrap", gap: 8 }} href={chapterLink.href} target="_blank" rel="noopener noreferrer">
              <Icon name="book" /> <span>Read all of {chapterLink.label} for context<span className="sr-only"> (opens Bible Gateway in a new tab)</span></span>
            </a>
          )}
        </div>
      ) : (
        <>
          <blockquote className="quote" id="passage-quote">
            {shown.map((v) =>
              v.chosen ? (
                <mark key={v.n} className={styles.chosen}><b>{v.n}</b> {v.text} </mark>
              ) : (
                <span key={v.n}><b>{v.n}</b> {v.text} </span>
              ),
            )}
            <span className="m">NIV</span>
          </blockquote>
          {wholeToggle && (
            <button
              type="button"
              className="btn-link"
              aria-expanded={showWhole}
              aria-controls="passage-quote"
              onClick={() => setWhole((w) => !w)}
            >
              {showWhole ? (pickedCount > 1 ? "Show just my verses" : "Show just my verse") : "Show the whole passage"}
            </button>
          )}
        </>
      )}

      <div className="card soft">
        <h2 className="row"><Icon name="pen" /> In your notebook</h2>
        <p>{s.notebook}</p>
      </div>

      <button type="button" className="btn-secondary" aria-expanded={stuck} aria-controls="stuck-questions" onClick={() => setStuck((v) => !v)}>
        <Icon name="bulb" /> Need a nudge? Try a question
      </button>
      {stuck && (
        <div className="card" id="stuck-questions">
          {leaderNudge && (
            <div className={styles.leaderQuestion}>
              <p className="m row"><Icon name="users" size={18} /> <span>From your leaders</span></p>
              <p>{leaderNudge.text}</p>
            </div>
          )}
          <ul className={styles.questions}>
            {ownNudges.map((q) => <li key={q.text}>{q.text}</li>)}
          </ul>
        </div>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {step < 3 ? (
        <button type="button" className="btn-primary" onClick={() => go(step + 1)}>
          Next: {STEPS[step + 1].title} <Icon name="next" />
        </button>
      ) : (
        <button type="button" className="btn-primary" disabled={pending} onClick={finish}>
          {pending ? "Saving…" : "Finish"} <Icon name="next" />
        </button>
      )}
    </>
  );
}

function Done({
  day,
  dayName,
  firstName,
  groupName,
  canPost,
  headingRef,
}: {
  day: string;
  dayName: string | null;
  firstName: string;
  groupName: string;
  canPost: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const [state, action, pending] = useActionState<ShareState, FormData>(sharePost, {});
  const [text, setText] = useState("");
  const starter = currentStarter(text);
  const audience = groupName === "your group" ? "your group" : `your ${groupName} group`;

  return (
    <>
      <div className={styles.celebrate}>
        {/* A tick, not a flame: in testing the flame read as a streak counter. */}
        <div className={styles.burst} aria-hidden="true"><Icon name="check" size={54} /></div>
        <h1 ref={headingRef} tabIndex={-1}>You did it, {firstName}!</h1>
        <p className="m">
          S · O · A · P done. Only {dayName ? `${dayName}’s` : "today’s"} date is saved. Your notebook stays yours.
        </p>
      </div>

      {!canPost ? (
        <>
          <p className="card soft" role="status">{CONSENT_PAUSED}</p>
          <Link href="/today" className="btn-secondary">Back to today</Link>
        </>
      ) : (
      <form action={action} className="col" noValidate>
        <input type="hidden" name="day" value={day} />
        <p>Want to encourage your group? Pick a starter or write your own.</p>
        <div className="chips" role="group" aria-label="Starters">
          {STARTERS.map((s) => (
            <button key={s} type="button" className="chip-btn" aria-pressed={starter === s} onClick={() => setText((t) => applyStarter(t, s))}>
              {starter === s && <Icon name="check" size={16} />}
              {s}
            </button>
          ))}
        </div>
        <label htmlFor="body">Your post</label>
        <CountedTextarea
          id="body"
          name="body"
          className="field"
          rows={4}
          maxLength={500}
          placeholder="One thing I took from today"
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-describedby="who-sees"
          aria-invalid={state.error ? true : undefined}
        />
        <p className="m row" id="who-sees" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
          <Icon name="eye" /> <span>Seen by {audience} and its leaders.</span>
        </p>
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <button className="btn-primary" disabled={pending}>{pending ? "Sharing…" : "Share with my group"}</button>
        <Link href="/today" className="btn-secondary">Not today</Link>
      </form>
      )}
    </>
  );
}
