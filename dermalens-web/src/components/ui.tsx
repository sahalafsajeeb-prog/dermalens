"use client";

import Link from "next/link";
import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { X } from "lucide-react";
import { useReveal } from "./Reveal";

// Shared atoms: crisp rectangular buttons, white panels with a hairline border.

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-6 text-[0.9375rem] font-medium uppercase transition-colors duration-200 disabled:cursor-not-allowed";

const variants = {
  primary: "bg-primary text-on-primary hover:bg-primary-deep disabled:bg-line disabled:text-muted",
  secondary: "border border-primary bg-surface text-primary hover:bg-tint disabled:border-line disabled:text-muted",
  quiet: "text-ink normal-case underline decoration-muted hover:decoration-ink px-2",
  danger: "border border-line bg-surface text-danger hover:border-danger",
  inverse: "bg-white text-[#3a1a24] hover:bg-[#f3dcdf] disabled:opacity-70",
  onBanner: "border-2 border-banner-ink text-banner-ink hover:bg-banner-ink hover:text-banner",
} as const;

type Variant = keyof typeof variants;

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" {...props} className={`${base} ${variants[variant]} ${className}`} />;
}

export function ButtonLink({
  variant = "primary",
  className = "",
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={`${base} ${variants[variant]} ${className}`} />;
}

export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[80rem] px-4 pt-7 pb-12 sm:px-8 lg:pt-9">{children}</div>;
}

export function Panel({ className = "", ...props }: ComponentProps<"section">) {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  return <section ref={ref} {...props} className={`rounded-lg border border-line bg-surface p-6 ${className}`} />;
}

export function PageTitle({ children, lead, action }: { children: ReactNode; lead?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
      <div className="max-w-[44rem]">
        <h1 className="text-[clamp(2rem,3.4vw,2.75rem)] leading-[1.1]">{children}</h1>
        {lead ? <p className="mt-2 text-[1.0625rem] leading-relaxed text-muted">{lead}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function SectionTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="text-[1.4375rem] leading-tight">
      {children}
    </h2>
  );
}

export const inputClass =
  "min-h-13 w-full rounded-2xl border border-muted/60 bg-surface px-4 text-[1rem] text-ink aria-invalid:border-danger";

/** Label, control, then a hint or an error (read out through aria-describedby="<id>-note"). */
export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-note`} role="alert" className="mt-1.5 text-[0.9375rem] font-semibold text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-note`} className="mt-1.5 text-[0.9375rem] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Note({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`text-[0.9375rem] leading-relaxed text-muted ${className}`}>{children}</p>;
}

export function SampleMark() {
  return (
    <span className="ml-2 inline-block rounded-md bg-sunk px-2.5 py-0.5 align-middle text-[0.8125rem] font-semibold text-ink">
      Sample entry
    </span>
  );
}

export function Tag({ children, tone = "sage" }: { children: ReactNode; tone?: "sage" | "plain" }) {
  return (
    <span
      className={`inline-block rounded-md px-3 py-1 text-[0.8125rem] font-semibold ${
        tone === "sage" ? "bg-tint text-ink" : "bg-sunk text-ink"
      }`}
    >
      {children}
    </span>
  );
}

export function Radio({
  name,
  checked,
  onChange,
  label,
  hint,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="group flex min-h-12 cursor-pointer items-start gap-3.5 rounded-2xl px-3.5 py-3.5 hover:bg-sunk has-checked:bg-tint">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden
        className="mt-1 grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-muted peer-checked:border-primary peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-primary"
      >
        <span className={`size-2.5 rounded-full bg-primary transition-transform duration-200 ${checked ? "scale-100" : "scale-0"}`} />
      </span>
      <span>
        <span className="block font-semibold">{label}</span>
        {hint ? <span className="block text-[0.9375rem] leading-snug text-muted">{hint}</span> : null}
      </span>
    </label>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-5 py-3.5">
      <span className="flex-1">
        <span className="block font-semibold">{label}</span>
        {hint ? <span className="block text-[0.9375rem] leading-snug text-muted">{hint}</span> : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors duration-200 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-primary ${
          checked ? "bg-primary" : "bg-muted"
        }`}
      >
        <span
          className={`absolute top-1 left-1 size-5 rounded-full bg-surface transition-transform duration-200 ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </span>
    </label>
  );
}

/** Native modal dialog: focus trapping and Escape come from the platform. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  variant = "center",
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  variant?: "center" | "sheet";
  labelledBy?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const titleId = labelledBy ?? "dialog-title";
  const placement =
    variant === "sheet"
      ? "mx-auto mt-auto mb-0 w-full max-w-[40rem] rounded-t-[1.75rem] sm:mb-auto sm:rounded-lg"
      : "m-auto w-[calc(100%-2rem)] max-w-[30rem] rounded-lg";
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`${placement} max-h-[88vh] overflow-y-auto bg-surface p-0 shadow-[0_18px_48px_-12px_rgb(42_20_30/0.45)]`}
    >
      <div className="px-7 pt-6 pb-8">
        <div className="mb-4 flex items-start gap-4">
          <h2 id={titleId} className="flex-1 pt-1.5 text-[1.5rem] leading-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-2 grid size-12 place-items-center rounded-full text-ink hover:bg-sunk"
          >
            <X size={20} strokeWidth={1.75} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  destructive,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title} labelledBy={`confirm-${confirmLabel.replace(/\W+/g, "-")}`}>
      <p className="leading-relaxed text-muted">{body}</p>
      <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="primary"
          className={destructive ? "bg-[#a3261c] text-white hover:bg-[#821c14]" : ""}
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Dialog>
  );
}
