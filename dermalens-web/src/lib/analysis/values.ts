import type { IndicatorKind, RegionMeasurement } from "../types";

/** Colour distance with lightness half-weighted, because light falls unevenly on a face. */
export function areaDistance(a: { meanL: number; meanA: number; meanB: number }, b: { meanL: number; meanA: number; meanB: number }): number {
  return Math.hypot((a.meanL - b.meanL) * 0.5, a.meanA - b.meanA, a.meanB - b.meanB);
}

/** One area's own value for an observation, formatted. */
export function areaValue(kind: IndicatorKind, m: RegionMeasurement, all: RegionMeasurement[]): string {
  switch (kind) {
    case "COLOUR_VARIATION":
      return `${m.colourSpread.toFixed(1)} ΔE`;
    case "REDNESS_LIKE":
      return `${m.rednessSpread.toFixed(1)} a*`;
    case "SPOT_LIKE_CONTRAST":
      return `${(m.spotFraction * 100).toFixed(1)}%`;
    case "SHINE":
      return `${(m.shineFraction * 100).toFixed(1)}%`;
    case "TEXTURE":
      return `${m.texture.toFixed(1)} L*`;
    case "AREA_DIFFERENCE": {
      const mean = (k: "meanL" | "meanA" | "meanB") => all.reduce((s, x) => s + x[k], 0) / all.length;
      return `${areaDistance(m, { meanL: mean("meanL"), meanA: mean("meanA"), meanB: mean("meanB") }).toFixed(1)} ΔE`;
    }
  }
}
