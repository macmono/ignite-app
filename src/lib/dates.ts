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

/** True for a real calendar date written "YYYY-MM-DD" (not "2026-02-30", not "2026-1-5"). */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** "Monday" for a "YYYY-MM-DD" date. */
export function weekdayName(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", weekday: "long" });
}

/** "Wed 30 Dec" */
export function shortDay(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-AU", { timeZone: "UTC", ...o });
  return `${part({ weekday: "short" }).replace(",", "")} ${part({ day: "numeric" })} ${part({ month: "short" })}`;
}

/** "Wednesday 30 December" */
export function longDay(day: string): string {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-AU", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
}

/** "Today", "Yesterday", "3 days ago" or "30 Dec" for a timestamp. */
export function ago(iso: string, now: Date = new Date()): string {
  const days = Math.floor((Date.parse(todaySydney(now)) - Date.parse(todaySydney(new Date(iso)))) / 864e5);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return new Date(iso).toLocaleDateString("en-AU", { timeZone: TZ, day: "numeric", month: "short" });
}

/** "Today", "Yesterday" or "Mon 28 Dec" for a "YYYY-MM-DD" day (with the year when it isn't this year). */
export function dayHeading(day: string, today: string): string {
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  const d = new Date(`${day}T12:00:00Z`);
  const parts = new Intl.DateTimeFormat("en-AU", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" })
    .formatToParts(d)
    .reduce<Record<string, string>>((acc, p) => ({ ...acc, [p.type]: p.value }), {});
  const base = `${parts.weekday} ${parts.day} ${parts.month}`;
  return day.slice(0, 4) === today.slice(0, 4) ? base : `${base} ${parts.year}`;
}

/** "3:45 pm", Sydney time, for a timestamp. */
export function timeSydney(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-AU", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
}
