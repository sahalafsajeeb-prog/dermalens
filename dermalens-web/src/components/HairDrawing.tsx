import { useId, type ReactNode } from "react";
import type { FaceFit, FaceShape } from "@/lib/hair";

// Flat hairstyle drawings on a 200 x 240 head: cheekbones at x 50 and 150 (y 112), the top of the
// face outline at y 62 and the chin at y 182. The same drawing is placed over a photo by matching
// those four points, so a card and the photo always show the same style.

const HAIR = "#4b3327";
const SHADE = "#35231a";
const PAPER = "#fffdf2";
const LINE = "#6b5630";

/** Half-widths at the forehead, cheeks and jaw, then the chin height. */
const FACE: Record<FaceShape, [forehead: number, cheek: number, jaw: number, chin: number]> = {
  OVAL: [45, 50, 35, 182],
  ROUND: [47, 54, 43, 172],
  SQUARE: [49, 50, 47, 177],
  LONG: [44, 46, 36, 192],
  HEART: [49, 50, 28, 184],
  DIAMOND: [39, 53, 29, 183],
};

function facePath(shape: FaceShape): string {
  const [f, c, j, chin] = FACE[shape];
  const l = (n: number) => 100 - n;
  const r = (n: number) => 100 + n;
  return `M${l(f)} 74C${l(f)} 34 ${r(f)} 34 ${r(f)} 74C${r(f)} 90 ${r(c)} 96 ${r(c)} 112C${r(c)} 134 ${r(j + 5)} 146 ${r(j)} 156C${r(j - 9)} 172 ${r(17)} ${chin} 100 ${chin}C${l(17)} ${chin} ${l(j - 9)} 172 ${l(j)} 156C${l(j + 5)} 146 ${l(c)} 134 ${l(c)} 112C${l(c)} 96 ${l(f)} 90 ${l(f)} 74Z`;
}

/** Round curls along an arc. Angles in degrees, 0 at the right, 90 at the top. */
const ring = (cx: number, cy: number, rx: number, ry: number, r: number, from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const a = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180;
    return <circle key={`${cx}-${cy}-${i}-${r}`} cx={Math.round((cx + rx * Math.cos(a)) * 10) / 10} cy={Math.round((cy - ry * Math.sin(a)) * 10) / 10} r={r} />;
  });

const strands = (d: string) => <path d={d} fill="none" stroke={SHADE} strokeWidth="2.5" strokeLinecap="round" />;

const rope = (xs: number[], from: number, to: number) => (
  <>
    <path d={xs.map((x) => `M${x} ${from}V${to}`).join("")} fill="none" stroke={HAIR} strokeWidth="9" strokeLinecap="round" />
    <path d={xs.map((x) => `M${x} ${from}V${to}`).join("")} fill="none" stroke={SHADE} strokeWidth="9" strokeDasharray="2 9" />
  </>
);

const CAP = "M48 108C40 58 56 22 100 21C144 22 160 58 152 108C148 98 147 84 141 76C122 65 78 65 59 76C53 84 52 98 48 108Z";
const CENTRE = (end: number) =>
  `M100 22C58 20 42 56 42 ${end - 6}C46 ${end + 3} 57 ${end + 2} 59 ${end - 8}C56 116 66 82 100 50C134 82 144 116 141 ${end - 8}C143 ${end + 2} 154 ${end + 3} 158 ${end - 6}C158 56 142 20 100 22Z`;
const BACK = (end: number, out = 0) =>
  `M${42 - out} ${end}C${36 - out} 100 36 18 100 17C164 18 ${164 + out} 100 ${158 + out} ${end}C142 ${end + 9} 58 ${end + 9} ${42 - out} ${end}Z`;

