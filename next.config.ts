import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// The browser only talks to Supabase if a client is ever added there; today all queries are
// server-side. Read the project URL from the same setting the code uses, with the live project
// as a fallback so the header is never left without it.
const supabaseOrigin = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://juxzifptontttyuxgdwb.supabase.co").origin;
  } catch {
    return "https://juxzifptontttyuxgdwb.supabase.co";
  }
})();
const supabaseWs = supabaseOrigin.replace(/^https:/, "wss:");

/**
 * Content-Security-Policy, set as a static header (Next docs: "Without Nonces").
 * A nonce would force every page to render per request and defeat Cache Components'
 * prerendering, so script-src keeps 'unsafe-inline' for the inline scripts Next.js
 * emits to boot the page. The other directives still block scripts and connections
 * from any site not listed here, framing, plugins and <base>/form hijacking.
 * 'unsafe-eval' is development-only (React uses eval for dev error stacks).
 *
 * API.Bible usage reporting (src/components/fums-view.tsx, Terms §3.3) loads
 * https://pkg.api.bible/fumsV3.min.js, which reports with fetch() to https://fums.api.bible.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://pkg.api.bible`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${supabaseOrigin} ${supabaseWs} https://fums.api.bible`,
  "manifest-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
