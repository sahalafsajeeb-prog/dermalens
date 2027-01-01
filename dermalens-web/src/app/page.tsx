"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { canScan, useApp } from "@/components/AppProvider";
import { ColorIcon, type IconName } from "@/components/ColorIcon";
import { Hero, type Slide } from "@/components/Hero";
import { Reveal } from "@/components/Reveal";
import { stepId, type Period } from "@/components/StepList";
import { AddToBag, ProductPhoto } from "@/components/Store";
import { ButtonLink } from "@/components/ui";
import { localDate } from "@/lib/followups";
import { noticedIn } from "@/lib/plan";
import { shelfNotices } from "@/lib/shelf";
import { PRODUCTS, PRODUCTS_BY_ID, rupees, suitsAnswers } from "@/lib/store";
import { INDICATOR_TEXT, type StepRole } from "@/lib/types";
import { downloadScanFilesWhenIdle } from "@/lib/analysis/preload";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });
const SHOWCASE = ["cerave-hydrating-cleanser", "ordinary-hyaluronic-acid", "cerave-moisturising-cream", "lrp-toleriane-spf30"].map((id) => PRODUCTS_BY_ID[id]);
const SHOWCASE_ROLES: StepRole[] = ["CLEANSER", "HYDRATING_SERUM", "MOISTURISER", "SUNSCREEN"];

type Fact = { icon: IconName; title: string; body: string };

const FACTS: Fact[] = [
  { icon: "private", title: "Private Photos", body: "Never uploaded" },
  { icon: "scan", title: "Ten Skin Features", body: "Measured in one photo" },
  { icon: "guest", title: "No Account Needed", body: "Sign in only to sync" },
  { icon: "about", title: "Honest Limits", body: "Guidance, not a diagnosis" },
];

const PROMISES: Fact[] = [
  { icon: "store", title: "Demo store", body: "Nothing is really sold" },
  { icon: "cash", title: "Cash on delivery", body: "No card needed" },
  { icon: "daily", title: "Daily steps", body: "Morning and evening" },
  { icon: "data", title: "Your data", body: "Delete it at any time" },
];

const EXPLORE = [
  { href: "/scan", photo: "scan", label: "Skin scan" },
  { href: "/routine", photo: "routine", label: "Routine" },
  { href: "/ingredients", photo: "ingredients", label: "Ingredients" },
  { href: "/store", photo: "store", label: "Store" },
  { href: "/history", photo: "history", label: "History" },
  { href: "/ask", photo: "ask", label: "Ask AI" },
];

const wrap = "mx-auto max-w-[86rem] px-4 sm:px-8";

