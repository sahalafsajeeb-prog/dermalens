package com.dermalens.domain.analysis

import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Platform-independent ARGB image so the analysis can be unit-tested on the JVM. */
class PixelImage(val width: Int, val height: Int, val pixels: IntArray) {
    init {
        require(width > 0 && height > 0) { "Empty image" }
        require(pixels.size == width * height) { "Pixel buffer does not match dimensions" }
    }

    fun pixel(x: Int, y: Int): Int = pixels[y * width + x]
}

data class Box(val left: Int, val top: Int, val right: Int, val bottom: Int) {
    val width: Int get() = right - left
    val height: Int get() = bottom - top
    val isEmpty: Boolean get() = width <= 0 || height <= 0
    val area: Long get() = if (isEmpty) 0 else width.toLong() * height

    fun intersect(other: Box) = Box(
        max(left, other.left), max(top, other.top),
        min(right, other.right), min(bottom, other.bottom),
    )

    fun clampTo(imageWidth: Int, imageHeight: Int) = intersect(Box(0, 0, imageWidth, imageHeight))

    companion object {
        fun of(left: Float, top: Float, right: Float, bottom: Float) =
            Box(left.roundToInt(), top.roundToInt(), right.roundToInt(), bottom.roundToInt())
    }
}

data class FacePoint(val x: Float, val y: Float)

enum class Landmark {
    LEFT_EYE, RIGHT_EYE, NOSE_BASE, MOUTH_LEFT, MOUTH_RIGHT, MOUTH_BOTTOM, LEFT_CHEEK, RIGHT_CHEEK,
}

/** Face location only. Nothing here identifies a person or classifies skin. */
data class DetectedFace(
    val box: Box,
    val landmarks: Map<Landmark, FacePoint>,
    val headEulerY: Float,
    val headEulerZ: Float,
)

data class SkinRegion(val id: String, val label: String, val box: Box)
