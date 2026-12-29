import type { IndicatorKind } from "./types";

// General self-care and when to get help. Written for DermaLens from the public pages in SOURCES;
// not reviewed by a clinician. It never says what a skin change is.

export const CARE: Record<IndicatorKind, string[]> = {
  COLOUR_VARIATION: [
    "Use a broad-spectrum sunscreen, SPF 30 or higher, every morning.",
    "Take photos in the same light if you want to compare. Light alone can cause this.",
  ],
  REDNESS_LIKE: [
    "Wash with lukewarm water and your fingertips. Don't scrub.",
    "Pause scrubs, strong acids and fragranced products until your skin feels calm.",
    "If it is sore, hot, itchy or not settling, ask a pharmacist or doctor.",
  ],
  SPOT_LIKE_CONTRAST: [
    "Use sunscreen daily, and don't pick at marks.",
    "Freckles, moles, hair and shadows all count here, so check in a mirror too.",
    "Show a doctor any mark that is new, changing or bleeding.",
  ],
  SHINE: [
    "Wash twice a day at most, and after sweating. Washing more can irritate skin.",
    "Choose light, non-greasy textures. Damp skin and bright lamps also look shiny.",
  ],
  TEXTURE: [
    "Moisturise after washing, while skin is still slightly damp.",
    "Avoid harsh scrubs. Facial hair and camera noise also add texture.",
  ],
  AREA_DIFFERENCE: [
    "Shadows are the most common cause. Try again facing a window.",
    "Cover the whole face with sunscreen, including the edges.",
  ],
};

export const HELP: { title: string; urgent?: boolean; items: string[] }[] = [
  {
    title: "Emergency: call now (112 in India)",
    urgent: true,
    items: ["Sudden swelling of the lips, mouth, throat or tongue", "Trouble breathing, or feeling faint, with a skin reaction"],
  },
  {
    title: "Get medical help today",
    items: ["Skin that is painful, hot and swollen", "A spreading rash with fever, or feeling very unwell", "Pain or swelling around an eye"],
  },
  {
    title: "Book a doctor or dermatologist",
    items: [
      "A mole or mark that is new, or changing in size, shape or colour",
      "A sore that hasn't healed after 4 weeks",
      "Anything that bleeds, keeps coming back or worries you",
    ],
  },
  {
    title: "Ask a pharmacist",
    items: ["Dry, itchy or easily irritated skin", "A product that stings, or which products are safe together", "Skincare in pregnancy or alongside medicines"],
  },
];

export const SOURCES = [
  { label: "NHS: melanoma", href: "https://www.nhs.uk/conditions/melanoma-skin-cancer/" },
  { label: "NHS: non-melanoma skin cancer", href: "https://www.nhs.uk/conditions/non-melanoma-skin-cancer/" },
  { label: "NHS: cellulitis", href: "https://www.nhs.uk/conditions/cellulitis/" },
  { label: "NHS: anaphylaxis", href: "https://www.nhs.uk/conditions/anaphylaxis/" },
  { label: "AAD: face washing", href: "https://www.aad.org/public/everyday-care/skin-care-basics/care/face-washing-101" },
  { label: "AAD: sunscreen", href: "https://www.aad.org/public/everyday-care/sun-protection/shade-clothing-sunscreen/how-to-apply-sunscreen" },
];
