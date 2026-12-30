import "server-only";
import type { Verse } from "@/lib/bible";
import { todaySydney, weekDays } from "@/lib/dates";
import { readingPassage } from "@/lib/scripture";
import { supabaseServer } from "@/lib/supabase/server";
import { chooseReadingDay, isCatchUpDay, type ReadingDayChoice } from "./reading-days";

export type WeekDay = {
  day: string;
  read: boolean;
  isToday: boolean;
  /** An earlier day this week with a passage that hasn't been read: it links to a catch-up. */
  catchUp: boolean;
};

export type TodayPlan = {
  today: string;
  /** The day being read: today, or an earlier day this week when catching up (see `choice`). */
  day: string;
  /** Which day was asked for (?day= on the reading screen) and whether it can be read. */
  choice: ReadingDayChoice;
  ref: string | null;
  /** The leaders' optional question for the day. */
  question: string | null;
  verses: Verse[];
  /** API.Bible usage token for the shown text (reported by the reading screen). */
  fumsToken: string | null;
  challenge: string | null;
  talk: string | null;
  week: WeekDay[];
  readToday: boolean;
};

/**
 * This week's plan and which days the member has read. `day` is the reading screen's ?day=
 * value (an earlier day this week to catch up on); without it, today. With withText, also the
 * passage text (only the reading screen needs it: each fetch counts towards API.Bible's monthly
 * limit). Call after requireYouth().
 */
export async function loadToday(
  memberId: string,
  { withText = false, day: requested }: { withText?: boolean; day?: unknown } = {},
): Promise<TodayPlan> {
  const supabase = await supabaseServer();
  const today = todaySydney();
  const days = weekDays(today);

  const [{ data: plan }, { data: reads }] = await Promise.all([
    supabase.from("reading_plan").select("day, passage_ref, question, challenge, talk").gte("day", days[0]).lte("day", days[6]),
    supabase.from("reading_days").select("day").eq("member_id", memberId).gte("day", days[0]).lte("day", days[6]),
  ]);

  const byDay = new Map((plan ?? []).map((p) => [p.day, p]));
  const hasPassage = (d: string) => !!byDay.get(d)?.passage_ref;
  const choice = chooseReadingDay(requested, today, hasPassage);
  const day = choice.ok ? choice.day : today;

  const todayRow = byDay.get(today);
  const dayRow = byDay.get(day);
  const ref = dayRow?.passage_ref ?? null;
  const youthNight = todayRow?.challenge || todayRow?.talk ? todayRow : (plan ?? []).find((p) => p.challenge || p.talk);

  let verses: Verse[] = [];
  let fumsToken: string | null = null;
  if (ref && withText && choice.ok) ({ verses, fumsToken } = await readingPassage(ref));

  const readDays = new Set((reads ?? []).map((r) => r.day));
  return {
    today,
    day,
    choice,
    ref,
    question: dayRow?.question ?? null,
    verses,
    fumsToken,
    challenge: youthNight?.challenge ?? null,
    talk: youthNight?.talk ?? null,
    week: days.map((d) => ({
      day: d,
      read: readDays.has(d),
      isToday: d === today,
      catchUp: isCatchUpDay(d, today) && hasPassage(d) && !readDays.has(d),
    })),
    readToday: readDays.has(today),
  };
}
