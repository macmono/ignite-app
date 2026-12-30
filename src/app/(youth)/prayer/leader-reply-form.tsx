"use client";

import { CountedTextarea } from "@/components/counted-textarea";
import { useActionState, useState } from "react";
import { Icon } from "@/components/icon";
import { REPLY_MAX } from "@/app/leader/(console)/prayer/prayer-helpers";
import { groupLeaderReply, type GroupLeaderReplyState } from "./actions";

/** Reply for group leaders: a "Reply" button that opens the box, so the wall stays short. */
export function LeaderReplyForm({ prayerId }: { prayerId: string }) {
  const [state, action, pending] = useActionState<GroupLeaderReplyState, FormData>(groupLeaderReply, {});
  const [open, setOpen] = useState(false);
  const [sentSeen, setSentSeen] = useState(0);
  // Close the box after each reply is sent (once per sent count).
  if ((state.sent ?? 0) !== sentSeen) {
    setSentSeen(state.sent ?? 0);
    setOpen(false);
  }
  const fieldId = `reply-${prayerId}`;
  if (!open) {
    return (
      <button type="button" className="btn-link row" aria-expanded={false} aria-controls={fieldId} onClick={() => setOpen(true)}>
        <Icon name="pen" size={18} /> Reply as a leader
      </button>
    );
  }
  return (
    <form action={action} className="col" style={{ gap: 6 }}>
      <input type="hidden" name="prayerId" value={prayerId} />
      <label htmlFor={fieldId} className="m">Your reply (seen by them and the leaders)</label>
      <CountedTextarea id={fieldId} name="body" className="field" rows={2} maxLength={REPLY_MAX} required defaultValue={state.body} autoFocus />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="row">
        <button className="btn-secondary" disabled={pending}>{pending ? "Sending…" : "Send reply"}</button>
        <button type="button" className="btn-link" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
