import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { Icon } from "@/components/icon";
import { requireYouth } from "@/lib/auth";
import { supabaseServer } from "@/lib/supabase/server";
import { GONE, idSchema, reportTypeSchema } from "../schemas";
import { ReportForm } from "./report-form";

export const metadata: Metadata = { title: "Report this" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function Content({ searchParams }: { searchParams: PageProps<"/group/report">["searchParams"] }) {
  // Signing in reads the clock; keep it (and our own clock reads) out of every prerender, prefetches included.
  await io();
  await requireYouth();
  const sp = await searchParams;
  const type = reportTypeSchema.safeParse(one(sp.type));
  const id = idSchema.safeParse(one(sp.id));

  let body: string | null = null;
  if (type.success && id.success) {
    // Access rules decide what this person can see; hidden items come back empty.
    const supabase = await supabaseServer();
    const { data } =
      type.data === "post"
        ? await supabase.from("posts").select("body").eq("id", id.data).is("hidden_at", null).maybeSingle()
        : await supabase.from("replies").select("body").eq("id", id.data).is("hidden_at", null).maybeSingle();
    body = data?.body ?? null;
  }

  const back = (
    <Link className="btn-link" href="/group">
      <Icon name="back" /> Back to group
    </Link>
  );

  if (!type.success || !id.success || body === null) {
    return (
      <>
        {back}
        <h1>Nothing to report</h1>
        <div className="card soft">
          <p>{GONE}</p>
        </div>
      </>
    );
  }

  return (
    <>
      {back}
      <h1>Report this</h1>
      <p>Choose the closest reason. Leaders can see who reported, so they can follow up.</p>
      <blockquote className="quote" style={{ overflowWrap: "anywhere" }}>{body}</blockquote>
      <ReportForm type={type.data} id={id.data} />
      <Link className="btn-link" href="/group">Cancel</Link>
    </>
  );
}

export default function Page(props: PageProps<"/group/report">) {
  return (
    <Suspense fallback={<p className="m">Loading…</p>}>
      <Content searchParams={props.searchParams} />
    </Suspense>
  );
}
