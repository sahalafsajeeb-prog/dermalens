import { avoidsFragrance, type Preferences, type StepRole } from "./types";

// Demo store. Names and photos are of real products, from Open Beauty Facts (photos CC BY-SA).
// Prices are made up for the demo; nothing here is sold, and no brand is a partner.

export interface Product {
  id: string;
  brand: string;
  name: string;
  role: StepRole;
  /** Demo price in rupees. Not a real price. */
  price: number;
  /** From the community ingredient list. "unknown" when no list was available. */
  fragrance: "none" | "listed" | "unknown";
  /** Ingredients from our guide found in the product. Not a full list. */
  ingredientIds: string[];
  suits: ("oily" | "dry" | "combination" | "normal")[];
  about: string;
  use: string;
  /** Barcode of the Open Beauty Facts record. */
  code: string;
}

const CLEANSE = "Massage onto wet skin with your fingertips, then rinse with lukewarm water. Morning and evening at most.";
const SERUM = "A few drops on clean skin, before moisturiser.";
const CREAM = "Apply to clean skin, morning or evening. Follow with sunscreen in the morning.";
const SUN = "Last morning step. Use about a teaspoon for the face, 15 minutes before going out, and reapply every two hours outdoors.";

export const PRODUCTS: Product[] = [
  { id: "cerave-hydrating-cleanser", brand: "CeraVe", name: "Hydrating Facial Cleanser", role: "CLEANSER", price: 899, fragrance: "none", ingredientIds: ["ceramides", "sodium_hyaluronate", "glycerin", "mild_surfactants"], suits: ["dry", "normal"], about: "A creamy, non-foaming cleanser with ceramides and hyaluronic acid.", use: CLEANSE, code: "3606000537675" },
  { id: "cerave-foaming-cleanser", brand: "CeraVe", name: "Foaming Facial Cleanser", role: "CLEANSER", price: 949, fragrance: "none", ingredientIds: ["ceramides", "niacinamide", "sodium_hyaluronate", "glycerin", "mild_surfactants"], suits: ["oily", "combination", "normal"], about: "A light foaming cleanser that lifts surface oil.", use: CLEANSE, code: "0787734793087" },
  { id: "avene-cleanance-gel", brand: "Avène", name: "Cleanance Cleansing Gel", role: "CLEANSER", price: 1199, fragrance: "listed", ingredientIds: ["mild_surfactants", "fragrance"], suits: ["oily", "combination"], about: "A soap-free gel cleanser made for skin that feels oily.", use: CLEANSE, code: "3282779365529" },
  { id: "neutrogena-ultra-gentle-cleanser", brand: "Neutrogena", name: "Ultra Gentle Daily Cleanser", role: "CLEANSER", price: 749, fragrance: "listed", ingredientIds: ["glycerin", "mild_surfactants", "fragrance"], suits: ["normal", "combination"], about: "A mild daily cleanser with glycerin.", use: CLEANSE, code: "0070501872956" },
  { id: "ordinary-hyaluronic-acid", brand: "The Ordinary", name: "Hyaluronic Acid 2% + B5", role: "HYDRATING_SERUM", price: 850, fragrance: "none", ingredientIds: ["sodium_hyaluronate", "panthenol", "glycerin"], suits: ["dry", "normal", "combination", "oily"], about: "A light water-based serum that binds water at the skin's surface.", use: SERUM, code: "0769915194982" },
  { id: "cosrx-hyaluronic-acid-3", brand: "COSRX", name: "The Hyaluronic Acid 3 Serum", role: "HYDRATING_SERUM", price: 1350, fragrance: "none", ingredientIds: ["sodium_hyaluronate", "ceramides", "glycerin", "dimethicone", "mild_surfactants"], suits: ["dry", "normal"], about: "A hydrating serum with amino acids and a ceramide.", use: SERUM, code: "8809598454668" },
  { id: "cosrx-niacinamide-15", brand: "COSRX", name: "The Niacinamide 15 Serum", role: "TREATMENT_SERUM", price: 1450, fragrance: "none", ingredientIds: ["niacinamide", "glycerin", "allantoin"], suits: ["oily", "combination"], about: "A strong niacinamide serum with zinc PCA. Start with two or three evenings a week.", use: SERUM, code: "8809598454637" },
  { id: "loreal-bright-reveal", brand: "L'Oréal Paris", name: "Bright Reveal Niacinamide Serum", role: "TREATMENT_SERUM", price: 999, fragrance: "unknown", ingredientIds: ["niacinamide"], suits: ["normal", "combination", "oily", "dry"], about: "A niacinamide serum used for a more even-looking tone.", use: SERUM, code: "3600524119874" },
  { id: "ordinary-nmf-ha", brand: "The Ordinary", name: "Natural Moisturizing Factors + HA", role: "MOISTURISER", price: 700, fragrance: "none", ingredientIds: ["sodium_hyaluronate", "glycerin", "allantoin"], suits: ["normal", "combination", "dry"], about: "A simple non-greasy moisturiser with amino acids and hyaluronic acid.", use: CREAM, code: "0769915190731" },
  { id: "neutrogena-hydro-boost", brand: "Neutrogena", name: "Hydro Boost Water Gel", role: "MOISTURISER", price: 1050, fragrance: "listed", ingredientIds: ["sodium_hyaluronate", "glycerin", "dimethicone", "fragrance"], suits: ["oily", "combination"], about: "A light gel moisturiser that sinks in quickly.", use: CREAM, code: "0070501110478" },
  { id: "cerave-moisturising-cream", brand: "CeraVe", name: "Moisturizing Cream", role: "MOISTURISER", price: 1499, fragrance: "none", ingredientIds: ["ceramides", "sodium_hyaluronate", "glycerin", "petrolatum", "dimethicone"], suits: ["dry", "normal"], about: "A rich cream with three ceramides for skin that feels dry or tight.", use: CREAM, code: "3606000537422" },
  { id: "cerave-pm-lotion", brand: "CeraVe", name: "PM Facial Moisturizing Lotion", role: "MOISTURISER", price: 1299, fragrance: "none", ingredientIds: ["ceramides", "niacinamide", "sodium_hyaluronate", "glycerin", "dimethicone"], suits: ["oily", "combination", "normal"], about: "A light evening lotion with niacinamide and ceramides.", use: CREAM, code: "3606000537453" },
  { id: "cerave-am-spf30", brand: "CeraVe", name: "AM Facial Moisturizing Lotion SPF 30", role: "SUNSCREEN", price: 1399, fragrance: "none", ingredientIds: ["zinc_oxide", "organic_uv_filters", "ceramides", "niacinamide", "sodium_hyaluronate", "glycerin", "dimethicone"], suits: ["normal", "combination", "dry"], about: "Moisturiser and SPF 30 in one morning step.", use: SUN, code: "0793379245584" },
  { id: "lrp-toleriane-spf30", brand: "La Roche-Posay", name: "Toleriane Double Repair Moisturizer UV SPF 30", role: "SUNSCREEN", price: 1999, fragrance: "none", ingredientIds: ["organic_uv_filters", "ceramides", "niacinamide", "glycerin", "allantoin", "dimethicone"], suits: ["dry", "normal", "combination"], about: "A daily moisturiser with SPF 30, niacinamide and a ceramide.", use: SUN, code: "3337875545846" },
  { id: "lrp-anthelios-xl", brand: "La Roche-Posay", name: "Anthelios XL Ultra-Light SPF 50+", role: "SUNSCREEN", price: 1699, fragrance: "none", ingredientIds: ["organic_uv_filters", "glycerin", "dimethicone", "mild_surfactants"], suits: ["oily", "combination", "normal"], about: "A very light, high-protection face fluid. Contains alcohol, which can sting reactive skin.", use: SUN, code: "3337872414527" },
  { id: "bioderma-photoderm-max", brand: "Bioderma", name: "Photoderm Max Aquafluide SPF 50+", role: "SUNSCREEN", price: 1599, fragrance: "none", ingredientIds: ["organic_uv_filters", "glycerin", "mild_surfactants"], suits: ["oily", "combination", "normal", "dry"], about: "A dry-touch SPF 50+ fluid for daily use.", use: SUN, code: "3401561197715" },
];

