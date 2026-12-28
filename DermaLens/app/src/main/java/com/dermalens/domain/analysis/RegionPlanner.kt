package com.dermalens.domain.analysis

import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min

/**
 * Places three small rectangular sample areas (forehead, two cheeks) from eye, cheek and mouth
 * landmarks, keeping clear of eyes, nose, lips and the hairline as far as landmarks allow.
 * This is an approximation, not skin segmentation.
 */
object RegionPlanner {
    private const val MIN_REGION_PX = 12

    fun plan(face: DetectedFace, imageWidth: Int, imageHeight: Int): List<SkinRegion> {
        val a = face.landmarks[Landmark.LEFT_EYE] ?: return emptyList()
        val b = face.landmarks[Landmark.RIGHT_EYE] ?: return emptyList()
        // Order by position in the photo, not anatomical side.
        val (eyeL, eyeR) = if (a.x <= b.x) a to b else b to a
        val d = hypot(eyeR.x - eyeL.x, eyeR.y - eyeL.y)
        if (d < 12f) return emptyList()

        val bounds = face.box.clampTo(imageWidth, imageHeight)
        val midX = (eyeL.x + eyeR.x) / 2f
        val midY = (eyeL.y + eyeR.y) / 2f
        val regions = mutableListOf<SkinRegion>()

        // Forehead: above the eyebrows, below the hairline estimate (top of the face box).
        val foreheadTop = max(midY - 1.05f * d, bounds.top + 0.04f * bounds.height)
        val foreheadBottom = midY - 0.55f * d
        if (foreheadBottom - foreheadTop >= 0.15f * d) {
            regions += SkinRegion(
                "forehead", "Forehead",
                Box.of(midX - 0.5f * d, foreheadTop, midX + 0.5f * d, foreheadBottom).intersect(bounds),
            )
        }

        // Cheeks: below the lower eyelid, above the mouth corners.
        val mouthTop = listOfNotNull(
            face.landmarks[Landmark.MOUTH_LEFT]?.y,
            face.landmarks[Landmark.MOUTH_RIGHT]?.y,
        ).minOrNull()
        val cheekLandmarks = listOfNotNull(face.landmarks[Landmark.LEFT_CHEEK], face.landmarks[Landmark.RIGHT_CHEEK])

        val sides = listOf(
            Triple(eyeL, "cheek_photo_left", "Cheek, left of photo"),
            Triple(eyeR, "cheek_photo_right", "Cheek, right of photo"),
        )
        for ((eye, id, label) in sides) {
            val landmark = cheekLandmarks
                .minByOrNull { abs(it.x - eye.x) }
                ?.takeIf { abs(it.x - eye.x) < 0.5f * d }
            val cx = landmark?.x ?: eye.x
            val cy = landmark?.y ?: (eye.y + 0.75f * d)
            val half = 0.22f * d
            val top = max(cy - half, eye.y + 0.35f * d)
            var bottom = cy + half
            if (mouthTop != null) bottom = min(bottom, mouthTop - 0.05f * d)
            regions += SkinRegion(id, label, Box.of(cx - half, top, cx + half, bottom).intersect(bounds))
        }

        return regions.filter { it.box.width >= MIN_REGION_PX && it.box.height >= MIN_REGION_PX }
    }
}
