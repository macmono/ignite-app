import "server-only";
import type { Verse } from "@/lib/bible";
import { todaySydney, weekDays } from "@/lib/dates";
import { readingPassage } from "@/lib/scripture";
import { supabaseServer } from "@/lib/supabase/server";

export type TodayPlan = {
  today: string;
  ref: string | null;
  verses: Verse[];
  /** API.Bible usage token for the shown text (reported by the reading screen). */
  fumsToken: string | null;
  challenge: string | null;
  talk: string | null;
  week: { day: string; read: boolean; isToday: boolean }[];
  readToday: boolean;
};

/**
 * Today's plan and which days this week the member has read. With withText, also the passage
 * text (only the reading screen needs it: each fetch counts towards API.Bible's monthly limit).
 * Call after requireYouth().
 */
export async function loadToday(memberId: string, { withText = false }: { withText?: boolean } = {}): Promise<TodayPlan> {
  const supabase = await supabaseServer();
  const today = todaySydney();
  const days = weekDays(today);

  const [{ data: plan }, { data: reads }] = await Promise.all([
    supabase.from("reading_plan").select("day, passage_ref, challenge, talk").gte("day", days[0]).lte("day", days[6]),
    supabase.from("reading_days").select("day").eq("member_id", memberId).gte("day", days[0]).lte("day", days[6]),
  ]);

  const todayRow = (plan ?? []).find((p) => p.day === today);
  const ref = todayRow?.passage_ref ?? null;
  const youthNight = todayRow?.challenge || todayRow?.talk ? todayRow : (plan ?? []).find((p) => p.challenge || p.talk);

  let verses: Verse[] = [];
  let fumsToken: string | null = null;
  if (ref && withText) ({ verses, fumsToken } = await readingPassage(ref));

  const readDays = new Set((reads ?? []).map((r) => r.day));
  return {
    today,
    ref,
    verses,
    fumsToken,
    challenge: youthNight?.challenge ?? null,
    talk: youthNight?.talk ?? null,
    week: days.map((day) => ({ day, read: readDays.has(day), isToday: day === today })),
    readToday: readDays.has(today),
  };
}
