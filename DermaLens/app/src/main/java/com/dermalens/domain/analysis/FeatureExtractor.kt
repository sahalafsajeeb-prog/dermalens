package com.dermalens.domain.analysis

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sqrt

data class RegionMeasurement(
    val region: SkinRegion,
    val meanL: Double,
    val meanA: Double,
    val meanB: Double,
    /** P90 of patch ΔE from the region mean (lightness half-weighted to reduce shading effects). */
    val colourSpread: Double,
    /** P90 of patch a* rise above the region mean. */
    val rednessSpread: Double,
    /** Fraction of pixels darker than their local surroundings by more than SPOT_DEPTH L*. */
    val spotFraction: Double,
)

/** Experimental, uncalibrated bands. See docs/ALGORITHM.md. */
object FeatureThresholds {
    const val COLOUR_SOME = 4.0
    const val COLOUR_MORE = 8.0
    const val REDNESS_SOME = 3.0
    const val REDNESS_MORE = 6.0
    const val SPOT_SOME = 0.015
    const val SPOT_MORE = 0.04
    const val SPOT_DEPTH = 5.0

    /** Regions whose brightness differs this much (L*) from the median are excluded. */
    const val REGION_L_DEVIATION = 18.0

    /** Redness-like values are only reported inside this face brightness range (L*). */
    const val REDNESS_MIN_L = 40.0
    const val REDNESS_MAX_L = 85.0
}

object FeatureExtractor {

    fun measure(image: PixelImage, region: SkinRegion): RegionMeasurement {
        val box = region.box
        val w = box.width
        val h = box.height
        val n = w * h
        val l = DoubleArray(n)
        val a = DoubleArray(n)
        val bb = DoubleArray(n)
        val lab = DoubleArray(3)
        for (y in 0 until h) {
            for (x in 0 until w) {
                ColorMath.toLab(image.pixel(box.left + x, box.top + y), lab)
                val i = y * w + x
                l[i] = lab[0]; a[i] = lab[1]; bb[i] = lab[2]
            }
        }
        val meanL = l.average()
        val meanA = a.average()
        val meanB = bb.average()

        // Patch statistics: averaging small blocks suppresses sensor noise and pore texture.
        val block = max(2, min(w, h) / 10)
        val deltas = ArrayList<Double>()
        val redRises = ArrayList<Double>()
        var by = 0
        while (by + block <= h) {
            var bx = 0
            while (bx + block <= w) {
                var sl = 0.0; var sa = 0.0; var sb = 0.0
                for (y in by until by + block) for (x in bx until bx + block) {
                    val i = y * w + x
                    sl += l[i]; sa += a[i]; sb += bb[i]
                }
                val cnt = (block * block).toDouble()
                val dl = (sl / cnt - meanL) * 0.5
                val da = sa / cnt - meanA
                val db = sb / cnt - meanB
                deltas += sqrt(dl * dl + da * da + db * db)
                redRises += max(0.0, da)
                bx += block
            }
            by += block
        }

        // Spot-like contrast: lightly smoothed L* compared to a wider local mean.
        val smooth = boxBlur(l, w, h, 1)
        val local = boxBlur(smooth, w, h, max(3, min(w, h) / 8))
        var spots = 0
        for (i in 0 until n) if (smooth[i] - local[i] < -FeatureThresholds.SPOT_DEPTH) spots++

        return RegionMeasurement(
            region = region,
            meanL = meanL,
            meanA = meanA,
            meanB = meanB,
            colourSpread = percentile(deltas, 0.9),
            rednessSpread = percentile(redRises, 0.9),
            spotFraction = spots.toDouble() / n,
        )
    }

    /** Mean filter with clamped edges, via an integral image. */
    fun boxBlur(src: DoubleArray, w: Int, h: Int, radius: Int): DoubleArray {
        val stride = w + 1
        val integral = DoubleArray(stride * (h + 1))
        for (y in 0 until h) {
            var row = 0.0
            for (x in 0 until w) {
                row += src[y * w + x]
                integral[(y + 1) * stride + (x + 1)] = integral[y * stride + (x + 1)] + row
            }
        }
        val out = DoubleArray(w * h)
        for (y in 0 until h) {
            val y0 = max(0, y - radius)
            val y1 = min(h, y + radius + 1)
            for (x in 0 until w) {
                val x0 = max(0, x - radius)
                val x1 = min(w, x + radius + 1)
                val sum = integral[y1 * stride + x1] - integral[y0 * stride + x1] -
                    integral[y1 * stride + x0] + integral[y0 * stride + x0]
                out[y * w + x] = sum / ((y1 - y0) * (x1 - x0))
            }
        }
        return out
    }

    fun percentile(values: List<Double>, p: Double): Double {
        if (values.isEmpty()) return 0.0
        val sorted = values.sorted()
        return sorted[((sorted.size - 1) * p).roundToInt()]
    }

    fun median(values: List<Double>): Double = percentile(values, 0.5)
}
