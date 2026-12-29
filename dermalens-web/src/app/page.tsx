"use client";

import Link from "next/link";
import { Camera, Check, History, ListChecks, MessageCircle, Moon, ShoppingBag, Sun } from "lucide-react";
import { canScan, useApp } from "@/components/AppProvider";
import { Pack } from "@/components/Pack";
import { StepList, stepId, type Period } from "@/components/StepList";
import { ButtonLink, Panel, SectionTitle } from "@/components/ui";

export default function HomePage() {
  const { settings, preferences, routine, suggested, history, doneToday } = useApp();
  const scanOn = canScan(settings);
  const hour = new Date().getHours();
  const period: Period = hour < 16 ? "am" : "pm";
  const steps = period === "am" ? routine.morning : routine.evening;
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const done = steps.map((s) => doneToday.includes(stepId(period, s)));

  const links = [
    { href: "/routine", icon: ListChecks, title: "Full routine", body: "Morning and evening, with reasons" },
    { href: "/store", icon: ShoppingBag, title: "Store", body: "Cleansers, serums, sunscreen" },
    {
      href: "/history",
      icon: History,
      title: "History",
      body: history.length ? `${history.length} saved ${history.length === 1 ? "summary" : "summaries"}` : "Nothing saved yet",
    },
    { href: "/ask", icon: MessageCircle, title: "Ask", body: "Answered online by Gemini" },
  ];

  return (
    <div className="mx-auto grid max-w-[76rem] gap-5 px-4 pt-4 pb-10 sm:px-8 lg:pt-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <section
          aria-labelledby="home-title"
          className="grid flex-1 overflow-hidden rounded-[1.75rem] bg-banner text-banner-ink md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
        >
          <div className="self-center p-7 sm:p-10 md:pr-4">
            <h1 id="home-title" className="text-[clamp(2.25rem,4.4vw,3.375rem)] leading-[1.05] font-extrabold tracking-[-0.03em]">
              {greeting}.
            </h1>
            <p className="mt-4 max-w-[34ch] text-[1.125rem] leading-relaxed">
              {scanOn
                ? "Take a well-lit selfie and DermaLens describes what it can measure, and says so when it can’t."
                : settings.rulesOnlyMode
                  ? "Rules-only mode is on. Your routine comes from your answers, and no photos are used."
                  : "Photo analysis is off. Your routine and the ingredient guide work fully without it."}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {scanOn ? (
                <ButtonLink href="/scan" className="min-h-14 px-7 text-[1.0625rem]">
                  <Camera size={20} strokeWidth={2} aria-hidden />
                  Scan face
                </ButtonLink>
              ) : null}
              {!preferences ? (
                <ButtonLink href="/routine/answers" variant={scanOn ? "onBanner" : "primary"} className="min-h-14">
                  Answer 5 questions
                </ButtonLink>
              ) : null}
              {!scanOn ? (
                <ButtonLink href="/settings" variant="onBanner" className="min-h-14">
                  Change in settings
                </ButtonLink>
              ) : null}
            </div>
            {scanOn ? <p className="mt-4 text-[0.9375rem]">Your photo is never uploaded or saved.</p> : null}
          </div>

          <Shelf period={period}>
            {steps.map((s, i) => (
              <li key={stepId(period, s)} className="relative min-w-0 max-w-[8.5rem] flex-1">
                <Pack role={s.role} className="block h-auto w-full" />
                {done[i] ? (
                  <span className="fade-in absolute right-0 bottom-1 grid size-8 place-items-center rounded-full bg-[#435a22] text-white">
                    <Check size={18} strokeWidth={3} aria-hidden />
                  </span>
                ) : null}
              </li>
            ))}
          </Shelf>
        </section>

        <nav aria-label="Shortcuts" className="grid grid-cols-2 overflow-hidden rounded-[1.5rem] bg-surface md:grid-cols-4">
          {links.map(({ href, icon: Icon, title, body }) => (
            <Link key={href} href={href} className="p-5 transition-colors duration-200 hover:bg-tint">
              <Icon size={24} strokeWidth={2} aria-hidden className="text-primary" />
              <span className="mt-3 block text-[1.0625rem] font-bold">{title}</span>
              <span className="mt-0.5 block text-[0.875rem] leading-snug text-muted">{body}</span>
            </Link>
          ))}
        </nav>
      </div>

      <div className="grid content-start gap-5 md:grid-cols-2 xl:grid-cols-1">
        <Panel aria-labelledby="today-title">
          <div className="flex items-center gap-2.5">
            {period === "am" ? <Sun size={22} strokeWidth={2} aria-hidden /> : <Moon size={22} strokeWidth={2} aria-hidden />}
            <SectionTitle id="today-title">{period === "am" ? "Morning routine" : "Evening routine"}</SectionTitle>
          </div>
          <ProgressRing done={done} />
          <StepList steps={steps} period={period} />
        </Panel>
        <section aria-labelledby="tip-title" className="rounded-[1.5rem] bg-tint p-6">
          <SectionTitle id="tip-title">{period === "am" ? "Before you go out" : "Trying something new?"}</SectionTitle>
          <p className="mt-2 leading-relaxed">
            {period === "am" ? suggested.morning.find((s) => s.role === "SUNSCREEN")?.reason : routine.cautions[0]}
          </p>
        </section>
      </div>
    </div>
  );
}

/** The packs in today's routine, standing on a shelf. */
function Shelf({ period, children }: { period: Period; children: React.ReactNode }) {
  return (
    <div className="relative flex flex-col justify-end px-6 md:pr-8 md:pl-0" aria-hidden>
      {/* Sun by day, moon by evening. */}
      <svg viewBox="0 0 100 100" className="absolute top-10 left-1/2 hidden w-[62%] -translate-x-1/2 fill-disc md:block">
        {period === "am" ? <circle cx="50" cy="50" r="50" /> : <path d="M64 2A50 50 0 1 0 98 64 40 40 0 0 1 64 2z" />}
      </svg>
      <ul className="relative flex items-end justify-center pt-2">{children}</ul>
      <div className="relative h-3 rounded-full bg-banner-ink" />
      <div className="mx-[12%] flex justify-between">
        <span className="h-9 w-3 rounded-b-sm bg-banner-ink md:h-14" />
        <span className="h-9 w-3 rounded-b-sm bg-banner-ink md:h-14" />
      </div>
    </div>
  );
}

/** One arc per step. Counts what the user ticked: it says nothing about their skin. */
function ProgressRing({ done }: { done: boolean[] }) {
  const count = done.filter(Boolean).length;
  const gap = 5;
  const arc = 100 / done.length;
  return (
    <div className="relative mx-auto my-5 size-36">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
        {done.map((_, i) => (
          <circle
            key={i}
            cx="60"
            cy="60"
            r="51"
            fill="none"
            pathLength={100}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={`${arc - gap - 3} ${100 - (arc - gap - 3)}`}
            strokeDashoffset={-(i * arc + gap / 2 + 1.5)}
            className={`transition-[stroke] duration-200 ${i < count ? "stroke-primary" : "stroke-line"}`}
          />
        ))}
      </svg>
      <p aria-live="polite" className="absolute inset-0 grid place-content-center text-center">
        <span className="tabular text-[1.625rem] leading-none font-extrabold">
          {count} of {done.length}
        </span>
        <span className="mt-1 text-[0.875rem] text-muted">{count === done.length ? "all done" : "steps done"}</span>
      </p>
    </div>
  );
}
