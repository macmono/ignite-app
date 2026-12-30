"use client";

import { CountedTextarea } from "@/components/counted-textarea";
import { useActionState, useState } from "react";
import { Icon } from "@/components/icon";
import { createReply, deleteMine, togglePraying, type FormState } from "./actions";

export function ReplyForm({ postId, authorName }: { postId: string; authorName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createReply, {});
  const inputId = `reply-${postId}`;
  return (
    <form action={action} className="col" noValidate>
      <label className="sr-only" htmlFor={inputId}>Reply to {authorName}</label>
      <input type="hidden" name="postId" value={postId} />
      <div className="col" style={{ gap: 6 }}>
        <CountedTextarea
          rows={1}
          id={inputId} name="body" className="field" maxLength={300} required placeholder="Write a reply"
          defaultValue={state.body} style={{ flex: 1, minWidth: 0 }}
          aria-invalid={state.error ? true : undefined} aria-describedby={state.error ? `${inputId}-error` : undefined}
        />
        <button className="btn-secondary" disabled={pending}>{pending ? "Sending…" : "Send"}</button>
      </div>
      {state.error && <p id={`${inputId}-error`} className="error" role="alert">{state.error}</p>}
    </form>
  );
}

export function PrayingButton({ postId, pressed }: { postId: string; pressed: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(togglePraying, {});
  return (
    <form action={action}>
      <input type="hidden" name="postId" value={postId} />
      <button className="chip-btn" aria-pressed={pressed} disabled={pending}>
        <Icon name="heart" /> Praying
      </button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}

/** "Delete" with a confirm step. */
export function DeleteButton({ type, id }: { type: "post" | "reply"; id: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(deleteMine, {});
  const what = type === "post" ? "post" : "reply";

  if (!confirming) {
    return (
      <button type="button" className="btn-link" onClick={() => setConfirming(true)}>
        <Icon name="trash" /> Delete
      </button>
    );
  }
  return (
    <form action={action} className="row" role="group" aria-label={`Delete this ${what}?`}>
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      <span>Delete this {what}?</span>
      <button className="btn-secondary" disabled={pending}>{pending ? "Deleting…" : "Yes, delete"}</button>
      <button type="button" className="btn-link" onClick={() => setConfirming(false)}>Cancel</button>
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
