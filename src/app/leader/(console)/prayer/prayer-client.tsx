"use client";

import { CountedTextarea } from "@/components/counted-textarea";
import { useActionState, useState, useTransition, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import { deleteReply, editReply, replyToPrayer, reviewPrayer, togglePraying, type ReplyState } from "./actions";
import { filterByGroup, REPLY_MAX } from "./prayer-helpers";
import styles from "./prayer.module.css";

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
      <div className="col" style={{ gap: 6 }}>
        <CountedTextarea
          rows={1}
          id={id}
          name="body"
          className="field"
          placeholder="Write a reply"
          maxLength={REPLY_MAX}
          defaultValue={state.body}
          required
        />
        <button className="btn-secondary" disabled={pending}>{pending ? "Sending…" : "Send"}</button>
      </div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      {state.sent && !state.error && <p className="success" role="status">Reply sent.</p>}
    </form>
  );
}

/** One leader reply. Your own replies can be changed or deleted. */
export function ReplyItem({
  id,
  who,
  body,
  edited,
  mine,
}: {
  id: string;
  who: string;
  body: string;
  edited: boolean;
  mine: boolean;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "confirm">("view");
  const [draft, setDraft] = useState(body);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fieldId = `edit-${id}`;

  const save = () =>
    start(async () => {
      setError(null);
      const r = await editReply(id, draft);
      if (r.error) setError(r.error);
      else setMode("view");
    });
  const remove = () =>
    start(async () => {
      setError(null);
      const r = await deleteReply(id);
      if (r.error) setError(r.error);
    });
  const cancel = () => {
    setDraft(body);
    setError(null);
    setMode("view");
  };

  if (mode === "edit") {
    return (
      <div className="reply col">
        <label htmlFor={fieldId} className="m">Change your reply</label>
        <CountedTextarea
          id={fieldId}
          className="field"
          rows={3}
          maxLength={REPLY_MAX}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="row">
          <button type="button" className="btn-secondary" disabled={pending} onClick={save}>
            {pending ? "Saving…" : "Save"}
          </button>
          <button type="button" className="btn-link" disabled={pending} onClick={cancel}>Cancel</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    );
  }

  return (
    <div className="reply col">
      <p className={styles.replyText}>
        <b>{who}{mine && " (you)"}:</b> {body}
        {edited && <span className="m"> (edited)</span>}
      </p>
      {mine && mode === "view" && (
        <div className={styles.replyActions}>
          <button type="button" className={styles.smallBtn} onClick={() => { setDraft(body); setMode("edit"); }}>
            <Icon name="pen" size={16} /> Edit
          </button>
          <button type="button" className={styles.smallBtn} onClick={() => setMode("confirm")}>
            <Icon name="trash" size={16} /> Delete
          </button>
        </div>
      )}
      {mine && mode === "confirm" && (
        <div className="col" role="group" aria-label="Delete this reply">
          <p><b>Delete this reply?</b> The young person won’t see it any more.</p>
          <div className="row">
            <button type="button" className="btn-secondary" disabled={pending} onClick={remove}>
              {pending ? "Deleting…" : "Delete"}
            </button>
            <button type="button" className="btn-link" disabled={pending} onClick={cancel}>Keep it</button>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}

/** Tap Praying on or off for a request. */
export function PrayingButton({ prayerId, on }: { prayerId: string; on: boolean }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toggle = () =>
    start(async () => {
      setError(null);
      const r = await togglePraying(prayerId);
      if (r.error) setError(r.error);
    });
  return (
    <>
      <button type="button" className="chip-btn" aria-pressed={on} disabled={pending} onClick={toggle}>
        <Icon name="heart" size={16} /> Praying
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

/** Group chips over cards already rendered on the server. */
export function GroupFilter({
  chips,
  items,
}: {
  chips: { value: string; label: string }[];
  items: { id: string; groupId: string; node: ReactNode }[];
}) {
  const [group, setGroup] = useState(chips[0]?.value ?? "");
  const shown = filterByGroup(items, group);
  return (
    <>
      <div className={`chips ${styles.chipRow}`} role="group" aria-label="Show requests from">
        {chips.map((c) => {
          const on = c.value === group;
          return (
            <button key={c.value} type="button" className="chip-btn" aria-pressed={on} onClick={() => setGroup(c.value)}>
              {on && <Icon name="check" size={16} />}
              {c.label}
            </button>
          );
        })}
      </div>
      {shown.length ? (
        <div className="col">{shown.map((i) => <div key={i.id}>{i.node}</div>)}</div>
      ) : (
        <div className="card soft"><p>Nothing from this group in the last 30 days.</p></div>
      )}
    </>
  );
}
