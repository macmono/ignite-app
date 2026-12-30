import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HelpBox } from "@/components/help-box";
import { Icon } from "@/components/icon";
import { requireYouth } from "@/lib/auth";
import { NIV_NOTICE } from "@/lib/bible";
import { supabaseServer } from "@/lib/supabase/server";
import { signOut } from "./actions";

export const metadata: Metadata = { title: "Me" };

async function Content() {
  const me = await requireYouth();
  const supabase = await supabaseServer();
  const { count, error } = await supabase
    .from("reading_days")
    .select("day", { count: "exact", head: true })
    .eq("member_id", me.memberId);
  if (error) throw new Error("Couldn’t load your journey just now.");
  const days = count ?? 0;

  return (
    <>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <span className="avatar" style={{ width: 56, height: 56, fontSize: 22 }} aria-hidden="true">{me.displayName.charAt(0)}</span>
        <div>
          <h1>{me.displayName}</h1>
          <p className="m">{me.groupName} fellowship group</p>
        </div>
      </div>
      <div className="card soft">
        <h2>My journey</h2>
        <p style={{ fontFamily: "var(--font-display)", fontSize: 36, lineHeight: 1.1 }}>{days} {days === 1 ? "day" : "days"}</p>
        <p className="m">Days you’ve read since joining. Only you see this.</p>
      </div>
    </>
  );
}

export default function Page() {
  return (
    <>
      <Suspense fallback={<p className="m">Loading…</p>}>
        <Content />
      </Suspense>
      <Link className="btn-primary" href="/me/history"><Icon name="book" /> My history</Link>
      <div className="card">
        <h2 className="row"><Icon name="shield" /> What we keep</h2>
        <p>Your first name and last initial, age group, fellowship group, the days you read, and anything you post.</p>
        <p className="m">Not your notebook, surname, birthday, school, photos or location. Prayer requests are archived after 30 days. Posts, prayer requests and reading days are deleted after 12 months.</p>
        <p className="m">When you read, the app tells API.Bible (which supplies the NIV text) that the passage was shown, as the Bible publisher requires. It sends a random number for your device, never your name or account.</p>
      </div>
      <HelpBox />
      <form action={signOut} className="col">
        <button className="btn-secondary"><Icon name="logout" /> Sign out</button>
      </form>
      <Link className="btn-link" href="/me/delete">Delete my account</Link>
      <p className="m">{NIV_NOTICE} <Link href="/copyright">Bible copyright</Link></p>
    </>
  );
}
