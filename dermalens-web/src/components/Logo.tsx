/** Wordmark: a leaf in a lens, then the name in spaced serif capitals. `light` is for plum grounds. */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 font-display font-semibold tracking-[0.06em] uppercase">
      <svg viewBox="0 0 32 32" className={`size-[1.5em] shrink-0 ${light ? "text-side-active" : "text-primary"}`} aria-hidden>
        <circle cx="16" cy="16" r="14.75" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M9 23.5C8 13.5 13.5 8.5 24 9c.5 10-4.5 15.5-15 14.5z" fill="currentColor" />
        <path d="M9 23.5 18.5 14" stroke={light ? "var(--color-side)" : "var(--color-surface)"} strokeWidth="1.75" strokeLinecap="round" />
      </svg>
      DermaLens
    </span>
  );
}
