"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signIn, type SignInState } from "./actions";

export function SignInForm({ joined }: { joined: boolean }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});
  const [showPasscode, setShowPasscode] = useState(false);
  return (
    <form action={action} className="col" noValidate>
      <h1>Welcome back</h1>
      {joined && <p className="success" role="status">You’ve joined. Sign in with your new username and passcode.</p>}
      <label htmlFor="username">Username</label>
      <input id="username" name="username" className="field" defaultValue={state.username} required
        autoComplete="username" autoCapitalize="none" spellCheck={false} />
      <label htmlFor="passcode">Passcode</label>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <input id="passcode" name="passcode" className="field" type={showPasscode ? "text" : "password"} required
          autoComplete="current-password" style={{ flex: 1 }} />
        <button type="button" className="btn-secondary" aria-pressed={showPasscode} aria-controls="passcode"
          onClick={() => setShowPasscode((v) => !v)}>
          {showPasscode ? "Hide" : "Show"}
        </button>
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      <div className="card soft">
        <p><b>Forgot your passcode?</b></p>
        <p>Ask a youth leader for a reset code. Leaders can’t see your passcode, and there’s no email reset, so nobody else can take over your account.</p>
        <Link className="btn-link" href="/reset">Have a reset code from a leader?</Link>
      </div>
    </form>
  );
}
