"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowRight, Camera, LockKeyhole, ScanFace, Stethoscope, UserRound } from "lucide-react";
import { canScan, useApp } from "@/components/AppProvider";
import { StepList, stepId, type Period } from "@/components/StepList";
import { AddToBag, ProductPhoto } from "@/components/Store";
import { ButtonLink } from "@/components/ui";
import { hairPhoto, SHAPE_TEXT, STYLES_BY_ID, suggestStyles } from "@/lib/hair";
import { noticedIn } from "@/lib/plan";
import { PRODUCTS, PRODUCTS_BY_ID, rupees, suitsAnswers } from "@/lib/store";
import { INDICATOR_TEXT, type StepRole } from "@/lib/types";
import { UPLOADS } from "@/lib/realistic";
import { downloadScanFilesWhenIdle } from "@/lib/analysis/preload";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });
const SHOWCASE = ["cerave-hydrating-cleanser", "ordinary-hyaluronic-acid", "cerave-moisturising-cream", "lrp-toleriane-spf30"].map((id) => PRODUCTS_BY_ID[id]);
const SHOWCASE_ROLES: StepRole[] = ["CLEANSER", "HYDRATING_SERUM", "MOISTURISER", "SUNSCREEN"];

const FACTS = [
  { icon: LockKeyhole, title: "Private by design", body: `Photos are ${UPLOADS}` },
  { icon: ScanFace, title: "Ten skin features", body: "Measured in one photo" },
  { icon: UserRound, title: "No account needed", body: "Sign in only to sync" },
  { icon: Stethoscope, title: "Honest limits", body: "Guidance, not a diagnosis" },
];

const EXPLORE = [
  { href: "/scan", photo: "scan", label: "Skin scan" },
  { href: "/routine", photo: "routine", label: "Routine" },
  { href: "/hairstyle", photo: "hairstyle", label: "Hairstyles" },
  { href: "/ingredients", photo: "ingredients", label: "Ingredients" },
  { href: "/store", photo: "store", label: "Store" },
  { href: "/ask", photo: "ask", label: "Ask AI" },
];

const wrap = "mx-auto max-w-[80rem] px-4 sm:px-8";
const heading = "text-[clamp(1.75rem,3vw,2.25rem)] leading-tight";

