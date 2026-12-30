import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireLeader } from "@/lib/auth";
import { asVerses } from "@/lib/bible";
import { TRANSLATION } from "@/lib/scripture";
import { todaySydney, weekDays } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { PlanForm, type PlanDay } from "./plan-form";
import { dayLabel, dayMonth, parseWeekChoice, PLAN_WEEKS, planWeekStart, versePreview, weekChipLabel, type WeekChoice } from "./plan-helpers";
import styles from "./plan.module.css";

export const metadata: Metadata = { title: "Plan" };

const WEEKS = Array.from({ length: PLAN_WEEKS }, (_, i) => i as WeekChoice);

async function Plan({ searchParams }: { searchParams: PageProps<"/leader/plan">["searchParams"] }) {
  await requireLeader();
  const week = parseWeekChoice((await searchParams).week);
  const today = todaySydney();
  const days = weekDays(planWeekStart(today, week));

  const supabase = await supabaseServer();
  const { data: plan } = await supabase
    .from("reading_plan")
    .select("day, passage_ref, question, challenge, talk")
    .gte("day", days[0])
    .lte("day", days[6]);
  const byDay = new Map((plan ?? []).map((p) => [p.day, p]));
  const refs = [...new Set((plan ?? []).map((p) => p.passage_ref).filter((r): r is string => !!r))];
  const { data: passages } = refs.length
    ? await supabase.from("passages").select("ref, verses").eq("translation", TRANSLATION).in("ref", refs)
    : { data: [] };
  const firstVerse = new Map((passages ?? []).map((p) => [p.ref, versePreview(asVerses(p.verses)[0])]));

  const planDays: PlanDay[] = days.map((day) => {
    const ref = byDay.get(day)?.passage_ref ?? "";
    return {
      day,
      label: dayLabel(day),
      isToday: day === today,
      isPast: day < today,
      ref,
      question: byDay.get(day)?.question ?? "",
      preview: ref ? firstVerse.get(ref) ?? null : null,
    };
  });
  const withYouthNight = (plan ?? []).find((p) => p.challenge || p.talk);

  return (
    <>
      <h1>Reading plan</h1>
      <p className="m">Changes show on youth phones straight away. Earlier days this week can still be changed.</p>
      <nav aria-label="Which week" className="chips">
        {WEEKS.map((w) => (
          <Link
            key={w}
            href={w === 0 ? "/leader/plan" : `/leader/plan?week=${w}`}
            className={`chip-btn ${styles.weekLink}`}
            aria-current={week === w ? "page" : undefined}
          >
            {weekChipLabel(today, w)}
          </Link>
        ))}
      </nav>
      <PlanForm
        key={week}
        week={week}
        weekOf={dayMonth(days[0])}
        days={planDays}
        challenge={withYouthNight?.challenge ?? ""}
        talk={withYouthNight?.talk ?? ""}
      />
    </>
  );
}

export default function Page(props: PageProps<"/leader/plan">) {
  return (
    <Suspense fallback={<p className="m">Loading the plan…</p>}>
      <Plan searchParams={props.searchParams} />
    </Suspense>
  );
}
