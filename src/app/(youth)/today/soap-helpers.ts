import { z } from "zod";

export type Step = { letter: string; title: string; prompt: string; notebook: string; questions: [string, string, string] };

// Wording from the prototype's STEPS.
export const STEPS: Step[] = [
  {
    letter: "S",
    title: "Scripture",
    prompt: "Read it slowly, twice. Tap the verse that stands out to you.",
    notebook: "Copy that verse out by hand.",
    questions: ["Which word or idea repeats?", "Who is speaking, and to whom?", "Read it aloud. What did you notice this time?"],
  },
  {
    letter: "O",
    title: "Observation",
    prompt: "What is actually going on here?",
    notebook: "Write two things you notice.",
    questions: ["What does it tell you about God?", "Is there a command or a promise?", "What comes just before and after it?"],
  },
  {
    letter: "A",
    title: "Application",
    prompt: "What does it mean for your week?",
    notebook: "Write one thing you will do, and when.",
    questions: ["What are you worried about right now?", "Is there something to start or stop?", "Who could you encourage?"],
  },
  {
    letter: "P",
    title: "Prayer",
    prompt: "Talk to God about what you wrote.",
    notebook: "Write a short prayer in your own words.",
    questions: ["What can you thank God for?", "What do you need help with?", "Who else needs prayer?"],
  },
];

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
