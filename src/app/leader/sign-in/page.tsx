import type { Metadata } from "next";
import { Suspense } from "react";
import { Brand } from "../../brand";
import { LeaderSignInForm } from "./leader-sign-in-form";

export const metadata: Metadata = { title: "Leader sign-in" };

async function Form({ searchParams }: { searchParams: PageProps<"/leader/sign-in">["searchParams"] }) {
  const { step, error } = await searchParams;
  return (
    <LeaderSignInForm
      initial={{
        step: step === "code" ? "code" : "password",
        error: error === "not-leader" ? "This account isn’t set up as a leader. Ask the coordinator." : undefined,
      }}
    />
  );
}

export default function LeaderSignInPage(props: PageProps<"/leader/sign-in">) {
  return (
    <main className="page">
      <Brand sub="Leaders" />
      <Suspense fallback={<p className="m">Loading…</p>}>
        <Form searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
