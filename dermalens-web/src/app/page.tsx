"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Camera, Check, Moon, Sun } from "lucide-react";
import { canScan, useApp } from "@/components/AppProvider";
import { HairDrawing } from "@/components/HairDrawing";
import { Pack } from "@/components/Pack";
import { StepList, stepId, type Period } from "@/components/StepList";
import { ButtonLink } from "@/components/ui";
import { SHAPE_TEXT, STYLES_BY_ID, suggestStyles } from "@/lib/hair";
import { noticedIn } from "@/lib/plan";
import { PRODUCTS_BY_ID, productPhoto } from "@/lib/store";
import { INDICATOR_TEXT } from "@/lib/types";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });
const SHOWCASE = ["cerave-hydrating-cleanser", "ordinary-hyaluronic-acid", "lrp-anthelios-xl"];

/** The dashboard: the face scan first, then one coloured tile per module, each showing its own content. */
export default function HomePage() {
  const { settings, preferences, routine, scan, details, history, doneToday } = useApp();
  // Before the first agreement the button still leads to the scan; the consent page comes in between.
  const scanOn = canScan(settings) || !settings.onboardingComplete;
  const hour = new Date().getHours();
  const period: Period = hour < 16 ? "am" : "pm";
  const steps = period === "am" ? routine.morning : routine.evening;
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const done = steps.filter((s) => doneToday.includes(stepId(period, s))).length;
  const noticed = scan ? noticedIn(scan) : [];

  const hair = details.hair;
  const heads = hair
    ? [...new Set([...hair.saved, ...suggestStyles(hair.shape, hair.type, hair.length).map((m) => m.style.id)])].slice(0, 3)
    : ["quiff", "fringe-bob", "round-afro"];

  return (
    <div className="mx-auto grid max-w-[76rem] gap-4 px-4 pt-4 pb-10 sm:gap-5 sm:px-8 md:grid-cols-6 lg:pt-6 xl:grid-cols-12">
      <section aria-labelledby="home-title" className="grid overflow-hidden rounded-[1.75rem] bg-banner text-banner-ink sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:col-span-6 xl:col-span-8">
        <div className="self-center p-7 sm:py-10 sm:pr-2 sm:pl-10">
          <p className="text-[1.125rem] font-semibold">{greeting}</p>
          <h1 id="home-title" className="mt-1 text-[clamp(2.375rem,4.4vw,3.5rem)] leading-[1.02] font-extrabold tracking-[-0.03em]">
            {scan ? "Ready for a new scan?" : "Scan your face"}
          </h1>
          <p className="mt-4 max-w-[34ch] text-[1.0625rem] leading-relaxed">
            {!scanOn
              ? "Photos are off. Everything else works without them."
              : scan
                ? `Last scan ${day.format(scan.timestamp)}. ${noticed.length ? `Stood out: ${noticed.slice(0, 2).map((k) => INDICATOR_TEXT[k].title.toLowerCase()).join(", ")}.` : "Nothing stood out."}`
                : "See what your photo shows, then get a routine that fits."}
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {scanOn ? (
              <ButtonLink href="/scan" className="min-h-14 px-8 text-[1.125rem]">
                <Camera size={21} strokeWidth={2} aria-hidden />
                Scan face
              </ButtonLink>
            ) : (
              <ButtonLink href="/settings" className="min-h-14 px-8">
                Open settings
              </ButtonLink>
            )}
            {!preferences ? (
              <ButtonLink href="/routine/answers" variant="onBanner" className="min-h-14">
                Answer 5 questions
              </ButtonLink>
            ) : null}
          </div>
          {scanOn ? <p className="mt-4 text-[0.9375rem]">Your photo is never uploaded.</p> : null}
        </div>
        <ScanScene />
      </section>

      <section
        aria-labelledby="today-title"
        className={`flex flex-col rounded-[1.75rem] p-6 md:col-span-3 xl:col-span-4 ${period === "am" ? "bg-day" : "bg-dusk"}`}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="today-title" className="flex items-center gap-2.5 text-[1.3125rem] leading-tight font-bold tracking-[-0.01em]">
            {period === "am" ? <Sun size={23} strokeWidth={2} aria-hidden /> : <Moon size={23} strokeWidth={2} aria-hidden />}
            {period === "am" ? "Morning routine" : "Evening routine"}
          </h2>
          <p aria-live="polite" className="tabular shrink-0 font-semibold">
            {done} of {steps.length} done
          </p>
        </div>
        <Shelf>
          {steps.map((s) => (
            <li key={stepId(period, s)} className="relative max-w-[6rem] min-w-0 flex-1">
              <Pack role={s.role} className="block h-auto w-full" />
              {doneToday.includes(stepId(period, s)) ? (
                <span className="fade-in absolute right-0 bottom-1 grid size-7 place-items-center rounded-full bg-[#435a22] text-white">
                  <Check size={16} strokeWidth={3} aria-hidden />
                </span>
              ) : null}
            </li>
          ))}
        </Shelf>
        <div className="mb-6">
          <StepList steps={steps} period={period} />
        </div>
        <ButtonLink href="/routine" className="mt-auto">
          Open my routine
        </ButtonLink>
      </section>

      <Tile
        href="/hairstyle"
        title="Hairstyles"
        body={
          hair
            ? hair.saved.length
              ? `Saved: ${hair.saved.map((id) => STYLES_BY_ID[id].name).slice(0, 2).join(", ")}`
              : `For your ${SHAPE_TEXT[hair.shape].name.toLowerCase()} face shape`
            : "Find a cut that suits your face"
        }
        className="bg-hair text-hair-ink hover:bg-hair-deep md:col-span-3 xl:col-span-5"
      >
        <div className="flex items-end justify-center gap-1 px-4" aria-hidden>
          {heads.map((id, i) => (
            <HairDrawing key={id} styleId={id} shape={hair?.shape ?? "OVAL"} className={`min-w-0 flex-1 ${i === 1 ? "h-48" : "h-40"}`} />
          ))}
        </div>
      </Tile>

      <Tile href="/store" title="Store" body="Demo shop, nothing is sold" className="bg-shop text-shop-ink hover:bg-shop-deep md:col-span-6 xl:col-span-4">
        <div className="flex gap-2.5 px-6 pb-6" aria-hidden>
          {SHOWCASE.map((id) => (
            <span key={id} className="block min-w-0 flex-1 rounded-2xl bg-white p-2.5">
              <Image src={productPhoto(PRODUCTS_BY_ID[id])} alt="" width={600} height={600} unoptimized className="mx-auto h-28 w-full object-contain" />
            </span>
          ))}
        </div>
      </Tile>

      <Tile href="/ingredients" title="Ingredients" body="What each one does" className="bg-leaf text-leaf-ink hover:bg-leaf-deep md:col-span-2 xl:col-span-3">
        <p className="flex flex-wrap gap-2 px-6 pb-6 text-[0.9375rem] font-semibold" aria-hidden>
          {["Niacinamide", "Ceramides", "Glycerin", "Zinc oxide"].map((n) => (
            <span key={n} className="rounded-full bg-surface px-3.5 py-1.5 text-ink">
              {n}
            </span>
          ))}
        </p>
      </Tile>

      <Tile href="/ask" title="Ask AI" body="Skincare questions, answered by Gemini" className="bg-chat text-chat-ink hover:bg-chat-deep md:col-span-2 xl:col-span-8">
        <p className="mx-6 mb-6 w-fit rounded-2xl rounded-bl-sm bg-surface px-4 py-3 text-[0.9375rem] font-semibold text-ink" aria-hidden>
          How do I patch test a new product?
        </p>
      </Tile>

      <Tile
        href="/history"
        title="History"
        body={history.length ? `${history.length} saved ${history.length === 1 ? "scan" : "scans"}` : "No saved scans yet"}
        className="bg-side text-side-ink hover:bg-side-hover md:col-span-2 xl:col-span-4"
      >
        {history.length ? (
          <ul className="space-y-1.5 px-6 pb-6 font-semibold text-white">
            {history.slice(0, 2).map((e) => (
              <li key={e.id}>{day.format(e.timestamp)}</li>
            ))}
          </ul>
        ) : null}
      </Tile>
    </div>
  );
}

