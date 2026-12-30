"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { ArrowRight, Camera, Moon, Sun } from "lucide-react";
import { canScan, useApp } from "@/components/AppProvider";
import { StepList, stepId, type Period } from "@/components/StepList";
import { ButtonLink } from "@/components/ui";
import { hairPhoto, SHAPE_TEXT, STYLES_BY_ID, suggestStyles } from "@/lib/hair";
import { noticedIn } from "@/lib/plan";
import { PRODUCTS_BY_ID, productPhoto } from "@/lib/store";
import { INDICATOR_TEXT } from "@/lib/types";
import { UPLOADS } from "@/lib/realistic";
import { downloadScanFilesWhenIdle } from "@/lib/analysis/preload";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });
const SHOWCASE = ["cerave-hydrating-cleanser", "ordinary-hyaluronic-acid", "lrp-anthelios-xl"];

/** The dashboard: the face scan first, then one coloured tile per module, each showing its own content. */
export default function HomePage() {
  const { ready, settings, preferences, routine, scan, details, history, doneToday } = useApp();
  // Before the first agreement the button still leads to the scan; the consent page comes in between.
  const scanOn = canScan(settings) || !settings.onboardingComplete;
  // The first scan is slow without these, so fetch them while the person looks around.
  useEffect(() => (ready && scanOn ? downloadScanFilesWhenIdle() : undefined), [ready, scanOn]);
  const hour = new Date().getHours();
  const period: Period = hour < 16 ? "am" : "pm";
  const steps = period === "am" ? routine.morning : routine.evening;
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const done = steps.filter((s) => doneToday.includes(stepId(period, s))).length;
  const noticed = scan ? noticedIn(scan) : [];

  const hair = details.hair;
  const heads = hair
    ? [...new Set([...hair.saved, ...suggestStyles(hair.shape, hair.type, hair.length).map((m) => m.style.id)])].slice(0, 3)
    : ["curly-top", "framing-waves", "long-braids"];

  return (
    <div className="mx-auto grid max-w-[120rem] gap-4 px-4 pt-4 pb-10 sm:gap-5 sm:px-8 md:grid-cols-6 lg:pt-6 xl:grid-cols-12">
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
          {scanOn ? <p className="mt-4 text-[0.9375rem]">Your photo is {UPLOADS}.</p> : null}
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
        <div className="mt-5 mb-6">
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
        <div className="flex gap-2.5 px-6 pb-6" aria-hidden>
          {heads.map((id) => (
            <Image key={id} src={hairPhoto(id)} alt="" width={560} height={700} unoptimized className="h-52 w-full min-w-0 flex-1 rounded-2xl object-cover object-top" />
          ))}
        </div>
      </Tile>

      <Tile href="/store" title="Store" body="Demo shop, nothing is sold" className="bg-shop text-shop-ink hover:bg-shop-deep md:col-span-6 xl:col-span-4">
        <div className="flex gap-2.5 px-6 pb-6" aria-hidden>
          {SHOWCASE.map((id) => (
            <span key={id} className="block min-w-0 flex-1 rounded-2xl bg-white p-2.5">
              <Image src={productPhoto(PRODUCTS_BY_ID[id])} alt="" width={600} height={600} unoptimized className="mx-auto h-40 w-full object-contain" />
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

/** What scanning looks like: a face inside the circle the camera shows. */
function ScanScene() {
  return (
    <div className="relative min-h-80 sm:min-h-[27rem]" aria-hidden>
      <Image src="/photos/scan.webp" alt="" fill unoptimized priority sizes="(min-width: 80rem) 32vw, 100vw" className="object-cover object-[50%_20%]" />
      <span className="absolute top-[7%] left-1/2 aspect-square h-[62%] -translate-x-1/2 rounded-full border-[5px] border-white" />
    </div>
  );
}
