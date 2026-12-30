import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "../brand";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Join" };

export default function JoinPage() {
  return (
    <main className="page">
      <Brand />
      <JoinForm />
      <Link className="btn-link" href="/sign-in">I already have an account</Link>
    </main>
  );
}
