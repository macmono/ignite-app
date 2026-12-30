"use client";

import { useActionState } from "react";
import { enrolStep, type EnrolState } from "./actions";

export function EnrolForm() {
  const [state, action, pending] = useActionState<EnrolState, FormData>(enrolStep, { step: "start" });

  return (
    <form action={action} className="col card" noValidate>
      <h1>Set up two-step verification</h1>
      {state.step === "start" ? (
        <>
          <p>Leaders sign in with a passcode and a code from an authenticator app, such as Microsoft Authenticator or Google Authenticator. You only set this up once.</p>
          {state.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn-primary" disabled={pending}>{pending ? "Starting…" : "Start setup"}</button>
        </>
      ) : (
        <>
          <p>1. Scan this with your authenticator app.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- a data URI QR code, not a remote image */}
          <img src={state.qr} alt="QR code for your authenticator app" width={200} height={200} style={{ background: "#fff", borderRadius: 12 }} />
          <p className="m">Can’t scan? Enter this key instead: <code style={{ overflowWrap: "anywhere" }}>{state.secret}</code></p>
          <label htmlFor="code">2. Enter the 6-digit code it shows</label>
          <input id="code" name="code" className="field" inputMode="numeric" pattern="[0-9]*" maxLength={6} required autoComplete="one-time-code" />
          {state.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn-primary" disabled={pending}>{pending ? "Checking…" : "Finish setup"}</button>
        </>
      )}
    </form>
  );
}
