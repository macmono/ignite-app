import "server-only";
import type { Youth } from "@/lib/auth";
import type { Database } from "@/lib/database.types";
import type { supabaseServer } from "@/lib/supabase/server";
import type { Audience, PrayerStatus } from "./prayer-rules";

type Client = Awaited<ReturnType<typeof supabaseServer>>;
type Row = Pick<
  Database["public"]["Tables"]["prayer_requests"]["Row"],
  "id" | "author_id" | "group_id" | "audience" | "status" | "body" | "created_at" | "hidden_at"
>;

export const PRAYER_COLUMNS = "id, author_id, group_id, audience, status, body, created_at, hidden_at" as const;

export type PrayerCard = {
  id: string;
  body: string;
  audience: Audience;
  status: PrayerStatus;
  createdAt: string;
  mine: boolean;
  hidden: boolean;
  authorName: string;
  authorAvatar: string | null;
  groupName: string;
  replies: { id: string; who: string; body: string; edited: boolean; mine: boolean }[];
  /** A group leader may reply: Leaders-only requests, and requests in their own group. */
  canReply: boolean;
  praying: { names: string[]; me: boolean; others: boolean };
};

/**
 * Adds names, group names, leader replies and who's praying to request rows.
 * Everything is read as the signed-in person, so the access rules decide what shows.
 * Names come from `people`, which only lists your group and the leaders.
 */
export async function toCards(supabase: Client, me: Youth, rows: Row[]): Promise<PrayerCard[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);

  const [replies, praying, groups] = await Promise.all([
    supabase.from("prayer_replies").select("id, prayer_id, author_id, body, created_at, edited_at").in("prayer_id", ids).order("created_at"),
    supabase.from("prayer_praying").select("prayer_id, member_id").in("prayer_id", ids),
    supabase.from("groups").select("id, name"),
  ]);
  if (replies.error || praying.error || groups.error) throw new Error("Couldn’t load prayer requests just now.");

  const personIds = new Set<string>([
    ...rows.map((r) => r.author_id),
    ...replies.data.map((r) => r.author_id),
    ...praying.data.map((p) => p.member_id),
  ]);
  personIds.delete(me.memberId);
  const people = personIds.size
    ? await supabase.from("people").select("id, display_name, role, avatar").in("id", [...personIds])
    : { data: [], error: null };
  if (people.error) throw new Error("Couldn’t load prayer requests just now.");

  const avatarOf = new Map(people.data.filter((p) => p.id).map((p) => [p.id as string, p.avatar]));
  const nameOf = new Map(people.data.filter((p) => p.id && p.display_name).map((p) => [p.id as string, p.display_name as string]));
  const groupOf = new Map(groups.data.map((g) => [g.id, g.name]));

  return rows.map((r) => {
    const mine = r.author_id === me.memberId;
    const groupName = groupOf.get(r.group_id) ?? "Ignite";
    const prayers = praying.data.filter((p) => p.prayer_id === r.id);
    const names: string[] = [];
    let others = false;
    for (const p of prayers) {
      if (p.member_id === me.memberId) continue;
      const n = nameOf.get(p.member_id);
      if (n) names.push(n);
      else others = true;
    }
    return {
      id: r.id,
      body: r.body,
      audience: r.audience,
      status: r.status,
      createdAt: r.created_at,
      mine,
      hidden: r.hidden_at !== null,
      authorName: mine ? me.displayName : (nameOf.get(r.author_id) ?? `Someone in ${groupName}`),
      authorAvatar: mine ? me.avatar : (avatarOf.get(r.author_id) ?? null),
      groupName,
      replies: replies.data
        .filter((x) => x.prayer_id === r.id)
        .map((x) => ({
          id: x.id,
          who: x.author_id === me.memberId ? "You (leader)" : `${nameOf.get(x.author_id) ?? "A leader"} (leader)`,
          body: x.body,
          edited: x.edited_at !== null,
          mine: x.author_id === me.memberId,
        })),
      canReply:
        me.isGroupLeader && !mine && r.status !== "waiting" &&
        (r.audience === "leaders" || (r.audience === "group" && r.group_id === me.groupId)),
      praying: { names: names.sort((a, b) => a.localeCompare(b)), me: prayers.some((p) => p.member_id === me.memberId), others },
    };
  });
}