export const PRODUCTS_BY_ID: Record<string, Product> = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

export const productPhoto = (p: Product) => `/store/${p.id}.webp`;
export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

/** Hard exclusions from the person's own answers. Unknown fragrance counts as a no when they avoid it. */
export function suitsAnswers(p: Product, prefs: Preferences, avoid: string[]): boolean {
  if (avoidsFragrance(prefs) && p.fragrance !== "none") return false;
  if (prefs.sensitivity === "VERY" && p.role === "TREATMENT_SERUM") return false;
  if (avoid.length && p.fragrance === "unknown") return false; // no ingredient list to check
  return !p.ingredientIds.some((i) => avoid.includes(i));
}

export type Bag = Record<string, number>;
export const MAX_QUANTITY = 9;

export interface DemoOrder {
  id: string;
  timestamp: number;
  lines: { id: string; quantity: number }[];
  total: number;
}

/** Stored data is checked; unknown products and odd quantities are dropped. */
export function parseBag(v: unknown): Bag {
  if (typeof v !== "object" || v === null) return {};
  return Object.fromEntries(
    Object.entries(v).filter(([id, n]) => Object.hasOwn(PRODUCTS_BY_ID, id) && Number.isInteger(n) && n > 0 && n <= MAX_QUANTITY),
  );
}

export const bagLines = (bag: Bag) => Object.entries(bag).map(([id, quantity]) => ({ product: PRODUCTS_BY_ID[id], quantity }));
export const bagTotal = (bag: Bag) => bagLines(bag).reduce((s, l) => s + l.product.price * l.quantity, 0);
export const bagCount = (bag: Bag) => Object.values(bag).reduce((s, n) => s + n, 0);
