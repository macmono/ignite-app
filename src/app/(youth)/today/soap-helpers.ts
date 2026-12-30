import { z } from "zod";
// Relative import: Vitest has no "@/" alias in this project.
import { parseReference } from "../../../lib/bible";

export type Step = { letter: string; title: string; prompt: string; notebook: string; questions: [string, string, string] };

// Wording from the prototype's STEPS. The questions fit each step: Scripture = reading and
// choosing a verse, Observation = what the text says, Application = what it means for my week,
// Prayer = answering God.
export const STEPS: Step[] = [
  {
    letter: "S",
    title: "Scripture",
    prompt: "Read it slowly, twice. Tap the verse that stands out to you.",
    notebook: "Copy that verse out by hand.",
    questions: [
      "Read it out loud. Which words stand out this time?",
      "Which verse would you most like to remember this week?",
      "Is there a word or line you don’t get? Mark it to ask a leader.",
    ],
  },
  {
    letter: "O",
    title: "Observation",
    prompt: "What is actually going on here?",
    notebook: "Write two things you notice.",
    questions: [
      "Who is speaking, who are they talking to, and where are they?",
      "Which words or ideas repeat? Is there a command or a promise?",
      "What happens just before and just after your verse?",
    ],
  },
  {
    letter: "A",
    title: "Application",
    prompt: "What does it mean for your week?",
    notebook: "Write one thing you will do, and when.",
    questions: [
      "What does this show you about God, and how does that change your week?",
      "Is there something to start, stop or keep doing?",
      "Who could you encourage or help this week?",
    ],
  },
  {
    letter: "P",
    title: "Prayer",
    prompt: "Talk to God about what you wrote.",
    notebook: "Write a short prayer in your own words.",
    questions: [
      "What can you thank God for in this reading?",
      "What’s worrying you? Tell God and ask for help.",
      "Who else could you pray for today?",
    ],
  },
];

export type Nudge = { text: string; fromLeaders: boolean };

/** The questions for a step: the leaders' question for the day first (if any), then the step's own. */
export function nudgesFor(step: Step, leaderQuestion?: string | null): Nudge[] {
  const own = step.questions.map((text) => ({ text, fromLeaders: false }));
  const q = leaderQuestion?.trim();
  return q ? [{ text: q, fromLeaders: true }, ...own] : own;
}

export const STARTERS = ["God is…", "This week I will…", "I’m thankful for…", "A question I have…"] as const;

export const CONSENT_PAUSED = "Posting is paused until a leader has your renewed consent form. Reading still counts.";

/** Adds or removes a verse number from the picked list, keeping it sorted. */
export function togglePick(picked: number[], n: number): number[] {
  return picked.includes(n) ? picked.filter((x) => x !== n) : [...picked, n].sort((a, b) => a - b);
}

/** The picked verses, or the whole passage if none were picked. */
export function versesToQuote<T extends { n: number }>(verses: T[], picked: number[]): T[] {
  const chosen = verses.filter((v) => picked.includes(v.n));
  return chosen.length ? chosen : verses;
}

/** True when someone picked some verses but not all: then they can open the whole passage. */
export function canShowWhole(verses: { n: number }[], picked: number[]): boolean {
  const chosen = verses.filter((v) => picked.includes(v.n)).length;
  return chosen > 0 && chosen < verses.length;
}

/** Every verse of the passage, each marked with whether it was picked. */
export function markChosen<T extends { n: number }>(verses: T[], picked: number[]): (T & { chosen: boolean })[] {
  return verses.map((v) => ({ ...v, chosen: picked.includes(v.n) }));
}

/** Puts a starter at the front of the post, replacing any starter already there. */
export function applyStarter(text: string, starter: string): string {
  let rest = text.trimStart();
  for (const s of STARTERS) {
    if (rest.startsWith(s)) {
      rest = rest.slice(s.length).trimStart();
      break;
    }
  }
  return rest ? `${starter} ${rest}` : `${starter} `;
}

/** Which starter the post begins with, if any. */
export function currentStarter(text: string): string | undefined {
  return STARTERS.find((s) => text.trimStart().startsWith(s));
}

export const postBodySchema = z
  .string({ error: "Write something first, or tap Not today." })
  .trim()
  .min(1, { error: "Write something first, or tap Not today." })
  .max(500, { error: "Keep it to 500 characters or fewer." })
  .refine((s) => !STARTERS.includes(s as (typeof STARTERS)[number]), { error: "Finish your sentence first." });

/**
 * The whole chapter for context, on Bible Gateway (NIV), as a link: no extra text is fetched
 * or stored, so it uses none of the API.Bible quota. Null for a passage that is already a
 * whole chapter, or one we can't read.
 */
export function chapterContext(passageRef: string): { href: string; label: string } | null {
  const r = parseReference(passageRef);
  if (!r.ok || r.value.start === undefined) return null;
  const label = `${r.value.book} ${r.value.chapter}`;
  return { href: `https://www.biblegateway.com/passage/?search=${encodeURIComponent(label)}&version=NIV`, label };
}
