import { z } from "zod";
// Relative import: Vitest has no "@/" alias in this project.
import { addDays, isIsoDate, weekStart } from "../../../lib/dates";

// Which days a young person can read and save. Days are "YYYY-MM-DD" in Sydney time.
// The database checks the same window (days_insert rule, migration 20261231030000); this copy
// only decides what the screens offer and gives a friendly message before the database says no.

/** A reading day sent from the browser: a real "YYYY-MM-DD" date, nothing else. */
export const readingDaySchema = z.string().refine(isIsoDate, { error: "That isn’t a day we know." });

/**
 * Days a reading can be saved for: Monday of this week up to today, plus yesterday (so a
 * Sunday reading finished after midnight still counts). Never a future day.
 */
export function canSaveReadingDay(day: string, today: string): boolean {
  if (!isIsoDate(day) || !isIsoDate(today)) return false;
  return day <= today && (day >= weekStart(today) || day === addDays(today, -1));
}

/** An earlier day of this week (Monday up to yesterday): one you can open to catch up. */
export function isCatchUpDay(day: string, today: string): boolean {
  return isIsoDate(day) && isIsoDate(today) && day < today && day >= weekStart(today);
}

export type ReadingDayChoice =
  | { ok: true; day: string; catchUp: boolean }
  | { ok: false; reason: "other-week" | "no-passage" };

/**
 * Which day the reading screen shows, from its ?day= value. No value (or today) means today.
 * An earlier day this week that had a passage is a catch-up. Anything else is refused.
 */
export function chooseReadingDay(raw: unknown, today: string, hasPassage: (day: string) => boolean): ReadingDayChoice {
  if (raw === undefined || raw === "" || raw === today) return { ok: true, day: today, catchUp: false };
  if (typeof raw !== "string" || !isCatchUpDay(raw, today)) return { ok: false, reason: "other-week" };
  if (!hasPassage(raw)) return { ok: false, reason: "no-passage" };
  return { ok: true, day: raw, catchUp: true };
}

/** The link to catch up on an earlier day this week. */
export function catchUpHref(day: string): string {
  return `/today/read?day=${day}`;
}
