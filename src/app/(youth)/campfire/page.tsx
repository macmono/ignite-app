import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CampfireView } from "@/components/campfire/campfire-view";
import { Icon } from "@/components/icon";
import { requireYouth } from "@/lib/auth";

export const metadata: Metadata = { title: "Campfire" };

async function Content() {
  await requireYouth();
  return <CampfireView />;
}

export default function Page() {
  return (
    <>
      <Link href="/today" className="btn-link row"><Icon name="back" /> Back to today</Link>
      <h1>Campfire</h1>
      <p>Every time someone reads, the fire grows. It starts again each Monday.</p>
      <Suspense fallback={<p className="m">Lighting the fire…</p>}>
        <Content />
      </Suspense>
    </>
  );
}
