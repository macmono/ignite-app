"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { FumsView } from "@/components/fums-view";
import { Icon } from "@/components/icon";
import type { Verse } from "@/lib/bible";
import { applyStarter, CONSENT_PAUSED, currentStarter, STARTERS, STEPS, togglePick, versesToQuote } from "../soap-helpers";
import styles from "../today.module.css";
import { markRead, sharePost, type ShareState } from "./actions";

type Props = { passageRef: string; verses: Verse[]; fumsToken: string | null; firstName: string; groupName: string; canPost: boolean };

// The verses someone picks stay in this component's state: they are never sent anywhere.
export function Soap({ passageRef, verses, fumsToken, firstName, groupName, canPost }: Props) {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [stuck, setStuck] = useState(false);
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
      const r = await markRead();
      if (r.ok) {
        moved.current = true;
        setFinished(true);
      } else setError(r.error);
    });

  if (finished) return <Done firstName={firstName} groupName={groupName} canPost={canPost} headingRef={heading} />;

  const s = STEPS[step];
  const quoted = versesToQuote(verses, picked);

  return (
    <>
      <Link href="/today" className="btn-link row"><Icon name="back" /> Save for later</Link>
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
          {verses.map((v) => (
            <button
              key={v.n}
              type="button"
              className="verse"
              aria-pressed={picked.includes(v.n)}
              onClick={() => setPicked((p) => togglePick(p, v.n))}
            >
              <b>{v.n}</b> {v.text}
            </button>
          ))}
          <p className="m">
            <b>{passageRef} (NIV)</b> · Scripture via <a href="https://api.bible" target="_blank" rel="noopener noreferrer">API.Bible</a> ·{" "}
            <Link href="/copyright">Copyright</Link>
          </p>
        </div>
      ) : (
        <blockquote className="quote">
          {quoted.map((v) => (
            <span key={v.n}><b>{v.n}</b> {v.text} </span>
          ))}
          <span className="m">NIV</span>
        </blockquote>
      )}

      <div className="card soft">
        <h2 className="row"><Icon name="pen" /> In your notebook</h2>
        <p>{s.notebook}</p>
      </div>

      <button type="button" className="btn-secondary" aria-expanded={stuck} aria-controls="stuck-questions" onClick={() => setStuck((v) => !v)}>
        <Icon name="bulb" /> Stuck? Try a question
      </button>
      {stuck && (
        <div className="card" id="stuck-questions">
          <ul className={styles.questions}>
            {s.questions.map((q) => <li key={q}>{q}</li>)}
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

function Done({ firstName, groupName, canPost, headingRef }: { firstName: string; groupName: string; canPost: boolean; headingRef: React.RefObject<HTMLHeadingElement | null> }) {
  const [state, action, pending] = useActionState<ShareState, FormData>(sharePost, {});
  const [text, setText] = useState("");
  const starter = currentStarter(text);
  const audience = groupName === "your group" ? "your group" : `your ${groupName} group`;

  return (
    <>
      <div className={styles.celebrate}>
        <div className={styles.burst} aria-hidden="true"><Icon name="flame" size={54} /></div>
        <h1 ref={headingRef} tabIndex={-1}>You did it, {firstName}!</h1>
        <p className="m">S · O · A · P done. Only today’s date is saved. Your notebook stays yours.</p>
      </div>

      {!canPost ? (
        <>
          <p className="card soft" role="status">{CONSENT_PAUSED}</p>
          <Link href="/today" className="btn-secondary">Back to today</Link>
        </>
      ) : (
      <form action={action} className="col" noValidate>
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
        <textarea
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
