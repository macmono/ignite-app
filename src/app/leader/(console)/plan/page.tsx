import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireLeader } from "@/lib/auth";
import { asVerses } from "@/lib/bible";
import { TRANSLATION } from "@/lib/scripture";
import { todaySydney, weekDays } from "@/lib/dates";
import { supabaseServer } from "@/lib/supabase/server";
import { PlanForm, type PlanDay } from "./plan-form";
import { dayLabel, dayMonth, parseWeekChoice, planWeekStart, versePreview } from "./plan-helpers";
import styles from "./plan.module.css";

export const metadata: Metadata = { title: "Plan" };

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
      ref,
      question: byDay.get(day)?.question ?? "",
      preview: ref ? firstVerse.get(ref) ?? null : null,
    };
  });
  const withYouthNight = (plan ?? []).find((p) => p.challenge || p.talk);

  return (
    <>
      <h1>This week’s plan</h1>
      <p>Set a short passage for each day and one challenge for youth night. Changes show on youth phones straight away.</p>
      <nav aria-label="Which week" className="chips">
        <Link href="/leader/plan" className={`chip-btn ${styles.weekLink}`} aria-current={week === "this" ? "page" : undefined}>
          This week
        </Link>
        <Link href="/leader/plan?week=next" className={`chip-btn ${styles.weekLink}`} aria-current={week === "next" ? "page" : undefined}>
          Next week
        </Link>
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
