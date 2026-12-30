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
  Lock,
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

/** The phone dock, left to right. The scan is the raised button in the middle. */
const DOCK = [
  { href: "/", colour: "text-dock-home" },
  { href: "/routine", colour: "text-dock-routine" },
  { href: "/scan", colour: "text-dock-scan-ink" },
  { href: "/hairstyle", colour: "text-dock-hair" },
  { href: "/store", colour: "text-dock-shop" },
].map((d) => ({ ...d, ...NAV.find((n) => n.href === d.href)! }));

const keepsPhoto = (path: string) => path === "/scan/result" || path === "/hairstyle" || path === "/store" || path.startsWith("/store/");

/** Sidebar (tab bar on phones), consent gate and the persistent non-diagnostic notice (FR-10). */
export function Shell({ children }: { children: ReactNode }) {
  const { ready, settings, reduceMotion, clearAnalysis } = useApp();
  const { status, profile, avatarUrl, dueDay } = useAccount();
  const pathname = usePathname();
  const router = useRouter();
  const [notice, setNotice] = useState(false);
  // Closed on every visit, so pages get the full width.
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const phoneMenuButton = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => {
    setMenu(false);
    // Only the button for the current screen size is visible; focusing the other does nothing.
    window.setTimeout(() => {
      menuButton.current?.focus();
      phoneMenuButton.current?.focus();
    }, 0);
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
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

  if (onWelcome) {
    return (
      <div data-reduce-motion={reduceMotion}>
        <main id="main">{gated ? <div aria-busy="true" className="min-h-dvh" /> : children}</main>
      </div>
    );
  }

  return (
    <div data-reduce-motion={reduceMotion} className={`min-h-dvh ${menu ? "lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]" : ""}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-3 focus:text-on-primary"
      >
        Skip to content
      </a>

      {menu ? (
        <>
          <button type="button" tabIndex={-1} aria-hidden onClick={closeMenu} className="fixed inset-0 z-30 bg-black/50 lg:hidden" />
          <aside id="side-menu" className="fixed inset-y-0 left-0 z-40 flex h-dvh w-[17rem] flex-col overflow-y-auto bg-side px-4 py-5 text-side-ink lg:sticky lg:top-0 lg:z-auto lg:w-auto">
            <div className="mb-6 flex items-center justify-between pl-3">
              <Link href="/" className="text-[1.375rem] text-white">
                <Logo />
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
                  onClick={() => {
                    // On a phone the menu covers the page, so it steps aside.
                    if (!window.matchMedia("(min-width: 64rem)").matches) setMenu(false);
                  }}
                  aria-current={isActive(href) ? "page" : undefined}
                  className={`flex min-h-12 items-center gap-3.5 rounded-2xl px-4 font-semibold transition-colors duration-200 ${
                    isActive(href) ? "bg-side-active text-[#2b2a10]" : "hover:bg-side-hover hover:text-white"
                  }`}
                >
                  <Icon size={21} strokeWidth={2} aria-hidden />
                  {label}
                </Link>
              ))}
              <button
                type="button"
                onClick={() => setNotice(true)}
                className="mt-auto flex min-h-12 items-center gap-3.5 rounded-2xl px-4 text-left font-semibold hover:bg-side-hover hover:text-white"
              >
                <Info size={21} strokeWidth={2} aria-hidden />
                About
              </button>
            </nav>
          </aside>
        </>
      ) : null}

      <div className="flex min-h-dvh min-w-0 flex-col">
        <header className="flex items-center justify-between bg-side px-4 py-2 text-side-ink lg:hidden">
          <div className="flex items-center gap-1">
            <button ref={phoneMenuButton} type="button" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu(true)} className="-ml-2 grid size-12 place-items-center rounded-full hover:bg-side-hover">
              <Menu size={23} strokeWidth={2} />
            </button>
            <Link href="/" className="inline-flex min-h-12 items-center text-[1.25rem] text-white">
              <Logo />
            </Link>
          </div>
          <div className="flex">
            <BellLink due={dueDay !== null} className="hover:bg-side-hover" />
            <Link href="/profile" aria-label="Your profile" className="grid size-12 place-items-center rounded-full hover:bg-side-hover">
              <Avatar url={avatarUrl} name={profile?.fullName ?? ""} className="size-8 text-[1rem]" />
            </Link>
            <Link href="/settings" aria-label="Settings and privacy" className="grid size-12 max-[22rem]:hidden place-items-center rounded-full hover:bg-side-hover">
              <SettingsIcon size={21} strokeWidth={2} />
            </Link>
          </div>
        </header>

        {/* The ingredient guide has its own live search. */}
        <div className="mx-auto hidden w-full max-w-[120rem] items-center gap-3 px-8 pt-6 lg:flex">
          {menu ? null : (
            <>
              <button ref={menuButton} type="button" aria-label="Open menu" aria-expanded={false} onClick={() => setMenu(true)} className="grid size-12 shrink-0 place-items-center rounded-full bg-side text-side-ink hover:bg-side-hover">
                <Menu size={23} strokeWidth={2} />
              </button>
              <Link href="/" className="mr-3 inline-flex min-h-12 shrink-0 items-center text-[1.375rem]">
                <Logo />
              </Link>
            </>
          )}
          {pathname !== "/ingredients" ? (
            <form
              role="search"
              className="relative w-full max-w-[28rem]"
              onSubmit={(e) => {
                e.preventDefault();
                const q = String(new FormData(e.currentTarget).get("q") ?? "").trim();
                router.push(q ? `/ingredients?q=${encodeURIComponent(q)}` : "/ingredients");
              }}
            >
              <Search size={19} strokeWidth={2} aria-hidden className="pointer-events-none absolute top-1/2 left-4.5 -translate-y-1/2 text-muted" />
              <input
                name="q"
                type="search"
                aria-label="Search ingredients"
                placeholder="Search ingredients"
                className="min-h-12 w-full rounded-full bg-surface pr-5 pl-12 placeholder:text-muted"
              />
            </form>
          ) : null}
          {status === "guest" || status === "off" ? (
            <Link href="/settings" className="ml-auto inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full px-3 text-[0.9375rem] font-semibold text-muted hover:text-ink">
              <Lock size={17} strokeWidth={2} aria-hidden />
              <span className="sr-only xl:not-sr-only">Stored on this device</span>
            </Link>
          ) : (
            <span className="ml-auto" />
          )}
          <BellLink due={dueDay !== null} className="bg-surface hover:bg-tint" />
          {status === "guest" ? (
            <Link href="/signin" className="inline-flex min-h-12 shrink-0 items-center rounded-full bg-primary px-6 font-bold text-on-primary hover:bg-primary-deep">
              Sign in
            </Link>
          ) : status === "off" ? null : (
            <Link href="/profile" className="inline-flex min-h-12 items-center gap-2.5 rounded-full bg-surface py-1.5 pr-5 pl-1.5 font-semibold hover:bg-tint">
              <Avatar url={avatarUrl} name={profile?.fullName ?? ""} className="size-9 text-[1rem]" />
              <span className="max-w-[10rem] truncate">{profile?.fullName || "Profile"}</span>
            </Link>
          )}
        </div>

        <main id="main" className="flex-1">
          {gated ? <div aria-busy="true" className="min-h-[60vh]" /> : children}
        </main>

        <footer className="sticky bottom-0 z-10">
          <button
            type="button"
            onClick={() => setNotice(true)}
            className="flex min-h-12 w-full items-center justify-center gap-2.5 bg-sunk px-5 pt-2 pb-8 text-left text-[0.8125rem] leading-snug hover:text-primary lg:pb-2"
          >
            <Info size={16} strokeWidth={2} aria-hidden className="shrink-0" />
            <span>
              Cosmetic guidance only, not a diagnosis.
              <span className="hidden sm:inline"> See a clinician for persistent or changing skin concerns.</span>{" "}
              <span className="font-semibold underline">Read more</span>
            </span>
          </button>
          <nav aria-label="Main" className="grid grid-cols-5 border-t border-line bg-dock px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] lg:hidden">
            {DOCK.map(({ href, label, icon: Icon, colour }) => {
              const on = isActive(href);
              if (href === "/scan") {
                return (
                  <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`relative flex min-h-15 flex-col items-center justify-end pb-1.5 text-[0.8125rem] font-bold ${colour}`}>
                    <span className={`absolute bottom-7 grid size-17 place-items-center rounded-full border-4 border-dock text-white transition-colors duration-200 ${on ? "bg-dock-scan-deep" : "bg-dock-scan"}`}>
                      <Icon size={34} strokeWidth={2} aria-hidden />
                    </span>
                    <span className={on ? "underline decoration-2 underline-offset-3" : ""}>{label}</span>
                  </Link>
                );
              }
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={on ? "page" : undefined}
                  className={`flex min-h-15 flex-col items-center justify-center gap-1 rounded-2xl text-[0.8125rem] font-semibold transition-colors duration-200 ${on ? "bg-primary text-on-primary" : colour}`}
                >
                  <Icon size={23} strokeWidth={2} aria-hidden />
                  {label}
                </Link>
              );
            })}
          </nav>
        </footer>
      </div>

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

function BellLink({ due, className }: { due: boolean; className: string }) {
  return (
    <Link
      href="/updates"
      aria-label={due ? "Updates, one check-in waiting" : "Updates"}
      className={`relative grid size-12 shrink-0 place-items-center rounded-full ${className}`}
    >
      <Bell size={21} strokeWidth={2} />
      {due ? <span className="absolute top-2.5 right-2.5 size-3 rounded-full border-2 border-surface bg-[#d9482b]" /> : null}
    </Link>
  );
}
