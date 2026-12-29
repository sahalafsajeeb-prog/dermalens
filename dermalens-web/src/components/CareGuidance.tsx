import { ChevronDown, Siren } from "lucide-react";
import { SectionTitle } from "@/components/ui";
import { CARE, HELP, SOURCES } from "@/lib/care";
import { INDICATOR_TEXT, type Indicator } from "@/lib/types";

/** Everyday care for what was measured, then when to get medical help. Never says what a skin change is. */
export function CareGuidance({ indicators }: { indicators: Indicator[] }) {
  const noticed = indicators.filter((i) => i.available && i.band !== "Less");
  return (
    <section aria-labelledby="care-title" className="mt-10">
      <SectionTitle id="care-title">Care guidance</SectionTitle>
      {noticed.length ? (
        <ul className="mt-4 space-y-5">
          {noticed.map((i) => (
            <li key={i.kind}>
              <h3 className="font-semibold">{INDICATOR_TEXT[i.kind].title}</h3>
              <ul className="mt-1 list-disc space-y-1 pl-5 leading-relaxed marker:text-primary">
                {CARE[i.kind].map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 leading-relaxed">
          Nothing stood out in this photo. Keep it simple: a gentle cleanser, moisturiser, and sunscreen every morning.
        </p>
      )}

      <div className="mt-6 rounded-[1.5rem] bg-tint p-6">
        <h3 className="text-[1.125rem] font-bold">When to get medical help</h3>
        <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted">
          A photo can&rsquo;t check for these. Go by what you see and feel.
        </p>
        <div className="mt-4 space-y-4">
          {HELP.map((h) => (
            <div key={h.title}>
              <h4 className={`flex items-center gap-2 font-semibold ${h.urgent ? "text-danger" : ""}`}>
                {h.urgent ? <Siren size={18} strokeWidth={2} aria-hidden /> : null}
                {h.title}
              </h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-[0.9375rem] leading-relaxed">
                {h.items.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <details className="group mt-4 text-[0.9375rem]">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
            Sources
            <ChevronDown size={16} strokeWidth={2} aria-hidden className="transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <p className="leading-relaxed text-muted">General advice based on these pages, not reviewed by a clinician.</p>
          <ul>
            {SOURCES.map((s) => (
              <li key={s.href}>
                <a href={s.href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}
