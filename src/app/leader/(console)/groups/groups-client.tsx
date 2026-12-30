"use client";

import { useActionState, useState, useTransition } from "react";
import { Icon } from "@/components/icon";
import { andList } from "../people/group-people";
import styles from "./groups.module.css";
import {
  createGroup,
  moveGroup,
  moveMember,
  renameGroup,
  restoreGroup,
  retireGroup,
  setGroupLeaders,
  type GroupFormState,
  type GroupResult,
} from "./actions";

export type Person = { id: string; name: string };
export type GroupView = {
  id: string;
  name: string;
  retired: boolean;
  leaderIds: string[];
  leaderNames: string[];
  members: Person[];
};

const people = (n: number) => (n === 1 ? "1 young person" : `${n} young people`);

function Message({ result }: { result: GroupResult | GroupFormState | null }) {
  if (!result) return null;
  if (result.error) return <p className="error" role="alert">{result.error}</p>;
  if (result.ok)
    return (
      <p className="success row" role="status">
        <Icon name="check" /> <span>{result.ok}</span>
      </p>
    );
  return null;
}

export function CreateGroup() {
  const [state, action, pending] = useActionState<GroupFormState, FormData>(createGroup, {});
  return (
    <form action={action} className="card col" noValidate>
      <h2>Create a group</h2>
      <label htmlFor="new-group">Group name</label>
      <input
        id="new-group"
        name="name"
        className="field"
        maxLength={40}
        defaultValue={state.name}
        placeholder="For example, Jay’s Boys"
        autoComplete="off"
        required
      />
      <Message result={state} />
      <button className="btn-primary" disabled={pending}>
        <Icon name="plus" /> {pending ? "Creating…" : "Create group"}
      </button>
    </form>
  );
}

function RenameForm({ group }: { group: GroupView }) {
  const [state, action, pending] = useActionState<GroupFormState, FormData>(renameGroup, {});
  const id = `rename-${group.id}`;
  return (
    <form action={action} className="col" noValidate>
      <input type="hidden" name="id" value={group.id} />
      <label htmlFor={id}>Name</label>
      <div className={styles.inline}>
        <input
          id={id}
          name="name"
          className="field"
          maxLength={40}
          defaultValue={state.error ? state.name : group.name}
          autoComplete="off"
          required
        />
        <button className="btn-secondary" disabled={pending}>{pending ? "Saving…" : "Save name"}</button>
      </div>
      <Message result={state} />
    </form>
  );
}

function LeadersForm({ group, leaders }: { group: GroupView; leaders: Person[] }) {
  const [state, action, pending] = useActionState<GroupFormState, FormData>(setGroupLeaders, {});
  return (
    <form action={action} className="col" noValidate>
      <input type="hidden" name="id" value={group.id} />
      <fieldset className={styles.fieldset}>
        <legend className="lab">Leaders</legend>
        <p className="m">Young people in this group see these names.</p>
        <div className={styles.checks}>
          {leaders.map((l) => (
            <label key={l.id} className={`check ${styles.checkRow}`}>
              <input type="checkbox" name="leaders" value={l.id} defaultChecked={group.leaderIds.includes(l.id)} />
              {l.name}
            </label>
          ))}
        </div>
      </fieldset>
      <Message result={state} />
      <button className="btn-secondary" disabled={pending}>{pending ? "Saving…" : "Save leaders"}</button>
    </form>
  );
}

