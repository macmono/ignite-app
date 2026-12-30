import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

/**
 * Bypasses access rules. Use ONLY for Join and passcode resets, where the person
 * isn't signed in yet, and never pass its results to the browser unfiltered.
 */
export function supabaseAdmin() {
  const e = env();
  return createClient<Database>(e.NEXT_PUBLIC_SUPABASE_URL, e.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
