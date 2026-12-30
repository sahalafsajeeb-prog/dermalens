import type { Point } from "./types";

// Face-shape estimate and hairstyle rules. Proportions of the face outline only: nothing here
// guesses gender, age or ethnicity, and every style is offered to everyone.

export type FaceShape = "OVAL" | "ROUND" | "SQUARE" | "LONG" | "HEART" | "DIAMOND";
export type HairType = "STRAIGHT" | "WAVY" | "CURLY" | "COILY";
export type HairLength = "SHORT" | "MEDIUM" | "LONG";
type Effect = "HEIGHT" | "LENGTH" | "SOFT" | "WIDTH" | "FRINGE" | "JAW";

export interface HairChoices {
  shape: FaceShape;
  type: HairType | null;
  length: HairLength | null;
  saved: string[];
}

export interface FaceFit {
  top: Point;
  left: Point;
  right: Point;
  /** Points round the face, in the order of OUTLINE_POINTS in tryon-core.ts. */
  outline: Point[];
  /** Each divided by the width across the cheekbones. */
  ratios: { length: number; jaw: number; forehead: number };
}

export const HAIR_TYPE_LABEL: Record<HairType, string> = { STRAIGHT: "Straight", WAVY: "Wavy", CURLY: "Curly", COILY: "Coily" };
export const HAIR_LENGTH_LABEL: Record<HairLength, string> = { SHORT: "Short", MEDIUM: "Medium", LONG: "Long" };

export const SHAPE_TEXT: Record<FaceShape, { name: string; look: string }> = {
  OVAL: { name: "Oval", look: "A little longer than wide, with a gently curved jaw." },
  ROUND: { name: "Round", look: "About as long as it is wide, with soft curves." },
  SQUARE: { name: "Square", look: "Forehead, cheeks and jaw are similar in width." },
  LONG: { name: "Long", look: "Clearly longer than wide, with even sides." },
  HEART: { name: "Heart", look: "Wider at the forehead, narrowing to the chin." },
  DIAMOND: { name: "Diamond", look: "Widest at the cheekbones." },
};
export const SHAPES = Object.keys(SHAPE_TEXT) as FaceShape[];

// Proportions of MediaPipe's own average face model, measured between the same points we use.
const AVERAGE = { length: 1.152, jaw: 0.775, forehead: 0.819 };
// Typical outline of each shape relative to that average. Our own estimates, not validated.
const TYPICAL: Record<FaceShape, [length: number, jaw: number, forehead: number]> = {
  OVAL: [1.03, 0.98, 1.0],
  ROUND: [0.92, 1.02, 1.0],
  SQUARE: [0.97, 1.09, 1.03],
  LONG: [1.14, 1.0, 1.0],
  HEART: [1.0, 0.91, 1.05],
  DIAMOND: [1.02, 0.92, 0.94],
};

/** Closest shape, plus the runner-up when the two are hard to tell apart. */
export function estimateShape(r: FaceFit["ratios"]): { shape: FaceShape; near: FaceShape | null } {
  const v = [r.length / AVERAGE.length, r.jaw / AVERAGE.jaw, r.forehead / AVERAGE.forehead];
  const ranked = SHAPES.map((shape) => ({ shape, d: Math.hypot(...TYPICAL[shape].map((t, i) => t - v[i])) })).sort((a, b) => a.d - b.d);
  return { shape: ranked[0].shape, near: ranked[1].d - ranked[0].d < 0.03 ? ranked[1].shape : null };
}

const WANTS: Record<FaceShape, Partial<Record<Effect, string>>> = {
  OVAL: {
    SOFT: "Soft movement follows your balanced outline.",
    HEIGHT: "Your proportions carry height on top easily.",
    FRINGE: "A balanced outline leaves room for a fringe.",
    LENGTH: "Length keeps your balanced outline open.",
  },
  ROUND: {
    HEIGHT: "Height on top makes a round face look longer.",
    LENGTH: "Length past the chin draws the eye down.",
  },
  SQUARE: {
    SOFT: "Soft texture eases a strong jaw.",
    HEIGHT: "Height on top balances a wide jaw.",
  },
  LONG: {
    FRINGE: "A fringe makes a long face look shorter.",
    WIDTH: "Fullness at the sides adds width.",
  },
  HEART: {
    JAW: "Fullness near the jaw balances a wider forehead.",
    FRINGE: "A fringe softens a wider forehead.",
    SOFT: "Soft ends add shape around a narrow chin.",
  },
  DIAMOND: {
    FRINGE: "A fringe adds width at the forehead.",
    JAW: "Fullness near the jaw balances wide cheekbones.",
    WIDTH: "Volume around the head evens out the cheekbones.",
  },
};

export interface HairStyle {
  id: string;
  name: string;
  length: HairLength;
  types: HairType[];
  effects: Effect[];
  /** What to say at the salon or barber. */
  ask: string;
  care: string;
}

