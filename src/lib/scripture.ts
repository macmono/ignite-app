import "server-only";
import { apiBiblePassageId, asVerses, MAX_VERSES, parseNumberedText, parseReference, type ParsedRef, type Verse } from "@/lib/bible";
export { NIV_NOTICE } from "@/lib/bible";
import { createBackoff } from "@/lib/backoff";
import { env } from "@/lib/env";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServer } from "@/lib/supabase/server";

// The app reads the NIV 2011 through API.Bible (Starter plan, non-commercial). Biblica owns the text.
export const TRANSLATION = "NIV";
export const NIV_BIBLE_ID = "78a9f6124f344018-01";

// API.Bible requires stored text to be refreshed at least every 30 days (Terms §11). Refresh well before.
const REFRESH_AFTER_DAYS = 14;
const MAX_AGE_DAYS = 30;

// After a failed fetch, reading screens wait 5 minutes before asking API.Bible for that passage
// again, so an outage doesn't turn every page view into a request (free plan: 5,000 a month).
// Kept in memory, so each server instance has its own list and it resets on a cold start; that
// still cuts an outage down to a few requests per instance. Leaders saving the plan always try.
const fetchBackoff = createBackoff(5 * 60_000);

export type ReadingPassage = {
  verses: Verse[];
  /** API.Bible usage token; the reading screen reports it when it shows the text (Terms §3.3). */
  fumsToken: string | null;
};

export type FetchResult = { ok: true; verses: Verse[]; fumsToken: string | null } | { ok: false; error: string };

/** Fetches a passage from API.Bible. Server-side only: the key never reaches the browser. */
export async function fetchNiv(ref: ParsedRef): Promise<FetchResult> {
  const e = env();
  const url =
    `${e.API_BIBLE_URL}/v1/bibles/${NIV_BIBLE_ID}/passages/${encodeURIComponent(apiBiblePassageId(ref))}` +
    "?content-type=text&include-verse-numbers=true&include-titles=false&include-notes=false&include-chapter-numbers=false";
  try {
    const res = await fetch(url, { headers: { "api-key": e.API_BIBLE_KEY }, cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (res.status === 404 || res.status === 400) return { ok: false, error: `Couldn’t find ${ref.ref}. Check the chapter and verses.` };
    if (!res.ok) return { ok: false, error: `Couldn’t get the Bible text for ${ref.ref}. Try again in a minute.` };
    const json = (await res.json()) as { data?: { content?: string }; meta?: { fumsToken?: string } };
    const verses = parseNumberedText(json.data?.content ?? "");
    if (verses.length === 0) return { ok: false, error: `Couldn’t find the text for ${ref.ref}.` };
    if (verses.length > MAX_VERSES) {
      return { ok: false, error: `${ref.ref} has ${verses.length} verses. Pick up to ${MAX_VERSES}, like “${ref.book} ${ref.chapter}:1–8”.` };
    }
    return { ok: true, verses, fumsToken: json.meta?.fumsToken ?? null };
  } catch {
    return { ok: false, error: `Couldn’t reach the Bible text service for ${ref.ref}. Try again in a minute.` };
  }
}

/** Fetches and stores (or refreshes) a passage. Uses the server key, so a reading screen can refresh it too. */
export async function storePassage(ref: ParsedRef): Promise<FetchResult> {
  const r = await fetchNiv(ref);
  if (r.ok) {
    fetchBackoff.succeeded(ref.ref);
    await supabaseAdmin()
      .from("passages")
      .upsert(
        { ref: ref.ref, translation: TRANSLATION, verses: r.verses, fums_token: r.fumsToken, fetched_at: new Date().toISOString() },
        { onConflict: "ref,translation" },
      );
  }
  return r;
}

const ageDays = (iso: string) => (Date.now() - Date.parse(iso)) / 864e5;

/**
 * The text for a reading. Uses the stored passage, refreshing it when it is over 14 days old
 * or missing. Stored text older than 30 days is never shown (API.Bible's terms).
 * Returns no verses if the text can't be had right now. After a failed fetch it waits
 * 5 minutes before trying that passage again, serving stored text (up to 30 days) meanwhile.
 */
export async function readingPassage(refText: string): Promise<ReadingPassage> {
  const supabase = await supabaseServer();
  const { data: row } = await supabase
    .from("passages")
    .select("verses, fums_token, fetched_at")
    .eq("ref", refText)
    .eq("translation", TRANSLATION)
    .maybeSingle();

  if (!row || ageDays(row.fetched_at) > REFRESH_AFTER_DAYS) {
    const parsed = parseReference(refText);
    if (parsed.ok && !fetchBackoff.blocked(parsed.value.ref, Date.now())) {
      const fresh = await storePassage(parsed.value);
      if (fresh.ok) return { verses: fresh.verses, fumsToken: fresh.fumsToken };
      fetchBackoff.failed(parsed.value.ref, Date.now());
    }
  }
  if (row && ageDays(row.fetched_at) <= MAX_AGE_DAYS) {
    return { verses: asVerses(row.verses), fumsToken: row.fums_token };
  }
  return { verses: [], fumsToken: null };
}
