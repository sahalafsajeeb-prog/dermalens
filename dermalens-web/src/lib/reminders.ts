import type { Reminders } from "./details";

// When a reminder is due, in the person's own time zone. Shared by the app and the email job.

export type Slot = "am" | "pm";

/** The job runs every half hour; a late run may still send, but never hours late. */
const LATE_MINUTES = 75;

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

export function localNow(tz: string, now = new Date()): { date: string; minute: number } {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) };
}

export function dueSlots(r: Reminders, sent: Partial<Record<Slot, string>>, now = new Date()): { slot: Slot; date: string }[] {
  const { date, minute } = localNow(r.tz, now);
  return (["am", "pm"] as const).flatMap((slot) => {
    const at = r[slot];
    if (!at || sent[slot] === date) return [];
    const late = minute - minutes(at);
    return late >= 0 && late <= LATE_MINUTES ? [{ slot, date }] : [];
  });
}

const range = (from: number, to: number) =>
  Array.from({ length: (to - from) * 2 }, (_, i) => `${String(from + Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
export const MORNING_TIMES = range(5, 12);
export const EVENING_TIMES = range(17, 23);