// Every style here has a photo in public/photos/hair with the same name.
export const STYLES: HairStyle[] = [
  { id: "swept-back", name: "Swept-back top", length: "SHORT", types: ["STRAIGHT", "WAVY"], effects: ["HEIGHT"], ask: "Tapered sides with 7 to 10 cm left on top to comb back.", care: "Blow-dry upwards. Trim every 4 weeks." },
  { id: "side-part", name: "Neat side part", length: "SHORT", types: ["STRAIGHT", "WAVY"], effects: ["HEIGHT", "SOFT"], ask: "Short sides and a slightly longer top, parted to one side.", care: "Comb in place. Trim every 4 weeks." },
  { id: "skin-fade", name: "Skin fade", length: "SHORT", types: ["STRAIGHT", "WAVY", "CURLY", "COILY"], effects: ["HEIGHT"], ask: "A skin fade at the neck and sides, blended into a short top.", care: "Quick to style. Fade again every 2 to 3 weeks." },
  { id: "natural-crop", name: "Short natural crop", length: "SHORT", types: ["COILY", "CURLY"], effects: ["SOFT"], ask: "An even, close crop that follows the shape of the head.", care: "Very little. Trim every 3 to 4 weeks." },
  { id: "pixie", name: "Pixie cut", length: "SHORT", types: ["STRAIGHT", "WAVY"], effects: ["FRINGE", "SOFT"], ask: "Short at the neck and ears, with a longer top and fringe.", care: "Quick to dry. Trim every 5 to 6 weeks." },
  { id: "curly-top", name: "Loose curly top", length: "SHORT", types: ["WAVY", "CURLY"], effects: ["HEIGHT", "SOFT", "WIDTH"], ask: "Shorter sides, with the curls left long and loose on top.", care: "Curl cream on damp hair. Trim every 5 weeks." },
  { id: "cornrows", name: "Cornrows", length: "SHORT", types: ["COILY", "CURLY"], effects: ["HEIGHT"], ask: "Straight-back cornrows, not too tight at the hairline.", care: "Oil the scalp. Redo after 2 to 4 weeks." },
  { id: "bob", name: "Straight bob", length: "MEDIUM", types: ["STRAIGHT"], effects: ["JAW", "LENGTH"], ask: "A one-length bob ending just below the chin.", care: "Trim every 6 to 8 weeks." },
  { id: "fringe-bob", name: "Short bob with a fringe", length: "MEDIUM", types: ["STRAIGHT", "WAVY"], effects: ["FRINGE", "JAW"], ask: "A bob that is shorter at the back, with a full fringe.", care: "Fringe trim every 3 to 4 weeks." },
  { id: "shoulder-layers", name: "Shoulder-length layers", length: "MEDIUM", types: ["STRAIGHT", "WAVY"], effects: ["LENGTH", "SOFT"], ask: "A shoulder-length cut with light layers at the ends.", care: "Trim every 8 weeks." },
  { id: "shoulder-curls", name: "Shoulder-length curls", length: "MEDIUM", types: ["CURLY", "COILY", "WAVY"], effects: ["WIDTH", "SOFT", "JAW"], ask: "Rounded layers cut to your curl pattern, ending at the shoulder.", care: "Air-dry with curl cream." },
  { id: "braided-crown", name: "Braided updo", length: "MEDIUM", types: ["COILY", "CURLY"], effects: ["HEIGHT"], ask: "Small braids gathered up and back from the face.", care: "Cover at night. Redo after 4 to 6 weeks." },
  { id: "long-layers", name: "Long layers", length: "LONG", types: ["STRAIGHT", "WAVY"], effects: ["LENGTH", "SOFT"], ask: "Keep the length, with layers starting below the chin.", care: "Trim every 8 to 10 weeks." },
  { id: "long-sleek", name: "Long and sleek", length: "LONG", types: ["STRAIGHT"], effects: ["LENGTH"], ask: "One length with blunt ends and a natural parting.", care: "Use heat protection. Trim every 8 to 10 weeks." },
  { id: "framing-waves", name: "Face-framing waves", length: "LONG", types: ["STRAIGHT", "WAVY"], effects: ["SOFT", "FRINGE", "JAW"], ask: "Long layers with shorter pieces that frame the cheekbones.", care: "Wave with a large barrel. Trim every 8 weeks." },
  { id: "brushed-waves", name: "Brushed-out waves", length: "LONG", types: ["WAVY", "CURLY", "STRAIGHT"], effects: ["WIDTH", "SOFT"], ask: "Long layers, set in curls and brushed into soft waves.", care: "Best for occasions. Hold with light spray." },
  { id: "full-curls", name: "Full, loose curls", length: "LONG", types: ["CURLY", "COILY"], effects: ["WIDTH", "SOFT", "JAW"], ask: "Long layers that keep volume at the sides.", care: "Leave-in conditioner, then air-dry or diffuse." },
  { id: "soft-curls", name: "Long, soft curls", length: "LONG", types: ["CURLY", "WAVY"], effects: ["LENGTH", "SOFT"], ask: "Long layers with the weight kept at the ends.", care: "Scrunch in mousse and air-dry." },
  { id: "long-braids", name: "Long braids", length: "LONG", types: ["COILY", "CURLY"], effects: ["LENGTH", "HEIGHT"], ask: "Long box braids, worn down or wrapped up on top.", care: "Oil the scalp. Take out after 6 to 8 weeks." },
];
export const STYLES_BY_ID: Record<string, HairStyle> = Object.fromEntries(STYLES.map((s) => [s.id, s]));
/** A real photo of the cut (credits in public/photos/CREDITS.md). */
export const hairPhoto = (id: string) => `/photos/hair/${id}.webp`;

export interface HairMatch {
  style: HairStyle;
  /** Null when it fits the hair but isn't a usual pick for the face shape. */
  reason: string | null;
}

/** Hair type and length are kept to; face shape only decides the order. */
export function suggestStyles(shape: FaceShape, type: HairType | null, length: HairLength | null): HairMatch[] {
  const wants = WANTS[shape];
  const order = Object.keys(wants) as Effect[];
  return STYLES.filter((s) => (!type || s.types.includes(type)) && (!length || s.length === length))
    .map((style) => {
      const hits = order.filter((e) => style.effects.includes(e));
      const score = hits.reduce((n, e) => n + order.length - order.indexOf(e), 0);
      return { style, score, reason: hits.length ? wants[hits[0]]! : null };
    })
    .sort((a, b) => b.score - a.score)
    .map(({ style, reason }) => ({ style, reason }));
}
