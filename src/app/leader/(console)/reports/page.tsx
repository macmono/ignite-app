import type { Metadata } from "next";
import { Suspense } from "react";
import { requireLeader } from "@/lib/auth";

export const metadata: Metadata = { title: "Reports" };

// Placeholder: replaced in the build.
async function Content() {
  await requireLeader();
  return <h1>Reports</h1>;
}

export default function Page() {
  return (
    <Suspense fallback={<p className="m">Loading…</p>}>
      <Content />
    </Suspense>
  );
}