/** Home, laid out like the owner's reference: photo hero, facts, modules, today's routine, demo products. */
export default function HomePage() {
  const { ready, settings, preferences, routine, scan, details, doneToday } = useApp();
  // Before the first agreement the button still leads to the scan; the consent page comes in between.
  const scanOn = canScan(settings) || !settings.onboardingComplete;
  // The first scan is slow without these, so fetch them while the person looks around.
  useEffect(() => (ready && scanOn ? downloadScanFilesWhenIdle() : undefined), [ready, scanOn]);
  const period: Period = new Date().getHours() < 16 ? "am" : "pm";
  const steps = period === "am" ? routine.morning : routine.evening;
  const done = steps.filter((s) => doneToday.includes(stepId(period, s))).length;
  const next = steps.find((s) => !doneToday.includes(stepId(period, s)));
  const noticed = scan ? noticedIn(scan) : [];
  const notices = shelfNotices(details.shelf, localDate());

  // One product per routine step, matched to the answers when there are any.
  const products = preferences
    ? SHOWCASE_ROLES.map((role) => PRODUCTS.find((p) => p.role === role && suitsAnswers(p, preferences, details.avoid))).filter((p) => p !== undefined)
    : SHOWCASE;

  const slides: Slide[] = [
    {
      photo: "hero-scan",
      ground: "#d9bfba",
      eyebrow: "Skin scan",
      title: ["One Photo.", "Ten Features."],
      body: !scanOn
        ? "Photos are off. Everything else works without them."
        : scan
          ? `Last scan ${day.format(scan.timestamp)}. ${noticed.length ? `Stood out: ${noticed.slice(0, 2).map((k) => INDICATOR_TEXT[k].title.toLowerCase()).join(", ")}.` : "Nothing stood out."}`
          : "Scan your face, see what the photo shows, then get a routine that fits.",
      href: scanOn ? "/scan" : "/settings",
      action: scanOn ? "Scan now" : "Open settings",
    },
    {
      photo: "hero-routine",
      ground: "#e8cac2",
      eyebrow: "Your routine",
      title: ["Five Questions.", "One Simple Routine."],
      body: "Your answers choose gentle steps for morning and evening.",
      href: preferences ? "/routine" : "/routine/answers",
      action: preferences ? "Open my routine" : "Answer 5 questions",
    },
    {
      photo: "hero-store",
      ground: "#e4c8c6",
      eyebrow: "Demo store",
      title: ["Real Products.", "Cash on Delivery."],
      body: `Try ${PRODUCTS.length} everyday products in a practice store. Nothing is really sent.`,
      href: "/store",
      action: "Browse the store",
    },
  ];

  return (
    <>
      <Hero slides={slides} />

      <div className={`${wrap} relative -mt-8 md:-mt-12`}>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 rounded-md border border-line bg-surface px-5 py-6 shadow-[0_6px_20px_-8px_rgb(78_37_57/0.25)] sm:px-10 lg:py-9 xl:grid-cols-[repeat(4,auto)] xl:justify-between xl:px-12">
          {FACTS.map((f) => (
            <FactItem key={f.title} {...f} />
          ))}
        </ul>
      </div>

      <section aria-labelledby="explore-title" className={`${wrap} pt-12`}>
        <Reveal className="text-center">
          <h2 id="explore-title" className="text-[1.375rem] leading-tight tracking-[0.01em] uppercase lg:text-[1.625rem]">
            Explore DermaLens
          </h2>
          <span aria-hidden className="mx-auto mt-3 block h-0.5 w-11 bg-primary/60" />
        </Reveal>
        <ul className="mt-6 grid grid-cols-3 gap-x-4 gap-y-7 sm:gap-x-7 lg:grid-cols-6">
          {EXPLORE.map((e, i) => (
            <li key={e.href}>
              <Reveal order={i % 6}>
                <Link href={e.href} className="group block text-center text-[0.875rem] font-medium uppercase sm:text-[1rem] lg:text-[1.0625rem]">
                  <span className="block overflow-hidden rounded-full">
                    <Image
                      src={`/photos/explore/${e.photo}.webp`}
                      alt=""
                      width={480}
                      height={590}
                      unoptimized
                      className="aspect-[101/124] w-full object-cover transition-transform duration-500 ease-out-expo group-hover:scale-105"
                    />
                  </span>
                  <span className="mt-4 block group-hover:text-primary">{e.label}</span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="today-title" className={`${wrap} pt-12`}>
        <div className="grid gap-3.5 md:grid-cols-[2fr_3fr]">
          <Reveal className="flex flex-col items-start justify-center bg-rose p-8 text-white sm:p-12 lg:min-h-[27.5rem] lg:p-16">
            <p className="text-[1.0625rem] uppercase lg:text-[1.1875rem]">Today</p>
            <h2 id="today-title" className="mt-3 text-[clamp(2.125rem,3.7vw,3.25rem)] leading-[1.1]">
              {period === "am" ? "Your Morning Routine" : "Your Evening Routine"}
            </h2>
            <p className="tabular mt-4 text-[1.125rem] leading-normal lg:text-[1.375rem]">
              {done} of {steps.length} steps done.
              <br />
              {next ? `Next: ${next.title}` : "All done for now."}
            </p>
            {notices.length ? (
              <p className="mt-3 leading-snug font-semibold">
                {notices[0].title}
                {notices.length > 1 ? `, and ${notices.length - 1} more` : ""}.
              </p>
            ) : null}
            <ButtonLink href="/routine" className="mt-7 whitespace-nowrap md:max-lg:!px-4 !bg-white !text-[#94485a] hover:!bg-[#f7e6e9]">
              Open my routine
            </ButtonLink>
          </Reveal>
          <Reveal order={1} className="relative min-h-60 overflow-hidden">
            <Image src="/photos/flatlay.webp" alt="" fill unoptimized sizes="(min-width: 48rem) 60vw, 100vw" className="drift object-cover" />
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="store-title" className="mx-auto max-w-[80rem] px-4 pt-10 pb-12 sm:px-8 lg:pt-8">
        <Reveal className="flex flex-wrap items-center justify-between gap-x-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <h2 id="store-title" className="text-[1.25rem] uppercase lg:col-start-2 lg:text-[1.5rem]">
            {preferences ? "Matched to your answers" : "From the demo store"}
          </h2>
          <Link href="/store" className="inline-flex min-h-12 items-center font-medium text-primary uppercase hover:underline lg:justify-self-end">
            View all
          </Link>
        </Reveal>
        <ul className="mt-2 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {products.map((p, i) => (
            <li key={p.id} className="flex">
              <Reveal order={i} className="flex w-full flex-col items-center rounded-md border border-line bg-surface p-3 pb-5 text-center">
                <Link href={`/store/${p.id}`} className="group w-full flex-1">
                  <ProductPhoto product={p} className="mx-auto aspect-[6/5] w-full" />
                  <span className="mt-3 block text-[0.875rem] text-muted">{p.brand}</span>
                  <span className="mx-auto block max-w-[20ch] leading-snug font-medium group-hover:underline lg:text-[1.0625rem]">{p.name}</span>
                </Link>
                <span className="tabular mt-1.5 text-[1.125rem] font-bold text-primary">{rupees(p.price)}</span>
                <AddToBag product={p} className="mt-3 w-full max-w-48 !px-2" />
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Good to know" className="bg-tint">
        <ul className={`${wrap} grid grid-cols-2 gap-x-4 gap-y-6 py-6 xl:grid-cols-[repeat(4,auto)] xl:justify-between xl:px-20`}>
          {PROMISES.map((f) => (
            <FactItem key={f.title} {...f} caps />
          ))}
        </ul>
      </section>
    </>
  );
}

function FactItem({ icon, title, body, caps }: Fact & { caps?: boolean }) {
  return (
    <li className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
      <ColorIcon name={icon} size={44} />
      <span className="text-[0.9375rem] leading-normal lg:text-[1.0625rem]">
        <span className={`block font-bold ${caps ? "uppercase" : ""}`}>{title}</span>
        <span className="block">{body}</span>
      </span>
    </li>
  );
}
