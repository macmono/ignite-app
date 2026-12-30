import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AnimalArt, AVATAR_LABELS, AVATARS, Avatar } from "@/components/avatar";
import { Icon } from "@/components/icon";
import { requireYouth } from "@/lib/auth";
import { PendingButton } from "../../prayer/pending-button";
import { setAvatar } from "../actions";
import styles from "./avatar.module.css";

export const metadata: Metadata = { title: "Pick an animal" };

async function Picker() {
  const me = await requireYouth();
  return (
    <form action={setAvatar} className="col">
      <div className={styles.grid} role="group" aria-label="Animals">
        {AVATARS.map((a) => (
          <PendingButton key={a} name="avatar" value={a} className={styles.pick} aria-pressed={me.avatar === a}>
            <AnimalArt animal={a} size={64} />
            <span>{AVATAR_LABELS[a]}</span>
          </PendingButton>
        ))}
      </div>
      <PendingButton name="avatar" value="none" className="btn-link" aria-pressed={!me.avatar}>
        <span className="row" style={{ gap: 8 }}>
          <Avatar name={me.displayName} size={32} /> Use my first initial instead
        </span>
      </PendingButton>
    </form>
  );
}

export default function Page() {
  return (
    <>
      <Link href="/me" className="btn-link row"><Icon name="back" /> Me</Link>
      <h1>Pick an animal</h1>
      <p className="m">It shows next to your name. There are no photos in Ignite, so everyone picks from these.</p>
      <Suspense fallback={<p className="m">Loading…</p>}>
        <Picker />
      </Suspense>
    </>
  );
}
