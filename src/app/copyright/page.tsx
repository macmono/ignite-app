import type { Metadata } from "next";
import Link from "next/link";
import { NIV_NOTICE } from "@/lib/bible";
import { Brand } from "../brand";

export const metadata: Metadata = { title: "Bible copyright" };

// Linked from every Bible citation, as API.Bible's terms require (§7.1).
export default function CopyrightPage() {
  return (
    <main className="page">
      <Brand />
      <h1>Bible copyright</h1>
      <section className="card">
        <h2>New International Version (NIV)</h2>
        <p>{NIV_NOTICE}</p>
        <p>
          Copyright holder: <a href="https://www.biblica.com" target="_blank" rel="noopener noreferrer">Biblica, Inc.</a>
        </p>
      </section>
      <section className="card">
        <h2>How the text reaches Ignite</h2>
        <p>
          Scripture is supplied by <a href="https://api.bible" target="_blank" rel="noopener noreferrer">API.Bible</a> under its
          free licence for non-commercial use. Ignite is free, with no ads or sales.
        </p>
        <p className="m">
          When a passage is shown, the app tells API.Bible it was viewed, as the licence requires. It sends a random number for the
          device, never a name or account.
        </p>
      </section>
      <Link className="btn-link" href="/today">Back to today</Link>
    </main>
  );
}
