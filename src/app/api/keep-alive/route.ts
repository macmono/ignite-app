import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Daily Vercel Cron (vercel.json) so the free Supabase project isn't paused after 7 quiet days.
 * Vercel sends `Authorization: Bearer $CRON_SECRET` when CRON_SECRET is set in the project.
 * Does one tiny read and returns no data.
 */
export async function GET(request: Request) {
  // Always run at request time (Cache Components would otherwise try to prerender this).
  await connection();
  const noStore = { "Cache-Control": "no-store" };

  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ ok: false }, { status: 503, headers: noStore });

  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ ok: false }, { status: 401, headers: noStore });
  }

  const { error } = await supabaseAdmin().from("groups").select("id", { count: "exact", head: true }).limit(1);
  if (error) return Response.json({ ok: false }, { status: 500, headers: noStore });
  return Response.json({ ok: true }, { headers: noStore });
}
