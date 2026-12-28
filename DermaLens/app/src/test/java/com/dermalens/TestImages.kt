package com.dermalens

import com.dermalens.domain.analysis.Box
import com.dermalens.domain.analysis.ColorMath
import com.dermalens.domain.analysis.DetectedFace
import com.dermalens.domain.analysis.FacePoint
import com.dermalens.domain.analysis.Landmark
import com.dermalens.domain.analysis.PixelImage
import kotlin.random.Random

/** Synthetic images for deterministic JVM tests. */
object TestImages {
    fun uniform(w: Int, h: Int, r: Int, g: Int, b: Int) =
        PixelImage(w, h, IntArray(w * h) { ColorMath.rgb(r, g, b) })

    /** Skin-like colour with fine random texture, so sharpness checks pass. */
    fun textured(w: Int, h: Int, r: Int = 200, g: Int = 160, b: Int = 140, amplitude: Int = 25, seed: Int = 7): PixelImage {
        val rnd = Random(seed)
        return PixelImage(w, h, IntArray(w * h) {
            val n = rnd.nextInt(-amplitude, amplitude + 1)
            ColorMath.rgb(r + n, g + n, b + n)
        })
    }

    /** Smooth horizontal gradient: no edges at all, i.e. "blurry". */
    fun smoothGradient(w: Int, h: Int): PixelImage = PixelImage(w, h, IntArray(w * h) { i ->
        val x = i % w
        val v = 110 + (x * 40 / w)
        ColorMath.rgb(v, v, v)
    })

    fun halfLit(w: Int, h: Int, left: Int, right: Int, seed: Int = 3): PixelImage {
        val rnd = Random(seed)
        return PixelImage(w, h, IntArray(w * h) { i ->
            val base = if (i % w < w / 2) left else right
            val v = base + rnd.nextInt(-20, 21)
            ColorMath.rgb(v, v, v)
        })
    }

    /** A plausible frontal face in a 400x400 frame. */
    fun face(
        box: Box = Box(100, 100, 300, 300),
        yaw: Float = 0f,
        roll: Float = 0f,
        withEyes: Boolean = true,
    ): DetectedFace = DetectedFace(
        box = box,
        landmarks = if (withEyes) mapOf(
            Landmark.LEFT_EYE to FacePoint(box.left + box.width * 0.3f, box.top + box.height * 0.35f),
            Landmark.RIGHT_EYE to FacePoint(box.left + box.width * 0.7f, box.top + box.height * 0.35f),
        ) else emptyMap(),
        headEulerY = yaw,
        headEulerZ = roll,
    )
}
