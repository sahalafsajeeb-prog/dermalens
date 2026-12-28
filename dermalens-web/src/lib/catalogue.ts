import raw from "./catalogue.json";
import type { Ingredient, ProductCategory, StepRole } from "./types";

// Bundled with the site (the same file the Android app ships). Entries with an
// unknown role are skipped rather than guessed.

const ROLES: StepRole[] = ["CLEANSER", "HYDRATING_SERUM", "TREATMENT_SERUM", "MOISTURISER", "SUNSCREEN"];

interface RawIngredient {
  id: string;
  name: string;
  aliases?: string[];
  cosmeticPurpose: string;
  cautions: string;
  sourceNote?: string;
  isSample?: boolean;
}

interface RawCategory {
  id: string;
  name: string;
  role: string;
  description?: string;
  ingredientIds?: string[];
  preferenceTags?: string[];
  sourceNote?: string;
  isSample?: boolean;
}

const data = raw as {
  version: number;
  defaultSourceNote: string;
  ingredients: RawIngredient[];
  categories: RawCategory[];
};

export const CATALOGUE_VERSION = data.version;

export const INGREDIENTS: Ingredient[] = data.ingredients
  .map((i) => ({
    id: i.id,
    name: i.name,
    aliases: i.aliases ?? [],
    cosmeticPurpose: i.cosmeticPurpose,
    cautions: i.cautions,
    sourceNote: i.sourceNote ?? data.defaultSourceNote,
    isSample: i.isSample ?? false,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export const INGREDIENTS_BY_ID: Record<string, Ingredient> = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));

export const CATEGORIES: ProductCategory[] = data.categories
  .filter((c) => (ROLES as string[]).includes(c.role))
  .map((c) => ({
    id: c.id,
    name: c.name,
    role: c.role as StepRole,
    description: c.description ?? "",
    ingredientIds: c.ingredientIds ?? [],
    preferenceTags: c.preferenceTags ?? [],
    sourceNote: c.sourceNote ?? data.defaultSourceNote,
    isSample: c.isSample ?? false,
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

export function ingredientMatches(i: Ingredient, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return i.name.toLowerCase().includes(q) || i.aliases.some((a) => a.toLowerCase().includes(q));
}

export function categoryMatches(c: ProductCategory, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q);
}
