import { z } from "zod";
// Relative import: Vitest has no "@/" alias in this project.
import { addDays, weekStart } from "../../../../lib/dates";

export type WeekChoice = "this" | "next";

/** Leaders plan this week or next week only. */
export function parseWeekChoice(value: unknown): WeekChoice {
  return value === "next" ? "next" : "this";
}

/** Monday of the chosen week, from today's Sydney date. */
export function planWeekStart(today: string, which: WeekChoice): string {
  const monday = weekStart(today);
  return which === "next" ? addDays(monday, 7) : monday;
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

/** A short preview of a verse: "6 Be anxious for nothing, but in everything…" */
export function versePreview(v: { n: number; text: string } | undefined, max = 90): string | null {
  if (!v) return null;
  const text = v.text.length > max ? `${v.text.slice(0, max).replace(/\s+\S*$/, "")}…` : v.text;
  return `${v.n} ${text}`;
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
