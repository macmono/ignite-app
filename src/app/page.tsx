import Link from "next/link";
import { Brand } from "./brand";

export default function Home() {
  return (
    <main className="page">
      <Brand />
      <h1>Welcome to Ignite</h1>
      <p>Read a short passage each day, reflect with SOAP, and encourage your fellowship group.</p>
      <Link className="btn-primary" href="/join">I have a join code</Link>
      <Link className="btn-secondary" href="/sign-in">Sign in</Link>
      <Link className="btn-link" href="/leader/sign-in">Leader sign-in</Link>
    </main>
  );
}
