"use client";

import { useActionState } from "react";
import { reportItem, type FormState } from "../actions";

const REASONS = [
  { value: "unkind", title: "It’s unkind or bullying", note: "Hidden straight away until a leader checks it" },
  { value: "spam", title: "It’s spam or not appropriate", note: "Hidden straight away until a leader checks it" },
  { value: "worried", title: "I’m worried about this person", note: "Tells leaders straight away. The post stays up so they can follow up." },
] as const;

export function ReportForm({ type, id }: { type: "post" | "reply"; id: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(reportItem, {});
  return (
    <form action={action} className="col" aria-label="Reasons">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="id" value={id} />
      {REASONS.map((r) => (
        <button
          key={r.value} name="reason" value={r.value} disabled={pending}
          className={r.value === "worried" ? "btn-secondary alert-card" : "btn-secondary"}
          style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", textAlign: "left", gap: 2 }}
        >
          <b>{r.title}</b>
          <span className="m">{r.note}</span>
        </button>
      ))}
      {state.error && <p className="error" role="alert">{state.error}</p>}
    </form>
  );
}
