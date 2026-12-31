// Delivery address for demo orders. Kept in this browser only, never sent or synced.

export interface Address {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  pin: string;
  city: string;
  state: string;
}

export const EMPTY_ADDRESS: Address = { name: "", phone: "", line1: "", line2: "", pin: "", city: "", state: "" };

export const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal",
];

const MAX = 120;

/** Trims every field, and reduces the mobile and PIN to plain digits ("+91 98765 43210" becomes "9876543210"). */
export function tidyAddress(a: Address): Address {
  const text = (s: string) => s.trim().replace(/\s+/g, " ").slice(0, MAX);
  const digits = a.phone.replace(/[\s()-]/g, "").replace(/^(\+91|0091|91(?=\d{10}$)|0)/, "");
  return { name: text(a.name), phone: digits, line1: text(a.line1), line2: text(a.line2), pin: a.pin.replace(/\s/g, ""), city: text(a.city), state: a.state };
}

/** What still needs fixing, by field. Expects a tidied address. */
export function addressErrors(a: Address): Partial<Record<keyof Address, string>> {
  const errors: Partial<Record<keyof Address, string>> = {};
  if (a.name.length < 2) errors.name = "Enter the full name";
  if (!/^[6-9]\d{9}$/.test(a.phone)) errors.phone = "Enter a 10-digit Indian mobile number";
  if (a.line1.length < 3) errors.line1 = "Enter the house number and street";
  if (!/^[1-9]\d{5}$/.test(a.pin)) errors.pin = "Enter a 6-digit PIN code";
  if (a.city.length < 2) errors.city = "Enter the city or town";
  if (!STATES.includes(a.state)) errors.state = "Choose a state";
  return errors;
}

/** Stored data is checked; anything that isn't a complete address is ignored. */
export function parseAddress(v: unknown): Address | null {
  if (typeof v !== "object" || v === null) return null;
  const from = v as Record<string, unknown>;
  const read = Object.fromEntries(Object.keys(EMPTY_ADDRESS).map((k) => [k, typeof from[k] === "string" ? from[k] : ""]));
  const a = tidyAddress(read as unknown as Address);
  return Object.keys(addressErrors(a)).length ? null : a;
}

export const addressLines = (a: Address) => [a.name, a.line1, a.line2, `${a.city}, ${a.state} ${a.pin}`, `Mobile ${a.phone}`].filter(Boolean);
