"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Logo, Pack } from "@/components/Pack";
import { Button } from "@/components/ui";
import type { StepRole } from "@/lib/types";

const POINTS = [
  {
    title: "What it does",
    body: "Builds a simple morning and evening routine from your answers, explains common ingredients, describes basic colour and contrast in a well-lit selfie, and suggests hairstyles for your face shape.",
  },
  {
    title: "What it doesn't do",
    body: "It doesn't diagnose, name skin conditions, judge skin health or guess your skin type, age or ethnicity. Photo measurements are experimental.",
  },
  {
    title: "Your privacy",
    body: "Photos are processed in this browser and never uploaded. Photos aren't saved; short text summaries are saved only if you choose, on this device or in your account if you sign in.",
  },
];

const SHELF: StepRole[] = ["CLEANSER", "HYDRATING_SERUM", "MOISTURISER", "SUNSCREEN"];

/** FR-01: purpose, limits and local processing, before any image access. */
export default function WelcomePage() {
  const { updateSettings } = useApp();
  const router = useRouter();
  const [adult, setAdult] = useState(false);
  const [understood, setUnderstood] = useState(false);

  const finish = (photos: boolean) => {
    updateSettings({ onboardingComplete: true, photoAnalysisAllowed: photos, adultConfirmed: photos });
    // Back to whatever they were opening. Only plain paths on this site are followed.
    const next = new URLSearchParams(window.location.search).get("next") ?? "/";
    router.replace(/^\/[a-z][a-z/-]*$/.test(next) && (photos || next !== "/scan") ? next : "/");
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <section
        aria-labelledby="welcome-title"
        className="flex flex-col overflow-hidden bg-banner px-6 pt-8 text-banner-ink sm:px-12 lg:sticky lg:top-0 lg:h-dvh lg:pt-12"
      >
        <p className="text-[1.375rem]">
          <Logo onBanner />
        </p>
        <h1
          id="welcome-title"
          className="mt-8 max-w-[15ch] text-[clamp(2.25rem,4.6vw,4rem)] leading-[1.05] font-extrabold tracking-[-0.03em] lg:mt-12"
        >
          Gentle skincare guidance, worked out on your device.
        </h1>
        <div aria-hidden className="mt-8 lg:mt-auto">
          <div className="flex max-w-[36rem] items-end gap-[4%] px-3">
            {SHELF.map((r) => (
              <Pack key={r} role={r} className="h-auto max-h-[34vh] min-w-0 flex-1" />
            ))}
          </div>
          <div className="-mx-12 h-4 bg-banner-ink lg:mb-14" />
        </div>
      </section>

      <section aria-label="Before you start" className="self-center px-6 py-10 sm:px-12 xl:px-20">
        <dl className="space-y-6">
          {POINTS.map((p) => (
            <div key={p.title}>
              <dt className="text-[1.25rem] font-bold">{p.title}</dt>
              <dd className="mt-1 max-w-[58ch] leading-relaxed text-muted">{p.body}</dd>
            </div>
          ))}
        </dl>

        <fieldset className="mt-8 max-w-[36rem] rounded-[1.5rem] bg-surface px-5 py-3">
          <legend className="sr-only">Confirm before using photos</legend>
          <Tick checked={adult} onChange={setAdult} label="I am 18 or older" />
          <Tick
            checked={understood}
            onChange={setUnderstood}
            label="I understand DermaLens is not a medical tool and its photo results are experimental"
          />
        </fieldset>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button className="min-h-14 px-8 text-[1.0625rem]" disabled={!adult || !understood} onClick={() => finish(true)}>
            Agree and continue
          </Button>
          <Button variant="secondary" className="min-h-14" onClick={() => finish(false)}>
            Continue without photos
          </Button>
        </div>
        <p className="mt-4 max-w-[52ch] text-[0.9375rem] leading-relaxed text-muted">
          Without photos you can still use the questionnaire, routine and ingredient guide. You can change this later in
          Settings.
        </p>
      </section>
    </div>
  );
}

function Tick({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center gap-3.5 py-2">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="size-6 shrink-0 accent-primary" />
      <span className="leading-snug">{label}</span>
    </label>
  );
}
