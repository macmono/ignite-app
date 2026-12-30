"use client";

import { useActionState, useState } from "react";
import { joinStep, type JoinState } from "./actions";

export function JoinForm() {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinStep, { step: "code" });
  const [showPasscode, setShowPasscode] = useState(false);

  if (state.step === "code") {
    return (
      <form action={action} className="col" noValidate>
        <h1>Join with your code</h1>
        <p>A leader gives you a one-time code after your parent or carer’s signed consent form is in. There’s no open sign-up.</p>
        <label htmlFor="code">Your code</label>
        <input
          id="code" name="code" className="field" defaultValue={state.code} required
          autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false}
          aria-invalid={state.error ? true : undefined} aria-describedby={state.error ? "code-error" : undefined}
        />
        {state.error && <p id="code-error" className="error" role="alert">{state.error}</p>}
        <button className="btn-primary" disabled={pending}>{pending ? "Checking…" : "Check my code"}</button>
        <p className="m">Codes look like IG-K7Q4M9. They work once and expire after 7 days.</p>
      </form>
    );
  }

  return (
    <form action={action} className="col" noValidate>
      <div className="card soft">
        <p className="m">Is this you?</p>
        <div className="row">
          <span className="avatar" aria-hidden="true">{state.name.charAt(0)}</span>
          <div>
            <b>{state.name}</b>
            <p className="m">{state.group} fellowship group</p>
          </div>
        </div>
        <button className="btn-link" name="intent" value="back" formNoValidate>Not you? Go back and tell a leader</button>
      </div>

      <label htmlFor="username">Choose a username</label>
      <p className="m" id="username-hint">Letters and numbers only. Don’t use your full name.</p>
      <input id="username" name="username" className="field" defaultValue={state.username} required
        autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby="username-hint" />

      <label htmlFor="passcode">Choose a passcode</label>
      <p className="m" id="passcode-hint">At least 8 characters.</p>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <input id="passcode" name="passcode" className="field" type={showPasscode ? "text" : "password"} required
          minLength={8} autoComplete="new-password" aria-describedby="passcode-hint" style={{ flex: 1 }} />
        <button type="button" className="btn-secondary" aria-pressed={showPasscode} onClick={() => setShowPasscode((v) => !v)}>
          {showPasscode ? "Hide" : "Show"}
        </button>
      </div>

      {state.error && <p className="error" role="alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Joining…" : "Join Ignite"}</button>
    </form>
  );
}