/** `back` goes behind the face and neck, `front` over the forehead and sides. */
const STYLE: Record<string, { back?: ReactNode; front: ReactNode }> = {
  "textured-crop": {
    front: (
      <>
        <path d="M49 100C42 58 56 25 100 23C144 25 158 58 151 100L146 80L138 88L129 78L119 90L109 79L98 91L87 79L77 89L68 79L60 88L54 80Z" />
        {strands("M78 42L72 62M98 36L96 60M120 41L122 62")}
      </>
    ),
  },
  quiff: {
    front: (
      <>
        <path d="M50 102C45 78 46 60 54 48C54 24 84 6 112 9C140 10 154 28 148 50C154 62 155 80 150 102C147 88 146 76 139 66C118 56 84 72 61 66C54 76 53 90 50 102Z" />
        {strands("M70 50C78 32 96 22 116 22M90 52C98 40 112 34 130 36")}
      </>
    ),
  },
  "side-part": {
    front: (
      <>
        <path d="M49 104C41 58 58 22 100 21C146 22 159 58 151 104C147 92 147 78 141 70C116 72 88 62 74 44C71 58 63 70 58 76C53 84 52 92 49 104Z" />
        {strands("M84 42C98 56 118 62 136 60M96 32C108 42 124 48 140 48")}
      </>
    ),
  },
  buzz: { front: <path opacity="0.8" d="M51 92C47 52 62 31 100 30C138 31 153 52 149 92C146 80 143 72 134 67C114 61 86 61 66 67C57 72 54 80 51 92Z" /> },
  pixie: {
    front: (
      <>
        <path d="M47 122C37 62 54 20 100 18C150 20 163 62 153 124C148 120 147 110 145 98C143 82 139 72 131 64C114 92 80 100 55 94C54 106 52 116 47 122Z" />
        {strands("M126 44C110 68 86 80 62 82M108 34C98 52 82 62 64 66")}
      </>
    ),
  },
  "curl-top": {
    front: (
      <>
        <path opacity="0.75" d={CAP} />
        {ring(100, 62, 42, 34, 14, 0, 180, 9)}
        {ring(100, 60, 26, 14, 14, 0, 180, 5)}
        {ring(100, 70, 34, 4, 9, 0, 180, 6)}
      </>
    ),
  },
  "round-afro": {
    back: (
      <>
        <ellipse cx="100" cy="88" rx="72" ry="70" />
        {ring(100, 88, 70, 68, 12, -45, 225, 22)}
      </>
    ),
    front: (
      <>
        <path d={CAP} />
        {ring(100, 78, 42, 14, 10, 0, 180, 9)}
        {ring(100, 100, 52, 60, 9, -8, 188, 14)}
      </>
    ),
  },
  bob: { back: <path d={BACK(160, 2)} />, front: <path d={CENTRE(166)} /> },
  "fringe-bob": {
    back: <path d={BACK(160, 2)} />,
    front: (
      <>
        <path d="M43 158C36 56 54 19 100 18C146 19 164 56 157 158C152 166 142 164 140 156C143 128 143 104 140 84C116 90 84 90 60 84C57 104 57 128 60 156C58 164 48 166 43 158Z" />
        {strands("M82 44V74M100 40V78M118 44V74")}
      </>
    ),
  },
  "long-bob": { back: <path d={BACK(196)} />, front: <path d={CENTRE(198)} /> },
  "curly-shag": {
    back: (
      <>
        <path d={BACK(178, 2)} />
        {ring(100, 110, 62, 80, 13, -58, 238, 22)}
      </>
    ),
    front: (
      <>
        <path d={CAP} />
        {ring(100, 82, 38, 8, 10, 0, 180, 7)}
        {ring(100, 112, 55, 58, 11, -40, 40, 6)}
        {ring(100, 112, 55, 58, 11, 140, 220, 6)}
      </>
    ),
  },
  "box-braids": {
    back: <path d={BACK(150)} />,
    front: (
      <>
        <path d={CAP} />
        {strands("M100 24V66M80 28L74 68M120 28L126 68M64 40L58 76M136 40L142 76")}
        {rope([39, 49, 151, 161], 96, 204)}
      </>
    ),
  },
  "curtain-layers": {
    back: <path d={BACK(222, 4)} />,
    front: (
      <>
        <path d="M100 22C56 20 40 58 40 214C46 226 58 222 58 208C54 164 54 124 58 100C76 94 92 78 100 50C108 78 124 94 142 100C146 124 146 164 142 208C142 222 154 226 160 214C160 58 144 20 100 22Z" />
        {strands("M88 38C82 62 70 78 54 88M112 38C118 62 130 78 146 88")}
      </>
    ),
  },
  "long-layers": { back: <path d={BACK(224, 2)} />, front: <path d={CENTRE(224)} /> },
  "side-waves": {
    back: <path d="M38 216C24 196 42 178 34 156C26 134 40 118 38 92C38 44 62 16 104 17C150 18 164 52 162 92C160 118 176 134 166 156C158 178 176 196 162 216C142 226 58 226 38 216Z" />,
    front: (
      <>
        <path d="M76 40C52 58 56 96 50 116C42 134 58 150 50 170C44 186 54 200 48 216C34 212 38 196 34 184C28 164 40 150 36 132C34 60 54 20 104 18C152 20 166 60 164 132C160 150 174 164 166 184C162 198 168 212 154 218C146 200 156 188 148 170C140 150 156 134 149 114C146 88 134 72 116 64C100 58 86 52 76 40Z" />
        {strands("M88 38C112 50 140 62 150 92")}
      </>
    ),
  },
  "long-twists": {
    back: <path d={BACK(196, 2)} />,
    front: (
      <>
        <path d={CENTRE(120)} />
        {rope([36, 46, 56, 144, 154, 164], 108, 222)}
      </>
    ),
  },
};

