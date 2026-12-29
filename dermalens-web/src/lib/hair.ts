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
  chin: Point;
  left: Point;
  right: Point;
  oval: Point[];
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

export const STYLES: HairStyle[] = [
  { id: "textured-crop", name: "Textured crop", length: "SHORT", types: ["STRAIGHT", "WAVY", "CURLY"], effects: ["FRINGE", "SOFT"], ask: "Short sides, choppy texture on top, with a short fringe.", care: "Trim every 4 to 5 weeks." },
  { id: "quiff", name: "Quiff", length: "SHORT", types: ["STRAIGHT", "WAVY"], effects: ["HEIGHT"], ask: "Tapered sides with 7 to 10 cm left on top to brush up and back.", care: "Blow-dry upwards. Trim every 4 weeks." },
  { id: "side-part", name: "Classic side part", length: "SHORT", types: ["STRAIGHT", "WAVY"], effects: ["HEIGHT", "SOFT"], ask: "A scissor cut with a natural side parting and tapered neck.", care: "Comb in place. Trim every 4 to 5 weeks." },
  { id: "buzz", name: "Buzz cut", length: "SHORT", types: ["STRAIGHT", "WAVY", "CURLY", "COILY"], effects: ["SOFT"], ask: "One clipper length all over, with a soft taper at the neck.", care: "Almost none. Clip every 2 to 3 weeks." },
  { id: "pixie", name: "Pixie with long fringe", length: "SHORT", types: ["STRAIGHT", "WAVY", "CURLY"], effects: ["FRINGE", "SOFT", "WIDTH"], ask: "Short at the neck, with a long fringe swept to one side.", care: "Quick to dry. Trim every 5 to 6 weeks." },
  { id: "curl-top", name: "Curly top, short sides", length: "SHORT", types: ["CURLY", "COILY"], effects: ["HEIGHT", "SOFT"], ask: "Low taper on the sides, with the curls kept long on top.", care: "Leave-in conditioner. Trim every 4 weeks." },
  { id: "round-afro", name: "Rounded afro", length: "SHORT", types: ["COILY", "CURLY"], effects: ["WIDTH", "SOFT", "JAW"], ask: "Shape it into an even, rounded outline.", care: "Moisturise often and reshape every 6 weeks." },
  { id: "bob", name: "Chin-length bob", length: "MEDIUM", types: ["STRAIGHT", "WAVY"], effects: ["JAW", "WIDTH"], ask: "A bob that ends at the chin, with slightly soft ends.", care: "Trim every 6 to 8 weeks." },
  { id: "fringe-bob", name: "Bob with a full fringe", length: "MEDIUM", types: ["STRAIGHT", "WAVY"], effects: ["FRINGE", "JAW"], ask: "A chin-length bob with a brow-length fringe.", care: "Fringe trim every 3 to 4 weeks." },
  { id: "long-bob", name: "Long bob", length: "MEDIUM", types: ["STRAIGHT", "WAVY", "CURLY"], effects: ["LENGTH", "SOFT"], ask: "A collarbone-length cut with light layers.", care: "Trim every 8 weeks." },
  { id: "curly-shag", name: "Curly shag", length: "MEDIUM", types: ["WAVY", "CURLY", "COILY"], effects: ["FRINGE", "WIDTH", "SOFT", "JAW"], ask: "Layers all over with a loose fringe, cut to your curl pattern.", care: "Air-dry with curl cream." },
  { id: "box-braids", name: "Shoulder-length braids", length: "MEDIUM", types: ["CURLY", "COILY"], effects: ["LENGTH", "SOFT"], ask: "Medium box braids to the shoulder, not too tight at the hairline.", care: "Oil the scalp. Take out after 6 to 8 weeks." },
  { id: "curtain-layers", name: "Layers with curtain fringe", length: "LONG", types: ["STRAIGHT", "WAVY"], effects: ["FRINGE", "SOFT", "JAW"], ask: "Long layers with a fringe that parts and blends at the cheekbones.", care: "Blow-dry the fringe. Trim every 8 weeks." },
  { id: "long-layers", name: "Long layers", length: "LONG", types: ["STRAIGHT", "WAVY", "CURLY", "COILY"], effects: ["LENGTH", "SOFT"], ask: "Keep the length, with layers starting below the chin.", care: "Trim every 8 to 10 weeks." },
  { id: "side-waves", name: "Side-parted waves", length: "LONG", types: ["WAVY", "CURLY"], effects: ["WIDTH", "SOFT", "HEIGHT"], ask: "Long, light layers with a deep side parting.", care: "Scrunch in mousse and air-dry." },
  { id: "long-twists", name: "Long twists", length: "LONG", types: ["COILY", "CURLY"], effects: ["LENGTH", "SOFT", "WIDTH"], ask: "Two-strand twists past the shoulder, gentle at the hairline.", care: "Cover at night. Redo after 6 weeks." },
];
export const STYLES_BY_ID: Record<string, HairStyle> = Object.fromEntries(STYLES.map((s) => [s.id, s]));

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
