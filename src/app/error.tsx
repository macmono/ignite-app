"use client";

import { Brand } from "./brand";

export default function Error({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <main className="page">
      <Brand />
      <h1>Something went wrong</h1>
      <p>It’s not your fault. Try again in a minute. If it keeps happening, tell a youth leader.</p>
      <button type="button" className="btn-primary" onClick={() => retry()}>Try again</button>
      <p className="m">Need help now? In danger, call 000. Kids Helpline, any time: 1800 55 1800.</p>
    </main>
  );
}