const Hair = ({ children }: { children: ReactNode }) => <g fill={HAIR}>{children}</g>;

/** A plain head with a style on it. Paper-coloured on purpose: it isn't meant to look like anyone. */
export function HairDrawing({ styleId, shape, className = "" }: { styleId?: string; shape: FaceShape; className?: string }) {
  const style = styleId ? STYLE[styleId] : null;
  const chin = FACE[shape][3];
  return (
    <svg viewBox="14 0 172 240" preserveAspectRatio="xMidYMax meet" className={className} aria-hidden>
      {style?.back ? <Hair>{style.back}</Hair> : null}
      <path d={`M82 ${chin - 26}V204C82 216 40 214 30 240H170C160 214 118 216 118 204V${chin - 26}Z`} fill={PAPER} stroke={LINE} strokeWidth="2.5" />
      <path d={facePath(shape)} fill={PAPER} stroke={LINE} strokeWidth="2.5" />
      <g fill="none" stroke={LINE} strokeWidth="3" strokeLinecap="round">
        <path d="M70 114C74 119 84 119 88 114M112 114C116 119 126 119 130 114M88 150C94 156 106 156 112 150" />
        <path d="M100 122L97 134H102" strokeWidth="2.5" />
      </g>
      {style ? <Hair>{style.front}</Hair> : null}
    </svg>
  );
}

/** The photo, cropped to a portrait, with the drawn style lined up on the face. */
export function HairOnPhoto({ url, width, height, fit, styleId, alt }: { url: string; width: number; height: number; fit: FaceFit; styleId: string | null; alt: string }) {
  const mask = useId();
  const { top, chin, left, right, oval } = fit;
  const face = Math.hypot(right.x - left.x, right.y - left.y);
  // Portrait crop around the head, kept inside the photo.
  const w = Math.min(width, height * 0.8, face * 2.5);
  const h = w / 0.8;
  const x = Math.max(0, Math.min(width - w, (left.x + right.x) / 2 - w / 2));
  const y = Math.max(0, Math.min(height - h, top.y - h * 0.24));

  // Across the cheekbones is 100 units and forehead to chin is 120.
  const ax = (right.x - left.x) / 100;
  const ay = (right.y - left.y) / 100;
  const bx = (chin.x - top.x) / 120;
  const by = (chin.y - top.y) / 120;
  const midX = (left.x + right.x) / 2;
  const at = `matrix(${ax} ${ay} ${bx} ${by} ${midX - 100 * ax - 112 * bx} ${(left.y + right.y) / 2 - 100 * ay - 112 * by})`;
  const style = styleId ? STYLE[styleId] : null;
  const neck = face * 0.3;

  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} className="block h-auto w-full rounded-lg" role="img" aria-label={alt}>
      <mask id={mask} maskUnits="userSpaceOnUse" x={x} y={y} width={w} height={h}>
        <rect x={x} y={y} width={w} height={h} fill="#fff" />
        <polygon points={oval.map((p) => `${p.x},${p.y}`).join(" ")} fill="#000" />
        <rect x={chin.x - neck} y={chin.y - face * 0.25} width={neck * 2} height={face * 1.5} fill="#000" />
      </mask>
      <image href={url} width={width} height={height} />
      {style?.back ? (
        <g mask={`url(#${mask})`}>
          <g transform={at}>
            <Hair>{style.back}</Hair>
          </g>
        </g>
      ) : null}
      {style ? (
        <g transform={at}>
          <Hair>{style.front}</Hair>
        </g>
      ) : null}
    </svg>
  );
}
