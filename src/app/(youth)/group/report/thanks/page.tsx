import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { requireYouth } from "@/lib/auth";

export const metadata: Metadata = { title: "Thanks" };

async function Content() {
  // Signing in reads the clock; keep it (and our own clock reads) out of every prerender, prefetches included.
  await io();
  await requireYouth();
  return (
    <>
      <h1>Thanks for looking out for them</h1>
      <p>Youth leaders have been told and will follow up in person. You don’t need to fix this yourself.</p>
      <div className="card alert-card">
        <p><b>If someone is in danger right now, call 000.</b></p>
        <p>Kids Helpline, any time: <b>1800 55 1800</b></p>
        <p>Or talk to a leader you trust at youth group.</p>
      </div>
      <Link className="btn-primary" href="/group">Back to group</Link>
    </>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p className="m">Loading…</p>}>
      <Content />
    </Suspense>
  );
}
