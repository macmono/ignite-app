import type { Metadata } from "next";
import { Suspense } from "react";
import { requireYouth } from "@/lib/auth";

export const metadata: Metadata = { title: "Today" };

// Placeholder: replaced in the build.
async function Content() {
  await requireYouth();
  return <h1>Today</h1>;
}

export default function Page() {
  return (
    <Suspense fallback={<p className="m">Loading…</p>}>
      <Content />
    </Suspense>
  );
}