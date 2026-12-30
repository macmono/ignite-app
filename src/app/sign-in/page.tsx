import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "../brand";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

async function Form({ searchParams }: { searchParams: PageProps<"/sign-in">["searchParams"] }) {
  const { joined } = await searchParams;
  return <SignInForm joined={joined === "1"} />;
}

export default function SignInPage(props: PageProps<"/sign-in">) {
  return (
    <main className="page">
      <Brand />
      <Suspense fallback={<p className="m">Loading…</p>}>
        <Form searchParams={props.searchParams} />
      </Suspense>
      <Link className="btn-link" href="/join">I have a join code</Link>
    </main>
  );
}
