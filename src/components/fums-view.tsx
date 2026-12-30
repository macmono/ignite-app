"use client";

import Script from "next/script";
import { useEffect } from "react";

declare global {
  interface Window {
    fums?: (...args: unknown[]) => void;
    fumsData?: unknown[];
  }
}

/**
 * Tells API.Bible that licensed text was shown (its Fair Use Management System, required
 * for web apps: Terms §3.3, docs.api.bible/guides/fair-use). Sends the passage's token and
 * anonymous random device and session ids; no names or account details.
 */
export function FumsView({ token }: { token: string | null }) {
  useEffect(() => {
    if (!token) return;
    window.fumsData = window.fumsData || [];
    // Queue the call until the script loads, as API.Bible's snippet does.
    window.fums =
      window.fums ||
      function (...args: unknown[]) {
        window.fumsData!.push(args);
      };
    window.fums("trackView", token);
  }, [token]);

  if (!token) return null;
  return <Script src="https://pkg.api.bible/fumsV3.min.js" strategy="afterInteractive" />;
}
