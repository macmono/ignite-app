// The weekly campfire: each fellowship group's fire grows as its young people read
// this week (Monday to Sunday, Sydney time), and one Ignite-wide fire is made from
// everyone's reading. The database (rpc campfire_week) returns only a size per fire,
// never counts or names of people, already in the groups' normal order.
//
// Never sort fires by size and never compare groups in words: no "top group", no ranking.
// The Supabase client is passed in (see campfire-view.tsx), so this file stays plain and testable.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export type FireLevel = 0 | 1 | 2 | 3;

export type GroupFire = { groupId: string; name: string; level: FireLevel; isMine: boolean };

export type Campfire = { ignite: FireLevel; groups: GroupFire[] };

export type CampfireRow = Database["public"]["Functions"]["campfire_week"]["Returns"][number];

/** Short words for each size, shown under a fire. */
export const LEVEL_WORDS: Record<FireLevel, string> = {
  0: "Embers",
  1: "Small fire",
  2: "Burning steady",
  3: "Blazing",
};

/** A gentle line for each size. Never compares one group with another. */
export const LEVEL_LINES: Record<FireLevel, string> = {
  0: "Every reading adds a spark.",
  1: "A small fire is going. Every reading helps it grow.",
  2: "The fire is burning steady. Keep it going together.",
  3: "The fire is blazing this week. Keep reading together.",
};

// How each size reads aloud, after "… fire is".
const LEVEL_SPOKEN: Record<FireLevel, string> = {
  0: "glowing embers",
  1: "a small, growing flame",
  2: "burning steady",
  3: "blazing",
};

/** Plain-words label for a fire picture, e.g. "Your group’s fire is burning steady this week". */
export function fireLabel(whose: string, level: FireLevel): string {
  return `${whose} is ${LEVEL_SPOKEN[level]} this week`;
}

/** Anything unexpected from the database becomes embers: a fire is never "out". */
export function toLevel(value: unknown): FireLevel {
  const n = typeof value === "number" ? Math.round(value) : NaN;
  if (n >= 3) return 3;
  if (n === 2 || n === 1) return n;
  return 0;
}

/**
 * Splits the rows into the Ignite fire and the group fires, keeping the order the
 * database sent (the groups' normal order). A missing Ignite row shows embers.
 */
export function toCampfire(rows: readonly CampfireRow[] | null | undefined): Campfire {
  let ignite: FireLevel = 0;
  const groups: GroupFire[] = [];
  for (const row of rows ?? []) {
    if (row.group_id === null) {
      ignite = toLevel(row.level);
    } else {
      groups.push({ groupId: row.group_id, name: row.group_name, level: toLevel(row.level), isMine: row.is_mine === true });
    }
  }
  return { ignite, groups };
}

/** This week's campfire, as the signed-in person (the database's access rules apply). */
export async function loadCampfire(supabase: SupabaseClient<Database>): Promise<Campfire> {
  const { data, error } = await supabase.rpc("campfire_week");
  if (error) throw new Error("Couldn’t load the campfire just now.");
  return toCampfire(data);
}
