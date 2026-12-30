import type { Metadata } from "next";
import Link from "next/link";
import { Brand } from "../brand";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Reset passcode" };

export default function ResetPage() {
  return (
    <main className="page">
      <Brand />
      <ResetForm />
      <Link className="btn-link" href="/sign-in">Back to sign in</Link>
    </main>
  );
}
