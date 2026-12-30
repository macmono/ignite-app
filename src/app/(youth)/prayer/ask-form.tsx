"use client";

import { CountedTextarea } from "@/components/counted-textarea";
import { useActionState, useState } from "react";
import { Icon } from "@/components/icon";
import { askForPrayer, type AskState } from "./actions";
import { AUDIENCE_OPTIONS, audienceNote, PRAYER_MAX, type Audience } from "./prayer-rules";

export function AskForm({ groupName }: { groupName: string }) {
  const [open, setOpen] = useState(false);
  const [audience, setAudience] = useState<Audience>("group");
  const [state, action, pending] = useActionState<AskState, FormData>(async (prev, formData) => {
    const result = await askForPrayer(prev, formData);
    if (result.ok) {
      setOpen(false);
      setAudience("group");
    }
    return result;
  }, {});

  if (!open) {
    return (
      <>
        <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
          <Icon name="plus" /> Ask for prayer
        </button>
        {state.ok && (
          <p className="success" role="status">
            {state.waiting ? "Sent. A leader will check it before all of Ignite sees it." : "Posted. Thanks for sharing."}
          </p>
        )}
      </>
    );
  }

  return (
    <form action={action} className="card col" noValidate>
      <label htmlFor="prayer-body">Please pray for…</label>
      <CountedTextarea
        id="prayer-body" name="body" className="field" rows={3} maxLength={PRAYER_MAX} required defaultValue={state.body}
        aria-invalid={state.error ? true : undefined} aria-describedby={state.error ? "prayer-error" : undefined}
      />
      <p className="lab" id="audience-label">Who can see it?</p>
      <div className="chips" role="group" aria-labelledby="audience-label">
        {AUDIENCE_OPTIONS.map((o) => {
          const on = o.value === audience;
          return (
            <button key={o.value} type="button" className="chip-btn" aria-pressed={on} onClick={() => setAudience(o.value)}>
              {on && <Icon name="check" size={16} />}
              {o.label}
            </button>
          );
        })}
      </div>
      <input type="hidden" name="audience" value={audience} />
      <p className="m row" aria-live="polite"><Icon name="eye" /> {audienceNote(audience, groupName)}</p>
      {state.error && <p id="prayer-error" className="error" role="alert">{state.error}</p>}
      <button className="btn-primary" disabled={pending}>{pending ? "Posting…" : "Post request"}</button>
      <button type="button" className="btn-link" onClick={() => setOpen(false)}>Cancel</button>
    </form>
  );
}
