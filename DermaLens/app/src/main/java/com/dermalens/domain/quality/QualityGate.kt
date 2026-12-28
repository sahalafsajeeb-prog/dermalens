package com.dermalens.domain.quality

import com.dermalens.domain.analysis.Box
import com.dermalens.domain.analysis.ColorMath
import com.dermalens.domain.analysis.DetectedFace
import com.dermalens.domain.analysis.Landmark
import com.dermalens.domain.analysis.PixelImage
import com.dermalens.domain.models.QualityIssue
import kotlin.math.abs
import kotlin.math.max

/**
 * Experimental thresholds. They are starting points chosen for a prototype and must be
 * calibrated on the target phone (TC-02 / TC-03). They are not validated.
 */
object QualityThresholds {
    const val MIN_IMAGE_SIDE = 240
    const val MIN_FACE_WIDTH_FRACTION = 0.22f
    const val MIN_FACE_WIDTH_PX = 160
    const val MAX_OUTSIDE_FRACTION = 0.08
    const val MAX_YAW_DEGREES = 18f
    const val MAX_ROLL_DEGREES = 15f

    const val MIN_MEAN_LUMA = 70.0
    const val MAX_MEAN_LUMA = 205.0
    const val CLIP_LEVEL = 250.0
    const val MAX_CLIPPED_FRACTION = 0.12
    const val MAX_SIDE_IMBALANCE = 0.30

    /** Variance of the Laplacian on a face crop resampled to about 256 px wide. */
    const val MIN_SHARPNESS = 30.0
    const val SHARPNESS_SAMPLE_WIDTH = 256
}

data class QualityReport(
    val issues: List<QualityIssue>,
    val meanLuma: Double,
    val clippedFraction: Double,
    val sideImbalance: Double,
    val sharpness: Double,
)

/** Single-face, size, framing and pose checks on detector output. */
object FaceGate {
    fun evaluate(faces: List<DetectedFace>, imageWidth: Int, imageHeight: Int): List<QualityIssue> {
        if (faces.isEmpty()) return listOf(QualityIssue.NO_FACE)
        if (faces.size > 1) return listOf(QualityIssue.MULTIPLE_FACES)
        val face = faces.single()
        val issues = mutableListOf<QualityIssue>()

        val visible = face.box.clampTo(imageWidth, imageHeight)
        val outside = if (face.box.area == 0L) 1.0 else 1.0 - visible.area.toDouble() / face.box.area
        if (outside > QualityThresholds.MAX_OUTSIDE_FRACTION) issues += QualityIssue.FACE_CUT_OFF

        if (face.box.width < imageWidth * QualityThresholds.MIN_FACE_WIDTH_FRACTION ||
            face.box.width < QualityThresholds.MIN_FACE_WIDTH_PX
        ) issues += QualityIssue.FACE_TOO_SMALL

        if (abs(face.headEulerY) > QualityThresholds.MAX_YAW_DEGREES ||
            abs(face.headEulerZ) > QualityThresholds.MAX_ROLL_DEGREES
        ) issues += QualityIssue.NOT_FACING_CAMERA

        if (Landmark.LEFT_EYE !in face.landmarks || Landmark.RIGHT_EYE !in face.landmarks) {
            issues += QualityIssue.LANDMARKS_UNAVAILABLE
        }
        return issues
    }
}

/** Exposure, shadow and blur checks inside the face box. */
object QualityGate {
    fun evaluate(image: PixelImage, faceBox: Box): QualityReport {
        val box = faceBox.clampTo(image.width, image.height)
        if (box.width < 8 || box.height < 8) {
            return QualityReport(listOf(QualityIssue.FACE_CUT_OFF), 0.0, 0.0, 0.0, 0.0)
        }

        // Exposure on full-resolution pixels (stride 2 for speed).
        var sum = 0.0
        var clipped = 0
        var count = 0
        for (y in box.top until box.bottom step 2) {
            for (x in box.left until box.right step 2) {
                val l = ColorMath.luma(image.pixel(x, y))
                sum += l
                if (l >= QualityThresholds.CLIP_LEVEL) clipped++
                count++
            }
        }
        val mean = sum / count
        val clippedFraction = clipped.toDouble() / count

        val gray = GrayImage.fromRegion(image, box, QualityThresholds.SHARPNESS_SAMPLE_WIDTH)
        val imbalance = gray.sideImbalance()
        val sharpness = gray.laplacianVariance()

        val issues = mutableListOf<QualityIssue>()
        val tooDark = mean < QualityThresholds.MIN_MEAN_LUMA
        val tooBright = mean > QualityThresholds.MAX_MEAN_LUMA ||
            clippedFraction > QualityThresholds.MAX_CLIPPED_FRACTION
        if (tooDark) issues += QualityIssue.TOO_DARK
        if (tooBright) issues += QualityIssue.OVEREXPOSED
        if (imbalance > QualityThresholds.MAX_SIDE_IMBALANCE) issues += QualityIssue.UNEVEN_LIGHTING
        // Blur is only judged when exposure is usable; dark frames look soft anyway.
        if (!tooDark && !tooBright && sharpness < QualityThresholds.MIN_SHARPNESS) issues += QualityIssue.BLURRY

        return QualityReport(issues, mean, clippedFraction, imbalance, sharpness)
    }
}

/** Grayscale (luma) crop, box-averaged down to roughly [targetWidth] to normalise scale. */
class GrayImage(val width: Int, val height: Int, val data: DoubleArray) {

    operator fun get(x: Int, y: Int): Double = data[y * width + x]

    fun mean(fromX: Int = 0, toX: Int = width, fromY: Int = 0, toY: Int = height): Double {
        var s = 0.0
        var n = 0
        for (y in fromY until toY) for (x in fromX until toX) { s += this[x, y]; n++ }
        return if (n == 0) 0.0 else s / n
    }

    /** Relative brightness difference between the outer thirds, middle half of the height. */
    fun sideImbalance(): Double {
        val y0 = height / 4
        val y1 = height * 3 / 4
        val left = mean(0, width / 3, y0, y1)
        val right = mean(width * 2 / 3, width, y0, y1)
        val brighter = max(left, right)
        return if (brighter <= 0.0) 0.0 else abs(left - right) / brighter
    }

    fun laplacianVariance(): Double {
        if (width < 3 || height < 3) return 0.0
        var s = 0.0
        var s2 = 0.0
        var n = 0
        for (y in 1 until height - 1) {
            for (x in 1 until width - 1) {
                val lap = 4 * this[x, y] - this[x - 1, y] - this[x + 1, y] - this[x, y - 1] - this[x, y + 1]
                s += lap
                s2 += lap * lap
                n++
            }
        }
        val m = s / n
        return s2 / n - m * m
    }

    companion object {
        fun fromRegion(image: PixelImage, box: Box, targetWidth: Int): GrayImage {
            val factor = max(1, box.width / targetWidth)
            val w = max(1, box.width / factor)
            val h = max(1, box.height / factor)
            val out = DoubleArray(w * h)
            for (ty in 0 until h) {
                for (tx in 0 until w) {
                    var s = 0.0
                    for (dy in 0 until factor) for (dx in 0 until factor) {
                        s += ColorMath.luma(image.pixel(box.left + tx * factor + dx, box.top + ty * factor + dy))
                    }
                    out[ty * w + tx] = s / (factor * factor)
                }
            }
            return GrayImage(w, h, out)
        }
    }
}
