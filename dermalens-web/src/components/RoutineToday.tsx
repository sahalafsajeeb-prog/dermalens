"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronRight, Droplets, FlaskConical, Milk, Sun } from "lucide-react";
import { useAccount } from "@/components/AccountProvider";
import { useApp } from "@/components/AppProvider";
import { stepId, type Period } from "@/components/StepList";
import { StepPhoto } from "@/components/StepPhoto";
import { Button } from "@/components/ui";
import { localDate } from "@/lib/followups";
import { shelfNotices } from "@/lib/shelf";
import type { RoutineStep, StepRole } from "@/lib/types";

const CARD = "min-w-0 rounded-lg border border-line bg-surface";

/** General tips, one a day. */
const TIPS = [
  "Pat products on gently. Rubbing can irritate skin.",
  "Moisturise while your skin is still slightly damp.",
  "Use lukewarm water. Hot water dries skin.",
  "Go from the thinnest texture to the thickest, with sunscreen last.",
  "Take sunscreen down to your neck and ears.",
  "Add one new product at a time, so you can tell what suits you.",
  "If something stings, burns or causes a rash, stop using it.",
];

const OVERVIEW: { label: string; roles: (StepRole | "OTHER")[]; Icon: typeof Sun }[] = [
  { label: "Cleanse", roles: ["CLEANSER"], Icon: Droplets },
  { label: "Treat", roles: ["TREATMENT_SERUM", "HYDRATING_SERUM", "OTHER"], Icon: FlaskConical },
  { label: "Moisturise", roles: ["MOISTURISER"], Icon: Milk },
  { label: "Protect", roles: ["SUNSCREEN"], Icon: Sun },
];

const detail = (s: RoutineStep) => s.productName ?? s.category?.name ?? "";

