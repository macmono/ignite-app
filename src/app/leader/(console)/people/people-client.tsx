"use client";

import { useActionState, useState, useTransition } from "react";
import { addMember, issueCode, type AddMemberState, type IssuedCode } from "./actions";

export type Group = { id: string; name: string };
export type PersonRow = {
  id: string;
  name: string;
  group: string;
  age: string;
  consent: string;
  status: "Active" | "Code sent" | "Code expired" | "Not joined" | "Consent due" | "Consent lapsed";
  joined: boolean;
};

function CodeCard({ issued, onDone }: { issued: IssuedCode; onDone: () => void }) {
  return (
    <div className="card soft strong" role="status">
      <p className="m">{issued.kind === "join" ? "One-time join code" : "Passcode reset code"} for {issued.name}</p>
      <p className="code">{issued.code}</p>
      <p>Works once. Expires {issued.expires}. Give it in person, or to their parent or carer. Never post it in a group chat.</p>
      <p className="m">This is the only time it’s shown. If it’s lost, issue a new one.</p>
      <button type="button" className="btn-link" onClick={onDone}>Done</button>
    </div>
  );
}

export function AddMember({ groups, today }: { groups: Group[]; today: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<AddMemberState, FormData>(addMember, {});
  const [dismissed, setDismissed] = useState<string | null>(null);
  const issued = state.issued && state.issued.code !== dismissed ? state.issued : null;
  const v = state.values ?? {};

  return (
    <div className="col">
      {issued && <CodeCard issued={issued} onDone={() => setDismissed(issued.code)} />}
      <button type="button" className="btn-primary" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? "Close" : "Add a member"}
      </button>
      {open && (
        <form action={action} className="card col" noValidate>
          <h2>Add a member</h2>
          <p className="m">Only after the signed paper consent form is in.</p>
          <label htmlFor="name">First name and last initial</label>
          <input id="name" name="name" className="field" defaultValue={v.name} placeholder="For example, Ella T." autoComplete="off" required />
          <fieldset className="col" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="lab">Fellowship group</legend>
            <div className="chips">
              {groups.map((g) => (
                <label key={g.id} className="chip">
                  <input type="radio" name="groupId" value={g.id} defaultChecked={v.groupId === g.id} required />
                  <span>{g.name}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="col" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="lab">Age group</legend>
            <div className="chips">
              {[["12-14", "12 to 14"], ["15-18", "15 to 18"]].map(([val, label]) => (
                <label key={val} className="chip">
                  <input type="radio" name="ageBand" value={val} defaultChecked={v.ageBand === val} required />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label htmlFor="consentOn">Date the signed consent form was received</label>
          <input id="consentOn" name="consentOn" type="date" className="field" defaultValue={v.consentOn ?? today} max={today} required />
          <label className="check">
            <input type="checkbox" name="formFiled" required />
            The signed form is filed with the church office
          </label>
          {state.error && <p className="error" role="alert">{state.error}</p>}
          <button className="btn-primary" disabled={pending}>{pending ? "Creating…" : "Create a one-time code"}</button>
        </form>
      )}
    </div>
  );
}

export function PeopleList({ people }: { people: PersonRow[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [issued, setIssued] = useState<IssuedCode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const q = query.trim().toLowerCase();
  const shown = people.filter((p) => !q || p.name.toLowerCase().includes(q));

  const give = (id: string, purpose: "join" | "reset") =>
    start(async () => {
      setError(null);
      const r = await issueCode(id, purpose);
      if ("error" in r) setError(r.error);
      else setIssued(r);
    });

  const tag = (s: PersonRow["status"]) => (s === "Active" ? "tag" : /lapsed|expired/.test(s) ? "tag alert" : "tag warn");

  return (
    <div className="col">
      {issued && <CodeCard issued={issued} onDone={() => setIssued(null)} />}
      {error && <p className="error" role="alert">{error}</p>}
      <label htmlFor="q" className="sr-only">Search by name</label>
      <input id="q" className="field" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="m" role="status">Showing {shown.length} of {people.length}. There’s no sorting by reading activity.</p>
      <ul className="list">
        {shown.map((p) => (
          <li key={p.id} style={{ flexWrap: "wrap" }}>
            <span className="avatar" aria-hidden="true">{p.name.charAt(0)}</span>
            <span className="grow">
              <b>{p.name}</b>
              <span className="m">{p.group} · {p.age} · consent {p.consent}</span>
            </span>
            <span className={tag(p.status)}>{p.status}</span>
            <button type="button" className="btn-link" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>
              {open === p.id ? "Close" : "Codes"}
            </button>
            {open === p.id && (
              <div className="row" style={{ width: "100%" }}>
                {p.joined ? (
                  <button type="button" className="btn-secondary" disabled={pending} onClick={() => give(p.id, "reset")}>Passcode reset code</button>
                ) : (
                  <button type="button" className="btn-secondary" disabled={pending} onClick={() => give(p.id, "join")}>Issue a new join code</button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
