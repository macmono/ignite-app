import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CampfireView } from "@/components/campfire/campfire-view";
import { Icon } from "@/components/icon";
import { InfoTip } from "@/components/info-tip";
import { requireLeader } from "@/lib/auth";

export const metadata: Metadata = { title: "Campfire" };

async function Content() {
  await requireLeader();
  return <CampfireView />;
}

export default function Page() {
  return (
    <>
      <Link href="/leader" className="btn-link row"><Icon name="back" /> Home</Link>
      <div className="with-info">
        <h1>Campfire</h1>
        <InfoTip><p>Every time someone reads, the fire grows. It starts again each Monday.</p></InfoTip>
      </div>
      <p className="m">Young people see this same page. It shows only the size of each fire: no names, no numbers, and groups always in their usual order.</p>
      <Suspense fallback={<p className="m">Lighting the fire…</p>}>
        <Content />
      </Suspense>
    </>
  );
}
