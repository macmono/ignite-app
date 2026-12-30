// Dates in Sydney time. Dates without a time are "YYYY-MM-DD" strings, as Postgres `date` returns them.
// These read the clock, so call them in Server Actions or behind <Suspense>, never in a static shell.

const TZ = "Australia/Sydney";

/** Today's date in Sydney, as "YYYY-MM-DD". */
export function todaySydney(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
}

/** Adds whole days to a "YYYY-MM-DD" date. */
export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Monday of the week containing `day` ("YYYY-MM-DD"). */
export function weekStart(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
  return addDays(day, -dow);
}

/** The 7 dates Monday to Sunday of the week containing `day`. */
export function weekDays(day: string): string[] {
  const start = weekStart(day);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** "Wednesday 30 December" */
export function longDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
}

/** "30 Dec 2026" */
export function shortDate(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
}

/** "Today", "Yesterday", "3 days ago" or "30 Dec" for a timestamp. */
export function ago(iso: string, now: Date = new Date()): string {
  const days = Math.floor((Date.parse(todaySydney(now)) - Date.parse(todaySydney(new Date(iso)))) / 864e5);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-AU", { timeZone: TZ, day: "numeric", month: "short" });
}
