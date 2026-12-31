/* eslint-disable @next/next/no-img-element -- small local SVGs, nothing to optimise */

export type IconName =
  | "about" | "ask" | "bag" | "cash" | "daily" | "data" | "guest" | "history" | "home" | "ingredients" | "moon"
  | "private" | "profile" | "routine" | "safe" | "scan" | "search" | "settings" | "store" | "sun" | "updates";

/** Full-colour icon from public/icons. Decorative: the label beside it, or on its link, carries the meaning. */
export function ColorIcon({ name, size = 24, className = "" }: { name: IconName; size?: number; className?: string }) {
  return <img src={`/icons/${name}.svg`} alt="" width={size} height={size} className={`shrink-0 ${className}`} />;
}