function MemberRow({ member, group, choices }: { member: Person; group: GroupView; choices: Person[] }) {
  const [to, setTo] = useState("");
  const [result, setResult] = useState<GroupResult | null>(null);
  const [pending, start] = useTransition();
  const others = choices.filter((c) => c.id !== group.id);
  const id = `move-${group.id}-${member.id}`;

  const move = () =>
    start(async () => {
      setResult(null);
      const r = await moveMember(member.id, to);
      if (r.error) setResult(r);
    });

  return (
    <li className={styles.member}>
      <span className="avatar" aria-hidden="true">{member.name.charAt(0)}</span>
      <b className={styles.memberName}>{member.name}</b>
      {others.length > 0 && (
        <span className={styles.moveTo}>
          <label htmlFor={id} className="sr-only">Move {member.name} to</label>
          <select id={id} className={`field ${styles.select}`} value={to} onChange={(e) => setTo(e.target.value)}>
            <option value="">Move to…</option>
            {others.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button type="button" className="btn-secondary" disabled={!to || pending} onClick={move}>
            {pending ? "Moving…" : "Move"}
          </button>
        </span>
      )}
      {result && <span className={styles.full}><Message result={result} /></span>}
    </li>
  );
}

export function GroupCard({
  group,
  first,
  last,
  leaders,
  choices,
}: {
  group: GroupView;
  first: boolean;
  last: boolean;
  leaders: Person[];
  choices: Person[];
}) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<GroupResult | null>(null);
  const [pending, start] = useTransition();
  const count = group.members.length;
  const panel = `group-panel-${group.id}`;

  const run = (fn: () => Promise<GroupResult>) =>
    start(async () => {
      setResult(null);
      const r = await fn();
      if (r.error) setResult(r);
    });

  return (
    <li className={`card ${styles.group}`}>
      <div className={styles.head}>
        <div className={styles.title}>
          <h2>{group.name}</h2>
          <p className="m">
            {group.leaderNames.length ? `Leaders: ${andList(group.leaderNames)}` : "No leader yet"} · {people(count)}
          </p>
        </div>
        <div className={styles.order}>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label={`Move ${group.name} up`}
            disabled={first || pending}
            onClick={() => run(() => moveGroup(group.id, -1))}
          >
            <Icon name="back" className={styles.turn} />
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label={`Move ${group.name} down`}
            disabled={last || pending}
            onClick={() => run(() => moveGroup(group.id, 1))}
          >
            <Icon name="next" className={styles.turn} />
          </button>
        </div>
      </div>
      <Message result={result} />
      <button
        type="button"
        className="btn-link row"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name="pen" size={18} /> {open ? "Close" : "Edit group"}
      </button>

      {open && (
        <div id={panel} className={styles.panel}>
          <RenameForm group={group} />
          <LeadersForm group={group} leaders={leaders} />

          <div className="col">
            <p className="lab">Young people</p>
            {count === 0 ? (
              <p className="m">No one in this group yet. Move people in from their current group.</p>
            ) : (
              <ul className={styles.members}>
                {group.members.map((m) => (
                  <MemberRow key={m.id} member={m} group={group} choices={choices} />
                ))}
              </ul>
            )}
          </div>

          <div className="col">
            <p className="lab">Retire this group</p>
            <p className="m" id={`retire-${group.id}`}>
              {count > 0
                ? `Move ${count === 1 ? "the 1 young person" : `all ${count} young people`} to another group first. A group can only be retired when it’s empty.`
                : "It’s hidden from lists and pickers but kept for the record. You can restore it later."}
            </p>
            <button
              type="button"
              className="btn-secondary"
              disabled={count > 0 || pending}
              aria-describedby={`retire-${group.id}`}
              onClick={() => run(() => retireGroup(group.id))}
            >
              <Icon name="archive" /> {pending ? "Working…" : "Retire group"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

function RetiredRow({ group }: { group: GroupView }) {
  const [result, setResult] = useState<GroupResult | null>(null);
  const [pending, start] = useTransition();
  const restore = () =>
    start(async () => {
      setResult(null);
      const r = await restoreGroup(group.id);
      if (r.error) setResult(r);
    });
  return (
    <li className={styles.member}>
      <b className={styles.memberName}>{group.name}</b>
      <button type="button" className="btn-secondary" disabled={pending} onClick={restore}>
        {pending ? "Restoring…" : "Restore"}
      </button>
      {result && <span className={styles.full}><Message result={result} /></span>}
    </li>
  );
}

export function RetiredGroups({ groups }: { groups: GroupView[] }) {
  return (
    <details className={`card ${styles.retired}`}>
      <summary className={styles.summary}>Retired groups ({groups.length})</summary>
      <p className="m">Kept so old posts still show their group. Young people can’t be added to these.</p>
      <ul className={styles.members}>
        {groups.map((g) => (
          <RetiredRow key={g.id} group={g} />
        ))}
      </ul>
    </details>
  );
}
