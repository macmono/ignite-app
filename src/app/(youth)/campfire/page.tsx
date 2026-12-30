import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CampfireView } from "@/components/campfire/campfire-view";
import { Icon } from "@/components/icon";
import { InfoTip } from "@/components/info-tip";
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
      <div className="with-info">
        <h1>Campfire</h1>
        <InfoTip><p>Every time someone reads, the fire grows. It starts again each Monday.</p></InfoTip>
      </div>
      <Suspense fallback={<p className="m">Lighting the fire…</p>}>
        <Content />
      </Suspense>
    </>
  );
}
