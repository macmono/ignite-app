import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { canPost, requireYouth } from "@/lib/auth";
import { weekdayName } from "@/lib/dates";
import { loadToday } from "../today-data";
import { Soap } from "./soap";

export const metadata: Metadata = { title: "Read" };

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <Link href="/today" className="btn-link row"><Icon name="back" /> Back to today</Link>
      <section className="card soft">
        <h1>{title}</h1>
        {children}
      </section>
    </>
  );
}

async function Read({ searchParams }: { searchParams: PageProps<"/today/read">["searchParams"] }) {
  const me = await requireYouth();
  const { day, share } = await searchParams;
  const t = await loadToday(me.memberId, { withText: true, day });

  if (!t.choice.ok) {
    return t.choice.reason === "no-passage" ? (
      <Message title="No reading that day">
        <p>There wasn’t a passage set for that day, so there’s nothing to catch up on. Today’s is waiting for you.</p>
      </Message>
    ) : (
      <Message title="That one’s not this week">
        <p>You can catch up on readings from this week, Monday to today. Today’s is waiting for you.</p>
      </Message>
    );
  }

  if (!t.ref) {
    return (
      <Message title="Catch-up day">
        <p>No new passage today. Catch up on one you missed, or rest.</p>
      </Message>
    );
  }

  if (t.verses.length === 0) {
    return (
      <Message title={t.ref}>
        <p>We couldn’t load this passage just now. Try again in a few minutes, or read {t.ref} in your own Bible.</p>
      </Message>
    );
  }

  const posting = await canPost();
  // "Share a reflection" on an already-read day opens the share box straight away.
  const alreadyRead = t.week.some((d) => d.day === t.day && d.read);
  const startDone = share === "1" && alreadyRead;
  return (
    <Soap
      // A new day (or mode) is a fresh reading. Without the key, Next keeps the previous
      // reading's state (Activity), so a catch-up opened straight onto "You did it!".
      key={`${t.day}:${startDone ? "share" : "read"}`}
      startDone={startDone}
      day={t.day}
      dayName={t.choice.catchUp ? weekdayName(t.day) : null}
      passageRef={t.ref}
      verses={t.verses}
      fumsToken={t.fumsToken}
      question={t.question}
      firstName={me.firstName}
      groupName={me.groupName}
      canPost={posting}
    />
  );
}

export default function Page(props: PageProps<"/today/read">) {
  return (
    <Suspense fallback={<p className="m">Loading…</p>}>
      <Read searchParams={props.searchParams} />
    </Suspense>
  );
}
