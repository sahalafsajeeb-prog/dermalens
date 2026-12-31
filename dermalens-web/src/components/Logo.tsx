/** Stacked wordmark: a leaf crown over spaced serif capitals. `light` is for plum grounds. */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex flex-col items-center font-display leading-none uppercase">
      <svg viewBox="0 0 48 32" className={`h-[1.05em] w-auto ${light ? "text-[#e9aebb]" : "text-primary"}`} aria-hidden>
        <path d="M24 1c5 6 6.5 14 0 27-6.500-13-5-21 0-27z" fill="currentColor" />
        <path d="M11 7c7 2.500 11 9 11.500 21C13.500 24.500 10 17 11 7z" fill="currentColor" opacity=".75" />
        <path d="M37 7c-7 2.500-11 9-11.500 21C34.500 24.500 38 17 37 7z" fill="currentColor" opacity=".75" />
        <path d="M2 17c8-.5 14 3 19 12C12 30.500 5 26.500 2 17z" fill="currentColor" opacity=".5" />
        <path d="M46 17c-8-.5-14 3-19 12 9 1.500 16-2.500 19-12z" fill="currentColor" opacity=".5" />
      </svg>
      <span className="mt-[0.2em] mr-[-0.08em] font-medium tracking-[0.08em]">DermaLens</span>
      <span className="mt-[0.35em] mr-[-0.24em] text-[0.5em] font-medium tracking-[0.24em]">Skin guide</span>
    </span>
  );
}
