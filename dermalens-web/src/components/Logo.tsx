const DEEP = "#435a22";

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
