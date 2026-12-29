import type { StepRole } from "@/lib/types";

// Unbranded packaging, one shape per routine step, all standing on the same baseline (y = 79).
// Colours are fixed: a sunscreen tube is orange in every theme, so steps stay recognisable.

const LEAF = "#8fb04f";
const DEEP = "#435a22";
const PUMP = "#5f7d33";
const CREAM = "#fffdf2";
const ORANGE = "#ee7f3b";
const SKY = "#8fc1d4";
const EDGE = "#6b5630";

export function Pack({ role, className = "" }: { role: StepRole | "OTHER"; className?: string }) {
  return (
    <svg viewBox="0 0 64 80" className={className} aria-hidden>
      {SHAPES[role]}
    </svg>
  );
}

const dropper = (glass: string) => (
  <>
    <rect x="26" y="4" width="12" height="17" rx="6" fill={EDGE} />
    <rect x="22" y="19" width="20" height="10" rx="3" fill={CREAM} />
    <path d="M23 29h18v4c0 3 8 4 8 12v26a8 8 0 0 1-8 8H23a8 8 0 0 1-8-8V45c0-8 8-9 8-12z" fill={glass} />
    <rect x="15" y="50" width="34" height="17" fill={CREAM} />
    <path d="M32 53c3 3.600 4.500 5.400 4.500 7.300a4.500 4.500 0 0 1-9 0c0-1.900 1.500-3.700 4.500-7.300z" fill={glass} />
  </>
);

const SHAPES: Record<StepRole | "OTHER", React.ReactNode> = {
  CLEANSER: (
    <>
      <path d="M17 9a5 5 0 0 1 5-5h15a5 5 0 0 1 5 5v3H24v3h-7z" fill={PUMP} />
      <rect x="29" y="11" width="6" height="10" fill={PUMP} />
      <rect x="22" y="19" width="20" height="8" rx="3" fill={PUMP} />
      <rect x="12" y="26" width="40" height="53" rx="10" fill={CREAM} />
      <path d="M12 46h40v18H12z" fill={LEAF} />
      <rect x="20" y="51" width="24" height="3" rx="1.500" fill={CREAM} />
      <rect x="20" y="57" width="15" height="3" rx="1.500" fill={CREAM} />
    </>
  ),
  MOISTURISER: (
    <>
      <rect x="5" y="37" width="54" height="15" rx="5" fill={CREAM} />
      <path d="M8 52h48v17a10 10 0 0 1-10 10H18A10 10 0 0 1 8 69z" fill={LEAF} />
      <rect x="20" y="60" width="24" height="3" rx="1.500" fill={CREAM} />
      <rect x="25" y="66" width="14" height="3" rx="1.500" fill={CREAM} />
    </>
  ),
  SUNSCREEN: (
    <>
      <rect x="13" y="5" width="38" height="7" rx="2.500" fill={ORANGE} />
      <path d="M14 11h36l-5 54H19z" fill={ORANGE} />
      <rect x="18" y="64" width="28" height="15" rx="4" fill={CREAM} />
      <circle cx="32" cy="32" r="8.500" fill="#ffe28a" />
      <rect x="23" y="47" width="18" height="3" rx="1.500" fill={CREAM} />
      <rect x="26" y="53" width="12" height="3" rx="1.500" fill={CREAM} />
    </>
  ),
  HYDRATING_SERUM: dropper(SKY),
  TREATMENT_SERUM: dropper(LEAF),
  OTHER: (
    <>
      <rect x="20" y="12" width="24" height="13" rx="4" fill={EDGE} />
      <rect x="12" y="24" width="40" height="55" rx="9" fill={CREAM} />
      <path d="M12 44h40v20H12z" fill={SKY} />
      <rect x="21" y="52" width="22" height="4" rx="2" fill={CREAM} />
    </>
  ),
};

/** Wordmark: a leaf in a lens. `onBanner` swaps the two colours for yellow grounds. */
export function Logo({ onBanner = false }: { onBanner?: boolean }) {
  const lens = onBanner ? DEEP : "#ffd65c";
  const leaf = onBanner ? "#ffd65c" : DEEP;
  return (
    <span className="inline-flex items-center gap-2.5 font-extrabold tracking-[-0.02em]">
      <svg viewBox="0 0 32 32" className="size-[1.5em] shrink-0" aria-hidden>
        <circle cx="16" cy="16" r="16" fill={lens} />
        <path d="M8 24C7 13 13 7.500 25 8c.500 11-5 17-17 16z" fill={leaf} />
        <path d="M8 24 18.500 14" stroke={lens} strokeWidth="2" strokeLinecap="round" />
      </svg>
      DermaLens
    </span>
  );
}
