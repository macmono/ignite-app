import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "../brand";

export const metadata: Metadata = { title: "Account deleted" };

export default function GoodbyePage() {
  return (
    <main className="page">
      <Brand />
      <h1>Your account is deleted</h1>
      <p>Thanks for being part of Ignite online. You’re always welcome at youth group, and a leader can give you a new code any time.</p>
      <Link className="btn-primary" href="/">Back to the start</Link>
    </main>
  );
}
