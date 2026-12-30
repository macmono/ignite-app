"use client";

import { useActionState, useState } from "react";
import { Icon } from "@/components/icon";
import { createPost, createReply, deleteMine, togglePraying, type FormState } from "./actions";

/** The collapsed "Share something with your group" box. */
export function Composer({ groupName }: { groupName: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<FormState, FormData>(async (prev, fd) => {
    const next = await createPost(prev, fd);
    if (next.done) setOpen(false);
    return next;
  }, {});

  if (!open) {
    return (
      <div className="col">
        <button type="button" className="btn-secondary" aria-expanded={false} onClick={() => setOpen(true)}>
          <Icon name="pen" /> Share something with your group
        </button>
        {state.done && <p className="success" role="status">Shared with your group.</p>}
      </div>
    );
  }

  return (
    <form action={action} className="card col" noValidate>
      <label htmlFor="share">Share something with your group</label>
      <textarea
        id="share" name="body" className="field" rows={4} maxLength={500} required autoFocus
        defaultValue={state.body} placeholder="One thing I took from today"
        aria-describedby="share-who" aria-invalid={state.error ? true : undefined}
      />
      <p className="m row" id="share-who"><Icon name="eye" /> Seen by your {groupName} group and its leaders.</p>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="row">
        <button className="btn-primary" disabled={pending}>{pending ? "Sharing…" : "Share with my group"}</button>
        <button type="button" className="btn-link" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}

export function ReplyForm({ postId, authorName }: { postId: string; authorName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createReply, {});
  const inputId = `reply-${postId}`;
  return (
    <form action={action} className="col" noValidate>
      <label className="sr-only" htmlFor={inputId}>Reply to {authorName}</label>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <input type="hidden" name="postId" value={postId} />
        <input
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
