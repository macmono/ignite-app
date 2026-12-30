"use client";

import { useActionState, useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { InfoTip } from "@/components/info-tip";
import styles from "./people.module.css";
import { addMember, clearJoinLock, issueCode, type AddMemberState, type IssuedCode } from "./actions";
import { groupPeople, type GroupBy, type GroupInfo, type LeaderInfo } from "./group-people";

export type Group = { id: string; name: string };
export type PersonRow = {
  id: string;
  name: string;
  groupId: string | null;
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

/** For launch night: a room on one wifi can get locked out of Join by a few typos. */
export function ClearJoinLock() {
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const clear = () =>
    start(async () => {
      setResult(null);
      const r = await clearJoinLock();
      if ("error" in r) setResult({ ok: false, text: r.error });
      else
        setResult({
          ok: true,
          text: r.cleared === 0 ? "No one was locked out. Nothing to clear." : "Done. Everyone can try their code again.",
        });
    });

  return (
    <div className="card soft">
      <div className="row" style={{ gap: 6 }}>
        <Icon name="lock" /> <b>Someone can’t join?</b>
        <InfoTip>
          <p>Too many wrong codes lock Join for 15 minutes, on that phone or on the whole wifi.</p>
          <p>This button clears the lock for everyone. It’s recorded in the action log.</p>
        </InfoTip>
      </div>
      <div className="row">
        <button type="button" className="btn-secondary" disabled={pending} onClick={clear}>
          {pending ? "Clearing…" : "Clear the Join lock"}
        </button>
      </div>
      {result &&
        (result.ok ? (
          <p className="success row" role="status"><Icon name="check" /> <span>{result.text}</span></p>
        ) : (
          <p className="error" role="alert">{result.text}</p>
        ))}
    </div>
  );
}

const GROUP_BY: [GroupBy, string][] = [
  ["group", "Fellowship group"],
  ["leader", "Leader"],
  ["az", "A–Z"],
];

export function PeopleList({ people, groups, leaders }: { people: PersonRow[]; groups: GroupInfo[]; leaders: LeaderInfo[] }) {
  const [query, setQuery] = useState("");
  const [by, setBy] = useState<GroupBy>("group");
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

  // A young person can appear under more than one leader, so "open" is per section.
  const sections = groupPeople(shown, by, groups, leaders).filter((s) => !q || s.people.length > 0);

  return (
    <div className="col">
      {issued && <CodeCard issued={issued} onDone={() => setIssued(null)} />}
      {error && <p className="error" role="alert">{error}</p>}
      <label htmlFor="q" className="sr-only">Search by name</label>
      <input id="q" className="field" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className={styles.groupBy} role="group" aria-labelledby="group-by-label">
        <span id="group-by-label" className="lab">Group by</span>
        <div className="chips">
          {GROUP_BY.map(([value, label]) => (
            <button key={value} type="button" className="chip-btn" aria-pressed={by === value} onClick={() => setBy(value)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="m" role="status">Showing {shown.length} of {people.length}. There’s no sorting by reading activity.</p>
      {sections.map((s) => (
        <section key={s.key} className={styles.section} aria-labelledby={s.title ? `sec-${s.key}` : undefined}>
          {s.title && (
            <div className={styles.sectionHead}>
              <h2 id={`sec-${s.key}`}>
                {s.title} <span className={styles.count}>({s.people.length})</span>
              </h2>
              {s.sub && <p className="m">{s.sub}</p>}
            </div>
          )}
          {s.people.length === 0 ? (
            <p className="m">No one in this group yet.</p>
          ) : (
            <ul className="list">
              {s.people.map((p) => {
                const key = `${s.key}:${p.id}`;
                return (
                  <li key={p.id} className={styles.row}>
                    <span className={styles.who}>
                      <span className="avatar" aria-hidden="true">{p.name.charAt(0)}</span>
                      <span className="grow">
                        <b>{p.name}</b>
                        <span className="m">{p.group} · {p.age} · consent {p.consent}</span>
                      </span>
                    </span>
                    <span className={styles.actions}>
                      <span className={tag(p.status)}>{p.status}</span>
                      <button type="button" className="btn-link" aria-expanded={open === key} onClick={() => setOpen(open === key ? null : key)}>
                        {open === key ? "Close" : "Codes"}
                      </button>
                    </span>
                    {open === key && (
                      <div className={`row ${styles.codes}`}>
                        {p.joined ? (
                          <button type="button" className="btn-secondary" disabled={pending} onClick={() => give(p.id, "reset")}>Passcode reset code</button>
                        ) : (
                          <button type="button" className="btn-secondary" disabled={pending} onClick={() => give(p.id, "join")}>Issue a new join code</button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
