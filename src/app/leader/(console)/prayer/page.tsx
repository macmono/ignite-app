import type { Metadata } from "next";
import { Suspense } from "react";
import { requireLeader } from "@/lib/auth";

export const metadata: Metadata = { title: "Prayer requests" };

// Placeholder: replaced in the build.
async function Content() {
  await requireLeader();
  return <h1>Prayer requests</h1>;
}

export default function Page() {
  return (
    <Suspense fallback={<p className="m">Loading…</p>}>
      <Content />
    </Suspense>
  );
}