function Tile({ href, title, body, className, children }: { href: string; title: string; body: string; className: string; children?: ReactNode }) {
  return (
    <Link href={href} className={`group flex flex-col justify-between gap-5 overflow-hidden rounded-[1.75rem] transition-colors duration-200 ${className}`}>
      <span className="flex items-start justify-between gap-3 px-6 pt-6">
        <span>
          <span className="block text-[1.5rem] leading-tight font-extrabold tracking-[-0.02em]">{title}</span>
          <span className="mt-1 block leading-snug">{body}</span>
        </span>
        <ArrowRight size={24} strokeWidth={2} aria-hidden className="mt-1 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
      </span>
      {children}
    </Link>
  );
}

/** What scanning looks like: a face inside the camera's circle, with a dot on each measured area. */
function ScanScene() {
  return (
    <div className="relative flex min-h-64 items-end justify-center px-6" aria-hidden>
      <svg viewBox="0 0 320 320" className="absolute bottom-0 h-[94%] max-h-[24rem] w-full">
        <circle cx="160" cy="172" r="136" className="fill-disc" />
        <circle cx="160" cy="172" r="136" fill="none" strokeWidth="7" strokeLinecap="round" strokeDasharray="150 63.6" strokeDashoffset="-31" className="stroke-primary" />
      </svg>
      <div className="relative h-[17rem] sm:h-[20rem]">
        <HairDrawing styleId="long-bob" shape="OVAL" className="h-full" />
        <svg viewBox="14 0 172 240" className="absolute inset-0 h-full">
          {[
            [100, 88],
            [74, 136],
            [126, 136],
            [100, 168],
          ].map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="4.500" fill="#ee7f3b" stroke="#fffdf2" strokeWidth="2.500" />
          ))}
        </svg>
      </div>
    </div>
  );
}

/** The packs in today's routine, standing on a shelf. Each gets a tick once its step is done. */
function Shelf({ children }: { children: ReactNode }) {
  return (
    <div className="mt-5 mb-6" aria-hidden>
      <ul className="flex items-end justify-center gap-1 px-4">{children}</ul>
      <div className="h-2.5 rounded-full bg-ink" />
    </div>
  );
}
