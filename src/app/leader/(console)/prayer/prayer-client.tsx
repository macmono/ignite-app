"use client";

import { useActionState, useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { replyToPrayer, reviewPrayer, type ReplyState } from "./actions";

export function ReviewButtons({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const review = (toAll: boolean) =>
    start(async () => {
      setError(null);
      const r = await reviewPrayer(id, toAll);
      if (r.error) setError(r.error);
    });

  return (
    <div className="col">
      <div className="row">
        <button type="button" className="btn-primary row" disabled={pending} onClick={() => review(true)}>
          <Icon name="check" /> Approve for all of Ignite
        </button>
        <button type="button" className="btn-secondary" disabled={pending} onClick={() => review(false)}>
          Keep it to their group
        </button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

export function ReplyForm({ prayerId, to }: { prayerId: string; to: string }) {
  const [state, action, pending] = useActionState<ReplyState, FormData>(replyToPrayer, {});
  const id = `reply-${prayerId}`;
  return (
    <form action={action} className="col" noValidate>
      <input type="hidden" name="prayerId" value={prayerId} />
      <label htmlFor={id} className="sr-only">Reply to {to}</label>
      <div className="row">
        <input
          id={id}
          name="body"
          className="field"
          style={{ flex: 1, minWidth: 0 }}
          placeholder="Write a reply"
          maxLength={300}
          defaultValue={state.body}
          autoComplete="off"
          required
        />
        <button className="btn-secondary" disabled={pending}>{pending ? "Sending…" : "Send"}</button>
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.sent && !state.error && <p className="success" role="status">Reply sent.</p>}
    </form>
  );
}
