import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { canPost, requireYouth } from "@/lib/auth";
import { loadToday } from "../today-data";
import { Soap } from "./soap";

export const metadata: Metadata = { title: "Read" };

async function Read() {
  const me = await requireYouth();
  const t = await loadToday(me.memberId, { withText: true });

  if (!t.ref) {
    return (
      <>
        <Link href="/today" className="btn-link row"><Icon name="back" /> Back to today</Link>
        <section className="card soft">
          <h1>Catch-up day</h1>
          <p>No new passage today. Catch up on one you missed, or rest.</p>
        </section>
      </>
    );
  }

  if (t.verses.length === 0) {
    return (
      <>
        <Link href="/today" className="btn-link row"><Icon name="back" /> Back to today</Link>
        <section className="card soft">
          <h1>{t.ref}</h1>
          <p>We couldn’t load today’s passage just now. Try again in a few minutes, or read {t.ref} in your own Bible.</p>
        </section>
      </>
    );
  }

  const posting = await canPost();
  return <Soap passageRef={t.ref} verses={t.verses} fumsToken={t.fumsToken} firstName={me.firstName} groupName={me.groupName} canPost={posting} />;
}

export default function Page() {
  return (
    <Suspense fallback={<p className="m">Loading…</p>}>
      <Read />
    </Suspense>
  );
}
