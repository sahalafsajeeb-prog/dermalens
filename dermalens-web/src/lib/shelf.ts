import { addDays, daysBetween } from "./followups";
import { PRODUCTS_BY_ID } from "./store";
import { ROLE_TITLE, type StepRole } from "./types";

// Products a person owns: what strong ingredients they contain, when they were opened, and the patch test.
// Only what the person typed in. The dates drive the "nearly finished" and "patch test" reminders.

export type Active = "RETINOID" | "AHA" | "BHA" | "VITAMIN_C" | "BENZOYL_PEROXIDE";

export const ACTIVE_LABEL: Record<Active, string> = {
  RETINOID: "Retinol or retinoid",
  AHA: "AHA (glycolic, lactic acid)",
  BHA: "BHA (salicylic acid)",
  VITAMIN_C: "Vitamin C",
  BENZOYL_PEROXIDE: "Benzoyl peroxide",
};

/** For sentences. */
export const ACTIVE_NAME: Record<Active, string> = {
  RETINOID: "a retinoid",
  AHA: "an AHA",
  BHA: "salicylic acid",
  VITAMIN_C: "vitamin C",
  BENZOYL_PEROXIDE: "benzoyl peroxide",
};

const ACTIVES = Object.keys(ACTIVE_LABEL) as Active[];

const WORDS: Record<Active, RegExp> = {
  RETINOID: /retin(ol|al|oid|oate)|retin-?a\b|tretinoin|adapalene|tazarotene|granactive/i,
  AHA: /\baha\b|glycolic|lactic acid|mandelic/i,
  BHA: /\bbha\b|salicylic/i,
  VITAMIN_C: /vit(amin|\.)?\s*-?c\b|ascorb/i,
  BENZOYL_PEROXIDE: /benzoyl|\bbpo\b/i,
};

export const activesInName = (name: string): Active[] => ACTIVES.filter((a) => WORDS[a].test(name));

/** Strong ingredients named in a demo product's own description. */
const IN_STORE: Record<string, Active[]> = { "inkey-vitamin-moisturiser": ["VITAMIN_C"] };
export const activesInProduct = (id: string): Active[] => IN_STORE[id] ?? [];

/** "needed", the day the test began, or "passed". */
export type Patch = "needed" | "passed" | (string & {});

export interface ShelfItem {
  id: string;
  name: string;
  role: StepRole | "OTHER";
  /** Demo store product, for its photo. */
  productId: string | null;
  actives: Active[];
  /** YYYY-MM-DD; null when not opened yet. */
  opened: string | null;
  /** How long one pack lasts. */
  weeks: number;
  patch: Patch;
}

export const MAX_SHELF = 10;
export const MAX_SHELF_NAME = 40;
export const MAX_WEEKS = 52;
/** The American Academy of Dermatology advises seven to ten days, twice a day. */
export const PATCH_DAYS = 7;
const LOW_DAYS = 7;

/** A starting guess for one pack used as directed. The person can change it. */
export const USUAL_WEEKS: Record<ShelfItem["role"], number> = {
  CLEANSER: 12,
  HYDRATING_SERUM: 10,
  TREATMENT_SERUM: 10,
  MOISTURISER: 10,
  SUNSCREEN: 6,
  OTHER: 12,
};

const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function parseShelf(v: unknown): ShelfItem[] {
  return (Array.isArray(v) ? v : [])
    .filter(isRecord)
    .filter((s) => typeof s.id === "string" && typeof s.name === "string" && s.name.trim() !== "")
    .filter((s) => s.role === "OTHER" || (typeof s.role === "string" && Object.hasOwn(ROLE_TITLE, s.role)))
    .slice(0, MAX_SHELF)
    .map((s) => {
      const role = s.role as ShelfItem["role"];
      return {
        id: (s.id as string).slice(0, 40),
        name: (s.name as string).trim().slice(0, MAX_SHELF_NAME),
        role,
        productId: typeof s.productId === "string" && Object.hasOwn(PRODUCTS_BY_ID, s.productId) ? s.productId : null,
        actives: ACTIVES.filter((a) => Array.isArray(s.actives) && s.actives.includes(a)),
        opened: isDate(s.opened) ? s.opened : null,
        weeks: typeof s.weeks === "number" && Number.isInteger(s.weeks) && s.weeks >= 1 && s.weeks <= MAX_WEEKS ? s.weeks : USUAL_WEEKS[role],
        patch: s.patch === "passed" || isDate(s.patch) ? s.patch : "needed",
      };
    });
}

export const finishDate = (s: ShelfItem) => (s.opened ? addDays(s.opened, s.weeks * 7) : null);

/** Moves the expected finish on when a pack lasts longer than guessed. */
export function lastsLonger(s: ShelfItem, today: string): ShelfItem {
  if (!s.opened) return s;
  const used = Math.max(0, Math.ceil(daysBetween(s.opened, today) / 7));
  return { ...s, weeks: Math.min(MAX_WEEKS, Math.max(s.weeks, used) + 2) };
}

export type Notice = { item: ShelfItem; kind: "patch-start" | "patch-running" | "patch-check" | "low" | "out"; title: string; body: string };

const days = (n: number) => (n === 1 ? "1 day" : `${n} days`);

/** What needs attention, per product. A product that hasn't passed its patch test isn't in use, so it can't run out. */
export function shelfNotices(shelf: ShelfItem[], today: string): Notice[] {
  return shelf.flatMap((item): Notice[] => {
    if (item.patch === "needed") {
      return [{
        item,
        kind: "patch-start",
        title: `Patch test ${item.name} first`,
        body: `Put your usual amount on a small spot, such as the inner elbow, twice a day for ${PATCH_DAYS} to 10 days.`,
      }];
    }
    if (item.patch !== "passed") {
      const day = daysBetween(item.patch, today);
      return day < PATCH_DAYS
        ? [{
            item,
            kind: "patch-running",
            title: `Patch test: ${item.name}`,
            body: `Day ${Math.max(0, day) + 1} of ${PATCH_DAYS}. Apply it to the same spot twice today. Stop and wash it off if it reacts.`,
          }]
        : [{
            item,
            kind: "patch-check",
            title: `How did ${item.name} go?`,
            body: "If the spot isn't red, itchy or swollen, you can start using it. Add only one new product at a time.",
          }];
    }
    const finish = finishDate(item);
    if (!finish) return [];
    const left = daysBetween(today, finish);
    if (left > LOW_DAYS) return [];
    return left > 0
      ? [{ item, kind: "low", title: `${item.name} is nearly finished`, body: `About ${days(left)} left, going by when you opened it.` }]
      : [{ item, kind: "out", title: `${item.name} has probably run out`, body: "Going by when you opened it. Replace it, or tell us it's still going." }];
  });
}
