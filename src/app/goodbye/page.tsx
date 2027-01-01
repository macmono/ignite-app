import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "../brand";

export const metadata: Metadata = { title: "Account deleted" };

export default function GoodbyePage() {
  return (
    <main className="page">
      <Brand />
      <h1>Your account is deleted</h1>
      <p>You’re always welcome at youth group. A leader can give you a new code.</p>
      <Link className="btn-primary" href="/">Back to the start</Link>
    </main>
  );
}
