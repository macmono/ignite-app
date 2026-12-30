import { z } from "zod";
// Relative import: Vitest has no "@/" alias in this project.
import { addDays, weekStart } from "../../../../lib/dates";

/** How many weeks ahead leaders can plan: this week and the next three (user testing asked for a month). */
export const PLAN_WEEKS = 4;
/** 0 = this week, 1 = next week, up to PLAN_WEEKS - 1. */
export type WeekChoice = 0 | 1 | 2 | 3;

/** "?week=2" → 2. Old links ("next") still work; anything else is this week. */
export function parseWeekChoice(value: unknown): WeekChoice {
  if (value === "next") return 1;
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n < PLAN_WEEKS ? (n as WeekChoice) : 0;
}

/** Monday of the chosen week, from today's Sydney date. */
export function planWeekStart(today: string, which: WeekChoice): string {
  return addDays(weekStart(today), 7 * which);
}

/** Chip label for a week: "This week", "Next week", "11 Jan". */
export function weekChipLabel(today: string, which: WeekChoice): string {
  if (which === 0) return "This week";
  if (which === 1) return "Next week";
  return dayLabel(planWeekStart(today, which)).slice(4);
}

const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Mon 28 Dec" for a "YYYY-MM-DD" date. */
export function dayLabel(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  return `${DOW[(d.getUTCDay() + 6) % 7]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}`;
}

/** "28 December" */
export function dayMonth(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  return `${d.getUTCDate()} ${MONTH[d.getUTCMonth()]}`;
}

/** The first few words of a verse, no number: "Be anxious for nothing, but in every…" */
export function versePreview(v: { n: number; text: string } | undefined, maxWords = 8): string | null {
  if (!v) return null;
  const words = v.text.trim().split(/\s+/);
  return words.length > maxWords ? `${words.slice(0, maxWords).join(" ")}…` : words.join(" ");
}

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, { error: `Keep the ${label} to ${max} characters or fewer.` })
    .transform((s) => (s === "" ? null : s));

export const youthNightSchema = z.object({
  challenge: optionalText(140, "challenge"),
  talk: optionalText(240, "talk line"),
});

/** A day's optional "Question for today": up to 140 characters, blank means none. */
export const dayQuestionSchema = optionalText(140, "question");

/** The log line for a saved week: "Set the plan for the week of 28 December: 5 passages, 2 questions". */
export function planLogDetail(weekOf: string, passages: number, questions: number): string {
  const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`;
  const parts = [plural(passages, "passage")];
  if (questions > 0) parts.push(plural(questions, "question"));
  return `Set the plan for the week of ${weekOf}: ${parts.join(", ")}`;
}