/** What to do now, in three parts: the routine at a glance, its overview, and today's list. */
export function RoutineToday() {
  const { routine, details, doneToday, toggleStep } = useApp();
  const { profile } = useAccount();
  const [tab, setTab] = useState<"today" | "upcoming" | "completed">("today");
  const now = new Date();
  const hour = now.getHours();
  const period: Period = hour < 16 ? "am" : "pm";
  const word = period === "am" ? "morning" : "evening";
  const steps = period === "am" ? routine.morning : routine.evening;
  const isDone = (p: Period, s: RoutineStep) => doneToday.includes(stepId(p, s));
  const left = steps.filter((s) => !isDone(period, s));
  const next = left[0];
  const completed = (["am", "pm"] as const).flatMap((p) =>
    (p === "am" ? routine.morning : routine.evening).filter((s) => isDone(p, s)).map((s) => ({ p, s })),
  );
  const notices = shelfNotices(details.shelf, localDate(now));
  const firstName = profile?.fullName.trim().split(/\s+/)[0];

  const status = (s: RoutineStep): { text: string; dot: string } => {
    const n = s.shelfId ? notices.find((x) => x.item.id === s.shelfId) : undefined;
    if (n) return { text: n.kind.startsWith("patch") ? "Patch test" : n.kind === "low" ? "Nearly finished" : "Run out?", dot: "bg-danger" };
    return isDone(period, s) ? { text: "Done", dot: "bg-[#2fa37a]" } : { text: "To do", dot: "bg-muted" };
  };
  const tickable = (p: Period, s: RoutineStep) => {
    const done = isDone(p, s);
    return (
      <button
        type="button"
        aria-pressed={done}
        aria-label={`${s.title}, done today`}
        onClick={() => toggleStep(stepId(p, s))}
        className="group grid size-12 shrink-0 place-items-center rounded-full"
      >
        <span
          className={`grid size-8 place-items-center rounded-full border-2 transition-colors duration-200 ${
            done ? "border-primary bg-primary text-on-primary" : "border-muted/50 text-transparent group-hover:bg-tint"
          }`}
        >
          <Check size={17} strokeWidth={3} aria-hidden />
        </span>
      </button>
    );
  };
  const row = (p: Period, s: RoutineStep, sub: string, tick = true) => (
    <li key={stepId(p, s)} className={`flex items-center gap-3.5 p-2.5 ${CARD}`}>
      <StepPhoto role={s.role} productId={s.productId} className="size-16" />
      <div className="min-w-0 flex-1">
        <p className="leading-snug font-bold">{s.title}</p>
        {sub ? <p className="mt-0.5 truncate text-[0.875rem] text-muted">{sub}</p> : null}
      </div>
      {tick ? tickable(p, s) : null}
    </li>
  );
  const upcoming = period === "am" ? routine.evening.filter((s) => !isDone("pm", s)) : routine.morning;

  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col rounded-lg bg-tint p-5 sm:p-6">
        <h1 className="text-[clamp(1.75rem,3vw,2.25rem)] leading-[1.15]">
          <span className="font-medium">{hour < 12 ? "Good morning" : hour < 16 ? "Good afternoon" : "Good evening"}</span>
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="tabular mt-2 leading-relaxed text-muted">
          {left.length ? `${left.length} of ${steps.length} steps left this ${word}.` : `That's your ${word} routine done.`}
        </p>

        <div className="mt-5 flex items-center justify-between gap-3">
          <h2 className="text-[1.1875rem]">My routine</h2>
          <a href="#daily" className="inline-flex min-h-11 items-center font-semibold text-primary underline">
            See all
          </a>
        </div>
        <ul role="list" aria-label={`${word} steps`} tabIndex={0} className="-mx-5 mt-1 flex snap-x gap-3 overflow-x-auto px-5 pb-3 sm:-mx-6 sm:px-6">
          {steps.map((s) => {
            const st = status(s);
            return (
              <li key={stepId(period, s)} className={`w-34 shrink-0 snap-start p-2.5 ${CARD}`}>
                <StepPhoto role={s.role} productId={s.productId} className="w-full" />
                <p className="mt-2.5 line-clamp-2 min-h-[2.6em] text-[0.9375rem] leading-[1.3] font-bold">{s.title}</p>
                <p className="mt-1.5 flex items-center gap-1.5 text-[0.8125rem] text-muted">
                  <span aria-hidden className={`size-2 shrink-0 rounded-full ${st.dot}`} />
                  {st.text}
                </p>
              </li>
            );
          })}
        </ul>

        <h2 className="mt-auto pt-3 text-[1.1875rem]">Next up</h2>
        {next ? (
          <a href="#daily" className={`mt-2.5 flex items-center gap-3.5 p-2.5 hover:border-primary ${CARD}`}>
            <StepPhoto role={next.role} productId={next.productId} className="size-14" />
            <span className="min-w-0 flex-1">
              <span className="block leading-snug font-bold">{next.title}</span>
              <span className="block truncate text-[0.875rem] text-muted">{detail(next) || `This ${word}`}</span>
            </span>
            <ChevronRight size={20} aria-hidden className="mr-2 shrink-0 text-muted" />
          </a>
        ) : (
          <p className={`mt-2.5 p-4 ${CARD}`}>{period === "am" ? "Your evening steps are next." : "Nothing left today."}</p>
        )}
      </div>

      <section aria-labelledby="now-title" className={`flex flex-col overflow-hidden ${CARD}`}>
        <div className="relative min-h-64 flex-1">
          <Image src="/photos/hero-routine-phone.webp" alt="" fill unoptimized priority sizes="(min-width: 64rem) 33vw, 100vw" className="object-cover object-[70%_60%]" />
          {/* The photo is light in every theme, so the words on it keep fixed colours. */}
          <div className="relative p-5 text-[#3a1a24] sm:p-6">
            <h2 id="now-title" className="max-w-[9ch] text-[2rem] leading-[1.1]">
              {period === "am" ? "Morning routine" : "Evening routine"}
            </h2>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1 text-[0.875rem] font-semibold">
              <span aria-hidden className="size-2 rounded-full bg-[#2fa37a]" />
              {details.plan?.active ? "Made by you" : "Generated for you"}
            </p>
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <h3 className="font-bold">Care overview</h3>
          <ul role="list" className="mt-3 grid grid-cols-4 gap-2 text-center">
            {OVERVIEW.map(({ label, roles, Icon }) => {
              const n = steps.filter((s) => roles.includes(s.role)).length;
              return (
                <li key={label} className={n ? "" : "text-muted"}>
                  <span className={`mx-auto grid size-12 place-items-center rounded-full ${n ? "bg-tint text-primary" : "border border-dashed border-line"}`}>
                    <Icon size={21} aria-hidden />
                  </span>
                  <span className="mt-1.5 block text-[0.8125rem] leading-tight font-semibold">{label}</span>
                  <span className="tabular block text-[0.8125rem] leading-snug text-muted">{n ? `${n} step${n === 1 ? "" : "s"}` : label === "Protect" && period === "pm" ? "Morning" : "None"}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-4 rounded-md bg-sunk p-4">
            <h3 className="text-[0.9375rem] font-bold">Care tip</h3>
            <p className="mt-0.5 text-[0.9375rem] leading-snug">{TIPS[Math.floor(now.getTime() / 86_400_000) % TIPS.length]}</p>
          </div>
          <Button className="mt-4 min-h-14 w-full" disabled={!left.length} onClick={() => left.forEach((s) => toggleStep(stepId(period, s)))}>
            {left.length ? (
              "Log routine"
            ) : (
              <>
                <Check size={18} strokeWidth={2.5} aria-hidden /> Logged for this {word}
              </>
            )}
          </Button>
        </div>
      </section>

      <section aria-labelledby="today-title" className="flex min-w-0 flex-col rounded-lg bg-dusk p-5 sm:p-6 md:max-lg:col-span-2">
        <h2 id="today-title" className="text-[1.75rem] leading-tight">
          Today
        </h2>
        <div role="radiogroup" aria-label="Show" className="mt-4 grid grid-cols-3 rounded-md bg-surface p-1">
          {(
            [
              ["today", "Today"],
              ["upcoming", "Upcoming"],
              ["completed", "Completed"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-11 rounded-md px-1 text-[0.875rem] font-semibold transition-colors duration-200 ${tab === id ? "bg-primary text-on-primary" : "text-muted hover:text-ink"}`}
            >
              {label}
            </button>
          ))}
        </div>
        {/* A long list scrolls here on wide screens, so the three panels stay level. */}
        <ul role="list" aria-label="Steps" tabIndex={0} className="mt-4 space-y-3 lg:max-h-[25.5rem] lg:overflow-y-auto">
          {tab === "today" ? steps.map((s) => row(period, s, detail(s))) : null}
          {tab === "upcoming" ? upcoming.map((s) => row(period === "am" ? "pm" : "am", s, period === "am" ? "This evening" : "Tomorrow morning", false)) : null}
          {tab === "completed" ? completed.map(({ p, s }) => row(p, s, p === "am" ? "Morning" : "Evening")) : null}
        </ul>
        {(tab === "completed" && !completed.length) || (tab === "upcoming" && !upcoming.length) ? (
          <p className={`p-4 ${CARD}`}>{tab === "completed" ? "Nothing ticked yet today." : "Nothing else today."}</p>
        ) : null}
        <div className="mt-auto pt-4">
          <Link href="/ingredients" className={`flex items-stretch overflow-hidden hover:border-primary ${CARD}`}>
            <span className="flex-1 p-4">
              <span className="block font-bold">Ingredient guide</span>
              <span className="mt-1 block text-[0.875rem] leading-snug text-muted">What common ingredients do, and when to be careful.</span>
              <span className="mt-2 block text-[0.9375rem] font-semibold text-primary underline">Explore</span>
            </span>
            <span className="relative w-28 shrink-0">
              <Image src="/photos/explore/ingredients.webp" alt="" fill unoptimized sizes="7rem" className="object-cover" />
            </span>
          </Link>
        </div>
      </section>
    </div>
  );
}
