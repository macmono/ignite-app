import "server-only";
import { z } from "zod";

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(20),
  SUPABASE_SECRET_KEY: z.string().min(20),
  CODE_PEPPER: z.string().min(32),
  YOUTH_EMAIL_DOMAIN: z.string().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/),
  // Readings use the NIV through API.Bible (free Starter plan, non-commercial).
  API_BIBLE_KEY: z.string().min(10),
  API_BIBLE_URL: z.url().default("https://rest.api.bible"),
});

let cached: z.infer<typeof schema> | null = null;

/** Checked on first use, so a missing setting fails loudly instead of misbehaving. */
export function env() {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
    throw new Error(`Missing or invalid settings in .env.local: ${names}. See .env.example.`);
  }
  cached = parsed.data;
  return cached;
}
