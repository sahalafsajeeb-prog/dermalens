// When to check in after someone starts a routine, and what to say. Shared by the app and the email job.

const FIRST = [3, 7, 14, 28];
const THEN_EVERY = 28;

export type Followed = "most" | "some" | "stopped";
export type Feel = "comfortable" | "same" | "irritated";

export const FOLLOWED_LABEL: Record<Followed, string> = { most: "Most days", some: "Some days", stopped: "I stopped" };
export const FEEL_LABEL: Record<Feel, string> = {
  comfortable: "Comfortable",
  same: "No real change",
  irritated: "Stinging, burning or a rash",
};

export interface CheckIn {
  routineStartedAt: string;
  day: number;
  followed: Followed;
  feel: Feel;
  note: string;
}

/** Whole days between two calendar dates written as YYYY-MM-DD. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

export function localDate(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The latest check-in day reached, or null before the first. */
export function latestDue(elapsed: number): number | null {
  const last = FIRST[FIRST.length - 1];
  if (elapsed >= last) return last + Math.floor((elapsed - last) / THEN_EVERY) * THEN_EVERY;
  return FIRST.filter((d) => d <= elapsed).pop() ?? null;
}

export function nextDue(elapsed: number): number {
  return FIRST.find((d) => d > elapsed) ?? (latestDue(elapsed) ?? 0) + THEN_EVERY;
}

export function followUpText(day: number): { title: string; body: string } {
  if (day <= 3)
    return {
      title: "Day 3: how are the new products?",
      body: "Add one new product at a time. Stop using anything that stings, burns or causes a rash.",
    };
  if (day <= 7)
    return {
      title: "One week in",
      body: "If you only started with one new product and it feels comfortable, you can think about the next one in a week or so.",
    };
  if (day <= 14)
    return {
      title: "Two weeks in",
      body: "Tell us how your routine is going. If a product still doesn't feel comfortable, leave it out.",
    };
  return {
    title: day === 28 ? "Four weeks in" : `Week ${day / 7} check-in`,
    body: "Is the routine still easy to keep up? If your skin or your preferences have changed, update your answers.",
  };
}
