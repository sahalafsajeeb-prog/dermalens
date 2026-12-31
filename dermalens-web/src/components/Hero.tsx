"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ButtonLink } from "./ui";

export interface Slide {
  photo: string;
  /** The photo's own backdrop, behind the text on phones. */
  ground: string;
  eyebrow: string;
  title: [string, string];
  body: ReactNode;
  href: string;
  action: string;
}

const arrow =
  "absolute top-[calc(100%-9rem)] z-10 grid size-12 place-items-center rounded-full bg-white/65 text-[#2a1a21] transition-colors duration-200 hover:bg-white md:top-[calc(100%-14rem)] lg:top-[46%] lg:size-14";

/** Photo banner with previous and next arrows. It never moves by itself. The photos are light in every theme, so the text keeps fixed dark colours. */
export function Hero({ slides }: { slides: Slide[] }) {
  const [at, setAt] = useState(0);
  const go = (step: number) => setAt((n) => (n + step + slides.length) % slides.length);
  return (
    <section aria-roledescription="carousel" aria-label="What DermaLens does" className="relative grid overflow-hidden bg-[#e3c6c4] text-[#1f1318]">
      {slides.map((s, i) => {
        const Title = i === 0 ? "h1" : "h2";
        const on = i === at;
        return (
          <div
            key={s.photo}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            inert={!on}
            className={`relative col-start-1 row-start-1 flex flex-col overflow-hidden transition-opacity duration-700 ${on ? "" : "opacity-0"}`}
            style={{ background: s.ground }}
          >
            <div className="hero-photo absolute inset-x-0 -top-10 bottom-0 max-lg:hidden">
              <Image src={`/photos/${s.photo}.webp`} alt="" fill unoptimized priority={i === 0} loading={i === 0 ? undefined : "lazy"} sizes="100vw" className="object-cover object-right" />
            </div>
            <div className="relative mx-auto flex w-full max-w-[90rem] flex-1 flex-col items-start justify-center px-6 pt-10 pb-8 md:px-12 lg:min-h-[34rem] lg:px-24 lg:pt-8 lg:pb-28 xl:min-h-[42.5rem] xl:px-[7.5rem]">
              <div key={on ? "on" : "off"} className={on ? "hero-text" : ""}>
                <p className="text-[1.0625rem] font-medium uppercase lg:text-[1.25rem]">{s.eyebrow}</p>
                <Title className="mt-2 text-[clamp(2.625rem,4.9vw,4.5rem)] leading-[1.06]">
                  {s.title[0]}
                  <br />
                  {s.title[1]}
                </Title>
                <p className="mt-5 max-w-[30ch] text-[1.125rem] leading-[1.55] lg:max-w-[23ch] min-[90rem]:max-w-[30ch] xl:text-[1.375rem]">{s.body}</p>
                <ButtonLink href={s.href} className="mt-8 min-h-13 !bg-[#9d5161] px-9 !text-white hover:!bg-[#7f3b4a] lg:text-[1.0625rem]">
                  {s.action}
                </ButtonLink>
              </div>
            </div>
            <Image src={`/photos/${s.photo}-phone.webp`} alt="" width={1000} height={833} unoptimized priority={i === 0} loading={i === 0 ? undefined : "lazy"} className="h-72 w-full object-cover md:h-[28rem] lg:hidden" />
          </div>
        );
      })}
      <button type="button" aria-label="Previous slide" onClick={() => go(-1)} className={`${arrow} left-3 lg:left-6`}>
        <ChevronLeft size={24} aria-hidden />
      </button>
      <button type="button" aria-label="Next slide" onClick={() => go(1)} className={`${arrow} right-3 lg:right-6`}>
        <ChevronRight size={24} aria-hidden />
      </button>
      <p aria-live="polite" className="sr-only">
        Slide {at + 1} of {slides.length}: {slides[at].title.join(" ")}
      </p>
    </section>
  );
}