/** Home: the face scan first, then every module, today's routine, hairstyles, the demo store and Ask. */
export default function HomePage() {
  const { ready, settings, preferences, routine, scan, details, doneToday } = useApp();
  const router = useRouter();
  // Before the first agreement the button still leads to the scan; the consent page comes in between.
  const scanOn = canScan(settings) || !settings.onboardingComplete;
  // The first scan is slow without these, so fetch them while the person looks around.
  useEffect(() => (ready && scanOn ? downloadScanFilesWhenIdle() : undefined), [ready, scanOn]);
  const period: Period = new Date().getHours() < 16 ? "am" : "pm";
  const steps = period === "am" ? routine.morning : routine.evening;
  const done = steps.filter((s) => doneToday.includes(stepId(period, s))).length;
  const noticed = scan ? noticedIn(scan) : [];

  const hair = details.hair;
  const heads = hair
    ? [...new Set([...hair.saved, ...suggestStyles(hair.shape, hair.type, hair.length).map((m) => m.style.id)])].slice(0, 4)
    : ["curly-top", "full-curls", "long-braids", "side-part"];

  // One product per routine step, matched to the answers when there are any.
  const products = preferences
    ? SHOWCASE_ROLES.map((role) => PRODUCTS.find((p) => p.role === role && suitsAnswers(p, preferences, details.avoid))).filter((p) => p !== undefined)
    : SHOWCASE;

  return (
    <div className="pb-16 lg:pb-20">
      {/* The photo is light in every theme, so the text on it keeps its own dark colours. */}
      <section aria-labelledby="home-title" className="relative overflow-hidden bg-[#dfbcbe] text-[#2a1a21]">
        <Image src="/photos/hero.webp" alt="" fill unoptimized priority sizes="100vw" className="object-cover object-[78%_50%] max-md:hidden" />
        <div className={`${wrap} relative flex flex-col justify-center pt-10 pb-8 md:min-h-[34rem] md:pt-14 md:pb-28`}>
          <h1 id="home-title" className="max-w-[12ch] text-[clamp(2.75rem,5.6vw,4.5rem)] leading-[1.04] tracking-[-0.015em]">
            {scan ? "Ready for a new scan?" : "See your skin clearly."}
          </h1>
          <p className="mt-5 max-w-[36ch] text-[1.125rem] leading-relaxed">
            {!scanOn
              ? "Photos are off. Everything else works without them."
              : scan
                ? `Last scan ${day.format(scan.timestamp)}. ${noticed.length ? `Stood out: ${noticed.slice(0, 2).map((k) => INDICATOR_TEXT[k].title.toLowerCase()).join(", ")}.` : "Nothing stood out."}`
                : "Scan your face, see what the photo shows, then get a routine that fits."}
          </p>
          <div className="mt-8 flex flex-wrap gap-2.5">
            {scanOn ? (
              <ButtonLink href="/scan" className="min-h-14 !bg-[#8c4251] text-[1.0625rem] max-sm:!px-4 sm:px-8 !text-white hover:!bg-[#733442]">
                <Camera size={21} strokeWidth={2} aria-hidden />
                Scan face
              </ButtonLink>
            ) : (
              <ButtonLink href="/settings" className="min-h-14 !bg-[#8c4251] px-8 !text-white hover:!bg-[#733442]">
                Open settings
              </ButtonLink>
            )}
            {!preferences ? (
              <ButtonLink href="/routine/answers" className="min-h-14 border border-[#2a1a21] !bg-transparent max-sm:!px-4 !text-[#2a1a21] hover:!bg-[#2a1a21] hover:!text-white">
                Answer 5 questions
              </ButtonLink>
            ) : null}
          </div>
        </div>
        <Image src="/photos/hero-phone.webp" alt="" width={1000} height={833} unoptimized priority className="h-64 w-full object-cover object-[50%_60%] md:hidden" />
      </section>

      <div className={`${wrap} relative -mt-8 md:-mt-14`}>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-6 rounded-lg border border-line bg-surface px-5 py-6 shadow-[0_14px_34px_-20px_rgb(78_37_57/0.45)] sm:px-8 lg:grid-cols-4 lg:py-7">
          {FACTS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <Icon size={32} aria-hidden className="shrink-0 text-primary" />
              <span>
                <span className="block leading-snug font-semibold">{title}</span>
                <span className="block text-[0.9375rem] leading-snug text-muted">{body}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <section aria-labelledby="explore-title" className={`${wrap} pt-16`}>
        <h2 id="explore-title" className={`${heading} text-center`}>
          Explore DermaLens
        </h2>
        <ul className="mt-8 grid grid-cols-3 gap-x-4 gap-y-7 sm:gap-x-6 lg:grid-cols-6">
          {EXPLORE.map((e) => (
            <li key={e.href}>
              <Link href={e.href} className="group block text-center font-semibold">
                <span className="block overflow-hidden rounded-full">
                  <Image
                    src={`/photos/explore/${e.photo}.webp`}
                    alt=""
                    width={480}
                    height={600}
                    unoptimized
                    className="aspect-[4/5] w-full object-cover transition-transform duration-500 ease-out-expo group-hover:scale-105"
                  />
                </span>
                <span className="mt-3.5 block group-hover:text-primary group-hover:underline">{e.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="today-title" className={`${wrap} pt-16`}>
        <div className="grid gap-2 md:grid-cols-[2fr_3fr]">
          <div className="flex flex-col items-start justify-center rounded-lg bg-rose p-7 text-white sm:p-10">
            <h2 id="today-title" className="text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.1]">
              {period === "am" ? "Your morning routine" : "Your evening routine"}
            </h2>
            <p aria-live="polite" className="tabular mt-3 text-[1.0625rem]">
              {done} of {steps.length} steps done today
            </p>
            <ButtonLink href="/routine" className="mt-7 !bg-white !text-[#7f3846] hover:!bg-[#f3dcdf]">
              Open my routine
            </ButtonLink>
          </div>
          <div className="self-stretch rounded-lg border border-line bg-surface p-5 sm:p-8">
            <StepList steps={steps} period={period} />
          </div>
        </div>
      </section>

      <section aria-labelledby="store-title" className={`${wrap} pt-16`}>
        <SectionHead id="store-title" title={preferences ? "Matched to your answers" : "From the demo store"} href="/store" link="See all products" />
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id} className="flex flex-col rounded-lg border border-line bg-surface p-3 text-center sm:p-5">
              <Link href={`/store/${p.id}`} className="group flex-1">
                <ProductPhoto product={p} className="aspect-square" />
                <span className="mt-3 block text-[0.875rem] text-muted">{p.brand}</span>
                <span className="block leading-snug font-semibold group-hover:underline">{p.name}</span>
              </Link>
              <span className="tabular mt-2 text-[1.125rem] font-bold text-primary">{rupees(p.price)}</span>
              <AddToBag product={p} className="mt-3 w-full !px-2" />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[0.9375rem] text-muted">A demo shop with made-up prices. Nothing is sold.</p>
      </section>

      <section aria-labelledby="hair-title" className="mt-16 bg-tint py-14">
        <div className={wrap}>
          <SectionHead
            id="hair-title"
            title={hair ? (hair.saved.length ? "Your saved hairstyles" : `Hairstyles for your ${SHAPE_TEXT[hair.shape].name.toLowerCase()} face`) : "Try a new hairstyle"}
            href="/hairstyle"
            link="Find my style"
          />
          <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {heads.map((id) => (
              <li key={id}>
                <Image src={hairPhoto(id)} alt="" width={560} height={700} unoptimized className="aspect-[4/5] w-full rounded-lg object-cover object-top" />
                <p className="mt-2.5 text-center font-semibold">{STYLES_BY_ID[id].name}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="ask-title" className={`${wrap} pt-16`}>
        {/* Another light photo, with fixed dark text. */}
        <div className="relative overflow-hidden rounded-lg border border-line bg-[#e9e7ea] text-[#2a1a21]">
          <Image src="/photos/marble.webp" alt="" fill unoptimized sizes="80rem" className="object-cover object-[100%_0%] max-md:hidden" />
          <form
            className="relative max-w-[42rem] p-7 sm:p-12"
            onSubmit={(e) => {
              e.preventDefault();
              const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
              router.push(q ? `/ask?q=${encodeURIComponent(q)}` : "/ask");
            }}
          >
            <h2 id="ask-title" className={heading}>
              Ask a skincare question
            </h2>
            <label htmlFor="home-ask" className="mt-2 block leading-relaxed">
              Answered by Google Gemini. It won&rsquo;t diagnose.
            </label>
            <div className="mt-5 flex max-w-[34rem] flex-col gap-2 sm:flex-row sm:gap-0">
              <input
                id="home-ask"
                name="q"
                maxLength={600}
                placeholder="How do I patch test a new product?"
                className="min-h-13 min-w-0 flex-1 rounded-md border border-[#a58f98] bg-white px-4 placeholder:text-[#6e5862] sm:rounded-r-none sm:border-r-0"
              />
              <button type="submit" className="min-h-13 rounded-md bg-[#8c4251] px-7 font-semibold text-white transition-colors duration-200 hover:bg-[#733442] sm:rounded-l-none">
                Ask
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

function SectionHead({ id, title, href, link }: { id: string; title: string; href: string; link: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
      <h2 id={id} className={heading}>
        {title}
      </h2>
      <Link href={href} className="inline-flex min-h-12 items-center gap-2 font-semibold text-primary hover:underline">
        {link}
        <ArrowRight size={18} aria-hidden />
      </Link>
    </div>
  );
}
