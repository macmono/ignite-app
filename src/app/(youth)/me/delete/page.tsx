import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireYouth } from "@/lib/auth";
import { DeleteForm } from "./delete-form";

export const metadata: Metadata = { title: "Delete your account" };

async function Content() {
  const me = await requireYouth();
  // Leader accounts are removed by the coordinator (delete_my_account only removes youth accounts).
  if (me.isGroupLeader) return <p className="card soft">Leader accounts are removed by the coordinator. Ask them if you’re stepping down.</p>;
  return <DeleteForm />;
}

export default function Page() {
  return (
    <>
      <h1>Delete your account?</h1>
      <p>This removes your login, reading dates, posts, replies and prayer requests, including archived ones. It can’t be undone.</p>
      <p className="m">Your notebook is yours to keep. The church keeps your parent or carer’s paper consent form, and any safety report, under its child-safe records policy.</p>
      <Suspense fallback={<p className="m">Loading…</p>}>
        <Content />
      </Suspense>
      <Link className="btn-secondary" href="/me">Keep my account</Link>
    </>
  );
}
