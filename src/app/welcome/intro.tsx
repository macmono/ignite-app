"use client";

import Link from "next/link";
import { useRef, useState } from "react";

// A short first-run intro (user testing: explain Ignite and SOAP, and what to have ready).
// The checklist ticks stay on this device's screen only: nothing is saved.
const STEPS = ["What is Ignite?", "What’s SOAP?", "Get ready"] as const;

export function Intro() {
  const [step, setStep] = useState(0);
  const [ready, setReady] = useState<boolean[]>([false, false, false]);
  const heading = useRef<HTMLHeadingElement>(null);
  const go = (i: number) => {
    setStep(i);
    requestAnimationFrame(() => heading.current?.focus());
  };

  return (
    <section className="card col" aria-labelledby="intro-heading">
      <p className="m">Step {step + 1} of {STEPS.length}</p>
      <div className="intro-dots" aria-hidden="true">
        {STEPS.map((s, i) => <span key={s} className={i <= step ? "on" : undefined} />)}
      </div>
      <h2 id="intro-heading" ref={heading} tabIndex={-1}>{STEPS[step]}</h2>

      {step === 0 && (
        <>
          <p>Read the Bible a little each day, with your group.</p>
          <ul className="col" style={{ paddingLeft: 22, margin: 0 }}>
            <li>A short passage each day.</li>
            <li>Aim for 3 days a week.</li>
            <li>No likes, streaks or private messages.</li>
          </ul>
        </>
      )}

      {step === 1 && (
        <>
                    <dl className="soap-list">
            <dt>S</dt><dd><b>Scripture:</b> read and pick a verse</dd>
            <dt>O</dt><dd><b>Observation:</b> what’s going on?</dd>
            <dt>A</dt><dd><b>Application:</b> what it means for you</dd>
            <dt>P</dt><dd><b>Prayer:</b> talk to God</dd>
          </dl>
        </>
      )}

      {step === 2 && (
        <>
          <p>Before you start:</p>
          {[
            "A notebook and pen.",
            "Ignite on your home screen.",
            "10 quiet minutes.",
          ].map((t, i) => (
            <label key={t} className="row check-row">
              <input
                type="checkbox"
                checked={ready[i]}
                onChange={() => setReady((r) => r.map((v, j) => (j === i ? !v : v)))}
              />
              <span>{t}</span>
            </label>
          ))}
        </>
      )}

      <div className="row" style={{ justifyContent: "space-between" }}>
        {step > 0 ? (
          <button type="button" className="btn-link" onClick={() => go(step - 1)}>Back</button>
        ) : (
          <Link className="btn-link" href="/today">Skip</Link>
        )}
        {step < STEPS.length - 1 ? (
          <button type="button" className="btn-primary" onClick={() => go(step + 1)}>Next</button>
        ) : (
          <Link className="btn-primary" href="/today">Go to today</Link>
        )}
      </div>
    </section>
  );
}
