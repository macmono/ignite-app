"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, type SignInState } from "./actions";

export function SignInForm({ joined }: { joined: boolean }) {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, {});
  return (
    <form action={action} className="col" noValidate>
      <h1>Welcome back</h1>
      {joined && <p className="success" role="status">You’ve joined. Sign in with your new username and passcode.</p>}
      <label htmlFor="username">Username</label>
      <input id="username" name="username" className="field" defaultValue={state.username} required
        autoComplete="username" autoCapitalize="none" spellCheck={false} />
      <label htmlFor="passcode">Passcode</label>
      <input id="passcode" name="passcode" className="field" type="password" required autoComplete="current-password" />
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
