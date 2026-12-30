import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/** Acts as the signed-in person, so the database's access rules apply. */
export async function supabaseServer() {
  // Supabase checks session expiry against the clock. Keep that out of every
  // prerender and prefetch (Cache Components); during a request this resolves at once.
  await io();
  const cookieStore = await cookies();
  const e = env();
  return createServerClient<Database>(e.NEXT_PUBLIC_SUPABASE_URL, e.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          for (const { name, value, options } of toSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // Sessions are refreshed in Server Actions instead.
        }
      },
    },
  });
}
