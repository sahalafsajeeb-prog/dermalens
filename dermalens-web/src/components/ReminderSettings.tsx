"use client";

import { useState } from "react";
import { useAccount } from "@/components/AccountProvider";
import { useApp } from "@/components/AppProvider";
import { ColorIcon } from "@/components/ColorIcon";
import { Button, ButtonLink, Note, Panel, Switch } from "@/components/ui";
import type { Reminders } from "@/lib/details";
import { EVENING_TIMES, MORNING_TIMES, type Slot } from "@/lib/reminders";

const DEFAULT_TIME: Record<Slot, string> = { am: "07:30", pm: "21:30" };

const clock = (t: string) =>
  new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" }).format(new Date(`2026-01-01T${t}:00Z`));

/** Morning and evening emails with the person's own steps. Needs an account, because that is where the address is. */
export function ReminderSettings() {
  const { details, saveDetails } = useApp();
  const { status, email, syncError, sendTestReminder } = useAccount();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  if (status !== "signedIn") {
    return (
      <Panel className="flex flex-wrap items-center justify-between gap-5">
        <p className="max-w-[52ch] leading-relaxed">
          {status === "loading"
            ? "Loading your account…"
            : status === "error"
              ? "Your account didn't load. Check your connection and reload the page."
              : status === "off"
                ? "Reminders need an account, and accounts aren't available yet."
                : "Get your steps by email, morning and evening. Sign in so we know where to send them."}
        </p>
        {status === "guest" ? <ButtonLink href="/signin">Sign in or sign up</ButtonLink> : null}
      </Panel>
    );
  }

  const r = details.reminders;
  const set = (slot: Slot, time: string | null) => {
    const next: Reminders = {
      am: r?.am ?? null,
      pm: r?.pm ?? null,
      // Follows the person if they change it from another time zone.
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata",
      [slot]: time,
    };
    setMessage(null);
    saveDetails({ ...details, reminders: next.am || next.pm ? next : null });
  };
  const test = async () => {
    setBusy(true);
    setMessage(null);
    const error = await sendTestReminder(r?.am ? "am" : "pm");
    setBusy(false);
    setMessage(error ? { text: error, error: true } : { text: `Sent to ${email}. Check spam if you don't see it.` });
  };

  return (
    <Panel>
      <div className="grid gap-x-10 md:grid-cols-2">
        {(
          [
            ["am", "Morning reminder", MORNING_TIMES, "sun"],
            ["pm", "Evening reminder", EVENING_TIMES, "moon"],
          ] as const
        ).map(([slot, label, times, icon]) => (
          <div key={slot}>
            <Switch label={label} checked={Boolean(r?.[slot])} onChange={(on) => set(slot, on ? DEFAULT_TIME[slot] : null)} />
            {r?.[slot] ? (
              <label className="mb-3 flex items-center gap-3">
                <ColorIcon name={icon} size={24} />
                <span className="sr-only">{label} time</span>
                <select
                  value={r[slot]}
                  onChange={(e) => set(slot, e.target.value)}
                  className="min-h-12 rounded-2xl border-2 border-line bg-surface px-4 font-semibold"
                >
                  {times.map((t) => (
                    <option key={t} value={t}>
                      {clock(t)}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
          </div>
        ))}
      </div>
      <Note>
        {r ? `Sent to ${email} every day, ${r.tz.replaceAll("_", " ")} time, with the steps of the routine you're using.` : `Off. Reminders go to ${email}.`}
      </Note>
      {r ? (
        <Button variant="secondary" className="mt-4" disabled={busy} onClick={() => void test()}>
          {busy ? "Sending…" : "Send me one now"}
        </Button>
      ) : null}
      <p role="status" className={`text-[0.9375rem] font-semibold ${message || syncError ? "mt-3" : ""} ${message?.error || syncError ? "text-danger" : "text-primary"}`}>
        {syncError ? "This hasn't reached your account yet, so it won't take effect. Check your connection." : message?.text}
      </p>
    </Panel>
  );
}
