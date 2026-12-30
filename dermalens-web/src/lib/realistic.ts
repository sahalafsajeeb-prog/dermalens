/** Set NEXT_PUBLIC_REALISTIC_HAIR to "on" once billing is active for the Gemini key. Until then the button isn't shown. */
export const REALISTIC = process.env.NEXT_PUBLIC_REALISTIC_HAIR === "on";

/** Follows "Photos are" in the privacy wording, so it stays true either way. */
export const UPLOADS = REALISTIC ? "uploaded only if you ask for a realistic hairstyle picture and agree first" : "never uploaded";
