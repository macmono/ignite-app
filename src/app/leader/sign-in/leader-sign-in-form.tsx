"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Icon } from "@/components/icon";
import { leaderSignInStep, leaderSignOut, type LeaderSignInState } from "./actions";

export function LeaderSignInForm({ initial }: { initial: LeaderSignInState }) {
  const [state, action, pending] = useActionState<LeaderSignInState, FormData>(leaderSignInStep, initial);
  const [showPasscode, setShowPasscode] = useState(false);

  return (
    <>
      {state.step === "password" ? (
        <Link href="/" className="btn-link row"><Icon name="back" /> Back</Link>
      ) : (
        // Signing out drops the half-finished sign-in, so a different email can be used.
        <form action={leaderSignOut}>
          <button className="btn-link row"><Icon name="back" /> Back: use a different email</button>
        </form>
      )}
      <form action={action} className="col card" noValidate>
        <h1>Leader sign-in</h1>
        {state.step === "password" ? (
          <>
            <label htmlFor="email">Email</label>
            <input id="email" name="email" type="email" className="field" defaultValue={state.email} required autoComplete="username" />
            <label htmlFor="password">Passcode</label>
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <input id="password" name="password" type={showPasscode ? "text" : "password"} className="field" required
                autoComplete="current-password" style={{ flex: 1 }} />
              <button type="button" className="btn-secondary" aria-pressed={showPasscode} aria-controls="password"
                onClick={() => setShowPasscode((v) => !v)}>
                {showPasscode ? "Hide" : "Show"}
              </button>
            </div>
          </>
        ) : (
          <>
            <label htmlFor="code">Code from your authenticator app</label>
            <input id="code" name="code" className="field" inputMode="numeric" pattern="[0-9]*" maxLength={6} required
              autoComplete="one-time-code" autoFocus />
          </>
        )}
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <button className="btn-primary" disabled={pending}>{pending ? "Checking…" : state.step === "password" ? "Next" : "Sign in"}</button>
        <p className="m">Leaders have their own accounts with two-step verification. Youth accounts can’t open the leader pages.</p>
      </form>
    </>
  );
}
