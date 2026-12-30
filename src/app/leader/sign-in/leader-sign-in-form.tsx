"use client";

import { useActionState } from "react";
import { leaderSignInStep, type LeaderSignInState } from "./actions";

export function LeaderSignInForm({ initial }: { initial: LeaderSignInState }) {
  const [state, action, pending] = useActionState<LeaderSignInState, FormData>(leaderSignInStep, initial);

  return (
    <form action={action} className="col card" noValidate>
      <h1>Leader sign-in</h1>
      {state.step === "password" ? (
        <>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" className="field" defaultValue={state.email} required autoComplete="username" />
          <label htmlFor="password">Passcode</label>
          <input id="password" name="password" type="password" className="field" required autoComplete="current-password" />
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
  );
}
