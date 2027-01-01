import type { StepRole } from "./types";

// Small changes for the weather. The person picks it; for India the month gives a first guess. No location is used.

export type Weather = "HOT" | "HUMID" | "COLD" | "MILD";

export const WEATHER_LABEL: Record<Weather, string> = { HOT: "Hot and sunny", HUMID: "Humid or rainy", COLD: "Cold or dry", MILD: "Mild" };

export const WEATHER_TIPS: Record<Weather, { role: StepRole; text: string }[]> = {
  HOT: [
    { role: "SUNSCREEN", text: "Use plenty of SPF 30 or higher, and put more on every two hours outdoors." },
    { role: "MOISTURISER", text: "Switch to a light gel or lotion." },
    { role: "CLEANSER", text: "Wash gently after sweating, but don't scrub." },
  ],
  HUMID: [
    { role: "MOISTURISER", text: "Use thinner layers. A light gel is often enough." },
    { role: "CLEANSER", text: "Wash off sweat at the end of the day with a gentle cleanser." },
    { role: "SUNSCREEN", text: "Keep using it on cloudy days. UV still gets through." },
  ],
  COLD: [
    { role: "MOISTURISER", text: "Switch to a thicker cream, and apply it while skin is slightly damp." },
    { role: "CLEANSER", text: "Use lukewarm water and a cream cleanser. Hot water dries skin." },
    { role: "SUNSCREEN", text: "Keep your morning sunscreen in winter too." },
  ],
  MILD: [{ role: "MOISTURISER", text: "No change needed. Carry on with your usual routine." }],
};

/** Null outside India, where the month alone says too little. */
export function usualWeather(now: Date, tz: string): Weather | null {
  if (tz !== "Asia/Kolkata" && tz !== "Asia/Calcutta") return null;
  const m = now.getMonth() + 1;
  return m >= 3 && m <= 5 ? "HOT" : m >= 6 && m <= 9 ? "HUMID" : m >= 10 && m <= 11 ? "MILD" : "COLD";
}
