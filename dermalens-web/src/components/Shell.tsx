"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  Bell,
  FlaskConical,
  History as HistoryIcon,
  House,
  Info,
  ListChecks,
  Menu,
  MessageCircle,
  ScanFace,
  Scissors,
  Search,
  Settings as SettingsIcon,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { useAccount } from "./AccountProvider";
import { useApp } from "./AppProvider";
import { bagCount } from "@/lib/store";
import { Avatar } from "./Avatar";
import { Logo } from "./Logo";
import { Dialog } from "./ui";

const NAV = [
  { href: "/", label: "Home", icon: House },
  { href: "/scan", label: "Scan", icon: ScanFace },
  { href: "/routine", label: "Routine", icon: ListChecks },
  { href: "/hairstyle", label: "Hairstyle", icon: Scissors },
  { href: "/ingredients", label: "Ingredients", icon: FlaskConical },
  { href: "/store", label: "Store", icon: ShoppingBag },
  { href: "/history", label: "History", icon: HistoryIcon },
  { href: "/ask", label: "Ask", icon: MessageCircle },
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

/** Links across the desktop header. Profile, settings and the bag are icons beside them. */
const TOP = NAV.filter((n) => n.href !== "/profile" && n.href !== "/settings");

/** The phone dock, left to right. The scan is the raised button in the middle. */
const DOCK = ["/", "/routine", "/scan", "/hairstyle", "/store"].map((href) => NAV.find((n) => n.href === href)!);

const FOOTER = [
  { title: "Your skin", links: ["/scan", "/routine", "/hairstyle", "/history"] },
  { title: "Learn and shop", links: ["/ingredients", "/ask", "/store"] },
  { title: "Your account", links: ["/profile", "/settings"] },
].map((c) => ({ ...c, links: c.links.map((href) => NAV.find((n) => n.href === href)!) }));

const keepsPhoto = (path: string) => path === "/scan/result" || path === "/hairstyle" || path === "/store" || path.startsWith("/store/");

/** Header, footer, phone dock, consent gate and the persistent non-diagnostic notice (FR-10). */
export function Shell({ children }: { children: ReactNode }) {
  const { ready, settings, reduceMotion, clearAnalysis, bag } = useApp();
  const { status, profile, avatarUrl, dueDay } = useAccount();
  const pathname = usePathname();
  const router = useRouter();
  const [notice, setNotice] = useState(false);
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => {
    setMenu(false);
    window.setTimeout(() => menuButton.current?.focus(), 0);
  }, []);
  const onWelcome = pathname === "/welcome";
  // The dashboard can be looked at first; opening any module asks for agreement, then returns there.
  const open = onWelcome || pathname === "/";

  useEffect(() => {
    if (ready && !settings.onboardingComplete && !open) router.replace(`/welcome?next=${encodeURIComponent(pathname)}`);
  }, [ready, settings.onboardingComplete, open, pathname, router]);

  // Privacy: the photo is dropped from memory once the visitor leaves the result.
  // The hairstyle page uses the same photo, and the store keeps it so they can come back.
  const previousPath = useRef(pathname);
  useEffect(() => {
    if (keepsPhoto(previousPath.current) && !keepsPhoto(pathname)) clearAnalysis();
    previousPath.current = pathname;
  }, [pathname, clearAnalysis]);

  useEffect(() => {
    if (!menu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) closeMenu();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menu, closeMenu]);

  const gated = !ready || (!settings.onboardingComplete && !open);
  const inBag = bagCount(bag);
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  if (onWelcome) {
    return (
      <div data-reduce-motion={reduceMotion}>
        <main id="main">{gated ? <div aria-busy="true" className="min-h-dvh" /> : children}</main>
      </div>
    );
  }

  return (
    <div data-reduce-motion={reduceMotion} className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-3 focus:text-on-primary"
      >
        Skip to content
      </a>

      {menu ? (
        <>
          <button type="button" tabIndex={-1} aria-hidden onClick={closeMenu} className="fixed inset-0 z-30 bg-black/50 xl:hidden" />
          <aside id="side-menu" className="fixed inset-y-0 left-0 z-40 flex h-dvh w-[17rem] flex-col overflow-y-auto bg-side px-4 py-4 text-side-ink xl:hidden">
            <div className="mb-5 flex items-center justify-between pl-3">
              <Link href="/" onClick={() => setMenu(false)} className="text-[1.125rem] text-white">
                <Logo light />
              </Link>
              <button type="button" autoFocus aria-label="Close menu" onClick={closeMenu} className="grid size-12 place-items-center rounded-full hover:bg-side-hover hover:text-white">
                <X size={22} strokeWidth={2} />
              </button>
            </div>
            <nav aria-label="Main" className="flex flex-1 flex-col gap-1">
              {NAV.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenu(false)}
                  aria-current={isActive(href) ? "page" : undefined}
                  className={`flex min-h-12 items-center gap-3.5 rounded-md px-4 font-semibold transition-colors duration-200 ${
                    isActive(href) ? "bg-side-active text-side-active-ink" : "hover:bg-side-hover hover:text-white"
                  }`}
                >
                  <Icon size={21} strokeWidth={2} aria-hidden />
                  {label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => setNotice(true)}
                className="mt-auto flex min-h-12 items-center gap-3.5 rounded-md px-4 text-left font-semibold hover:bg-side-hover hover:text-white"
              >
                <Info size={21} strokeWidth={2} aria-hidden />
                About
              </button>
            </nav>
          </aside>
        </>
      ) : null}

      {/* On phones only the notice stays in view, to leave room for the page. */}
      <Notice onOpen={() => setNotice(true)} className="sticky top-0 z-20 lg:hidden" />
      <header className="z-20 bg-surface lg:sticky lg:top-0">
        <Notice onOpen={() => setNotice(true)} className="hidden lg:block" />
        <div className="border-b border-line">
          <div className="mx-auto flex min-h-16 max-w-[80rem] items-center gap-2 px-4 sm:px-8 lg:min-h-20">
            <button ref={menuButton} type="button" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)} className="-ml-3 grid size-12 shrink-0 place-items-center rounded-full hover:bg-tint xl:hidden">
              <Menu size={23} strokeWidth={2} />
            </button>
            <Link href="/" className="inline-flex min-h-12 shrink-0 items-center text-[1.0625rem] sm:text-[1.25rem]">
              <Logo />
            </Link>
            <nav aria-label="Main" className="mx-auto hidden self-stretch xl:flex xl:gap-6">
              {TOP.map(({ href, label }) => {
                const on = isActive(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={on ? "page" : undefined}
                    className={`flex items-center text-[0.8125rem] font-semibold tracking-[0.03em] uppercase transition-colors duration-200 hover:text-primary ${on ? "text-primary" : ""}`}
                  >
                    <span className={`border-b-2 py-1.5 ${on ? "border-primary" : "border-transparent"}`}>{label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="ml-auto flex shrink-0 items-center xl:ml-0">
              <Link href="/ingredients" aria-label="Search ingredients" className={`${iconLink} max-sm:hidden`}>
                <Search size={21} strokeWidth={2} />
              </Link>
              <Link href="/updates" aria-label={dueDay !== null ? "Updates, one check-in waiting" : "Updates"} className={iconLink}>
                <Bell size={21} strokeWidth={2} />
                {dueDay !== null ? <span className="absolute top-2.5 right-2.5 size-3 rounded-full border-2 border-surface bg-primary" /> : null}
              </Link>
              <Link href="/store/bag" aria-label={inBag ? `Your bag, ${inBag} ${inBag === 1 ? "item" : "items"}` : "Your bag"} className={iconLink}>
                <ShoppingBag size={21} strokeWidth={2} />
                {inBag ? (
                  <span className="tabular absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.75rem] leading-none font-bold text-on-primary">{inBag}</span>
                ) : null}
              </Link>
              {status === "guest" || status === "off" ? (
                <Link href={status === "guest" ? "/signin" : "/profile"} aria-label={status === "guest" ? "Sign in" : "Your profile"} className={iconLink}>
                  <UserRound size={21} strokeWidth={2} />
                </Link>
              ) : (
                <Link href="/profile" aria-label="Your profile" className={iconLink}>
                  <Avatar url={avatarUrl} name={profile?.fullName ?? ""} className="size-8 text-[1rem]" />
                </Link>
              )}
              <Link href="/settings" aria-label="Settings and privacy" className={`${iconLink} -mr-3 max-sm:hidden`}>
                <SettingsIcon size={21} strokeWidth={2} />
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {gated ? <div aria-busy="true" className="min-h-[60vh]" /> : children}
      </main>

      <footer className="bg-side text-side-ink">
        <div className="mx-auto grid max-w-[80rem] grid-cols-2 gap-x-8 gap-y-9 px-4 pt-12 pb-8 sm:px-8 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
          <div className="col-span-2 lg:col-span-1">
            <p className="text-[1.375rem] text-white">
              <Logo light />
            </p>
            <p className="mt-4 max-w-[38ch] text-[0.9375rem] leading-relaxed">
              Cosmetic guidance only, not a diagnosis. See a clinician for persistent or changing skin concerns.
            </p>
          </div>
          {FOOTER.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="text-[1.125rem] text-white">{c.title}</h2>
              <ul className="mt-2">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="inline-flex min-h-11 items-center text-[0.9375rem] hover:text-white hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <p className="mx-auto max-w-[80rem] px-4 pb-8 text-[0.875rem] sm:px-8">A student prototype, 2026. The store is a demo and nothing is sold.</p>
      </footer>

      <nav aria-label="Quick links" className="sticky bottom-0 z-10 grid grid-cols-5 border-t border-line bg-surface px-1.5 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {DOCK.map(({ href, label, icon: Icon }) => {
          const on = isActive(href);
          const scan = href === "/scan";
          return (
            <Link
              key={href}
              href={href}
              aria-current={on ? "page" : undefined}
              className={`relative flex min-h-16 flex-col items-center justify-end gap-1 pb-2 text-[0.8125rem] font-semibold transition-colors duration-200 ${on || scan ? "text-primary" : "text-muted"}`}
            >
              {scan ? (
                <span className="absolute bottom-7.5 grid size-15 place-items-center rounded-full border-4 border-surface bg-primary text-on-primary">
                  <Icon size={28} strokeWidth={2} aria-hidden />
                </span>
              ) : (
                <Icon size={22} strokeWidth={2} aria-hidden />
              )}
              <span className={on ? "underline decoration-2 underline-offset-4" : ""}>{label}</span>
            </Link>
          );
        })}
      </nav>

      <Dialog open={notice} onClose={() => setNotice(false)} title="About DermaLens results" labelledBy="notice-title">
        <div className="space-y-4 leading-relaxed">
          <p>
            DermaLens is a student prototype. It describes simple colour and contrast measurements in a photo and
            suggests a general skincare routine from your answers and, if you choose, your last scan. Hairstyle ideas come from an estimate of your face shape. The store is a demo: nothing is sold.
          </p>
          <p>
            It is not a medical device. It does not diagnose, identify skin conditions or recommend treatment, and its
            measurements are not validated.
          </p>
          <p>
            See a doctor, pharmacist or dermatologist about any skin concern that is persistent, changing, painful,
            bleeding or worrying.
          </p>
        </div>
      </Dialog>
    </div>
  );
}

const iconLink = "relative grid size-11 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:bg-tint hover:text-primary";

/** FR-10: always in view, at the top of every screen. */
function Notice({ onOpen, className }: { onOpen: () => void; className: string }) {
  return (
    <button type="button" onClick={onOpen} className={`min-h-11 w-full bg-notice px-4 py-1.5 text-center text-[0.8125rem] leading-snug text-white ${className}`}>
      Cosmetic guidance only, not a diagnosis.
      <span className="hidden sm:inline"> See a clinician for persistent or changing skin concerns.</span>{" "}
      <span className="font-semibold underline">Read more</span>
    </button>
  );
}
