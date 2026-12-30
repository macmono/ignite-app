"use client";

import { CountedTextarea } from "@/components/counted-textarea";
import { useActionState, useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { CONCERN_STEPS, type TargetType } from "../_lib/reports";
import { closeConcern, decideReport, type CloseState } from "./actions";

type Props = { targetType: TargetType; targetId: string; concern: boolean; own: boolean; passed: boolean; gone: boolean };

export function ReportActions({ targetType, targetId, concern, own, passed, gone }: Props) {
  if (own) return <PassToAnother targetType={targetType} targetId={targetId} alreadyPassed={passed} />;
  if (concern) return <CloseConcern targetType={targetType} targetId={targetId} />;
  return <RestoreOrRemove targetType={targetType} targetId={targetId} gone={gone} />;
}

type Target = { targetType: TargetType; targetId: string };

function PassToAnother({ targetType, targetId, alreadyPassed }: Target & { alreadyPassed: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [justPassed, setPassed] = useState(false);
  // Saved in the database, so it stays passed after a reload; the item stays open
  // until another leader decides it.
  const passed = alreadyPassed || justPassed;
  const pass = () =>
    start(async () => {
      setError(null);
      const r = await decideReport({ targetType, targetId, decision: "passed" });
      if (r.error) setError(r.error);
      else setPassed(true);
    });

  return (
    <div className="col">
      <p className="row" style={{ fontWeight: 700 }}>
        <Icon name="lock" /> This is about your own post, so another leader must review it.
      </p>
      {passed ? (
        <p className="success row" role="status"><Icon name="check" /> Passed on. Another leader will review it.</p>
      ) : (
        <div className="row">
          <button type="button" className="btn-secondary" disabled={pending} onClick={pass}>
            {pending ? "Passing…" : "Pass to another leader"}
          </button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

function RestoreOrRemove({ targetType, targetId, gone }: Target & { gone: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const decide = (decision: "restored" | "removed") =>
    start(async () => {
      setError(null);
      const r = await decideReport({ targetType, targetId, decision });
      if (r.error) setError(r.error);
    });

  if (gone) {
    return (
      <div className="col">
        <div className="row">
          <button type="button" className="btn-secondary row" disabled={pending} onClick={() => decide("removed")}>
            <Icon name="check" /> It’s already gone, close the report
          </button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className="col">
      <div className="row">
        <button type="button" className="btn-secondary row" disabled={pending} onClick={() => decide("restored")}>
          <Icon name="eye" /> It’s fine, restore it
        </button>
        <button type="button" className="btn-primary row" disabled={pending} onClick={() => decide("removed")}>
          <Icon name="trash" /> Remove it
        </button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

function CloseConcern({ targetType, targetId }: Target) {
  const [state, action, pending] = useActionState<CloseState, FormData>(closeConcern, {});
  const id = `${targetType}-${targetId}`;
  return (
    <form action={action} className="col" noValidate>
      <input type="hidden" name="targetType" value={targetType} />
      <input type="hidden" name="targetId" value={targetId} />
      <fieldset className="col" style={{ border: 0, padding: 0, margin: 0 }}>
        <legend className="lab">Follow the escalation steps</legend>
        {CONCERN_STEPS.map((s) => (
          <label key={s.key} className="check">
            <input type="checkbox" name="steps" value={s.key} defaultChecked={state.steps?.includes(s.key)} />
            {s.label}
          </label>
        ))}
      </fieldset>
      <label htmlFor={`note-${id}`}>What you did (kept with the safeguarding record)</label>
      <CountedTextarea id={`note-${id}`} name="note" className="field" rows={3} maxLength={2000} defaultValue={state.note} />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="row">
        <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Record and close"}</button>
      </div>
    </form>
  );
}
