"use client";

import { useEffect, useRef, type ComponentProps, type CSSProperties, type RefObject } from "react";

/**
 * Fades an element up the first time it scrolls into view. Content is visible without JavaScript,
 * and anything already on screen, or shown with motion reduced, is left alone.
 */
export function useReveal(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || el.closest('[data-reduce-motion="true"]')) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    el.dataset.reveal = "wait";
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.dataset.reveal = "in";
        seen.disconnect();
      },
      // The tall top margin counts everything above the screen as seen, so a jump down leaves nothing hidden.
      { rootMargin: "99999px 0px -8% 0px" },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      delete el.dataset.reveal;
    };
  }, [ref]);
}

/** `order` staggers neighbours that arrive together. */
export function Reveal({ order = 0, style, ...props }: ComponentProps<"div"> & { order?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useReveal(ref);
  return <div ref={ref} {...props} style={{ ...style, "--reveal-delay": `${order * 80}ms` } as CSSProperties} />;
}
