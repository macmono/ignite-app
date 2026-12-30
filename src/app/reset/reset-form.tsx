"use client";

import { useActionState, useState } from "react";
import { resetPasscode, type ResetState } from "./actions";

export function ResetForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetPasscode, {});
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="col" noValidate>
      <h1>Set a new passcode</h1>
      <p>Use the reset code a youth leader gave you. It works once and expires after a day.</p>

      <label htmlFor="username">Username</label>
      <input id="username" name="username" className="field" defaultValue={state.username} required
        autoComplete="username" autoCapitalize="none" spellCheck={false} />

      <label htmlFor="code">Reset code</label>
      <input id="code" name="code" className="field" defaultValue={state.code} required
        autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} aria-describedby="code-hint" />
      <p className="m" id="code-hint">Codes look like IG-K7Q4M9.</p>

      <label htmlFor="passcode">New passcode</label>
      <p className="m" id="passcode-hint">At least 8 characters.</p>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <input id="passcode" name="passcode" className="field" type={show ? "text" : "password"} required
          minLength={8} autoComplete="new-password" aria-describedby="passcode-hint" style={{ flex: 1 }} />
        <button type="button" className="btn-secondary" aria-pressed={show} onClick={() => setShow((v) => !v)}>
          {show ? "Hide" : "Show"}
        </button>
      </div>

      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Saving…" : "Save and sign in"}</button>
    </form>
  );
}
