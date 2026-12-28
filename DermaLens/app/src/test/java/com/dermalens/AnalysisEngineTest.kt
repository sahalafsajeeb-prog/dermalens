package com.dermalens

import com.dermalens.domain.analysis.AnalysisEngine
import com.dermalens.domain.analysis.AnalysisOutcome
import com.dermalens.domain.analysis.Box
import com.dermalens.domain.analysis.ColorMath
import com.dermalens.domain.analysis.FeatureExtractor
import com.dermalens.domain.analysis.PixelImage
import com.dermalens.domain.analysis.SkinRegion
import com.dermalens.domain.models.AnalysisStage
import com.dermalens.domain.models.Indicator
import com.dermalens.domain.models.IndicatorKind
import com.dermalens.domain.models.QualityIssue
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class AnalysisEngineTest {
    private val engine = AnalysisEngine()

    @Test fun noFaceAbstains() {
        val outcome = engine.run(TestImages.textured(400, 400), emptyList())
        assertEquals(AnalysisOutcome.Rejected(listOf(QualityIssue.NO_FACE)), outcome)
    }

    @Test fun multipleFacesAbstain() {
        val faces = listOf(TestImages.face(), TestImages.face(Box(0, 0, 120, 120)))
        val outcome = engine.run(TestImages.textured(400, 400), faces)
        assertEquals(AnalysisOutcome.Rejected(listOf(QualityIssue.MULTIPLE_FACES)), outcome)
    }

    @Test fun darkPhotoAbstainsBeforeMeasuring() {
        val stages = mutableListOf<AnalysisStage>()
        val outcome = engine.run(TestImages.uniform(400, 400, 25, 25, 25), listOf(TestImages.face()), onStage = { stages += it })
        assertTrue(outcome is AnalysisOutcome.Rejected)
        assertTrue(AnalysisStage.MEASURING !in stages)
    }

    @Test fun goodPhotoProducesDescriptiveIndicatorsWithLimitations() {
        val outcome = engine.run(TestImages.textured(400, 400), listOf(TestImages.face()))
        assertTrue(outcome.toString(), outcome is AnalysisOutcome.Completed)
        val result = (outcome as AnalysisOutcome.Completed).result
        assertEquals(3, result.measured.size)
        assertEquals(IndicatorKind.entries.toSet(), result.indicators.map { it.kind }.toSet())
        assertTrue(result.limitations.isNotEmpty())
        // Uniform-coloured texture: colour variation should come out low.
        val colour = result.indicators.first { it.kind == IndicatorKind.COLOUR_VARIATION }
        assertTrue(colour is Indicator.Available)
    }

    @Test fun uniformPatchHasNoVariationOrSpots() {
        val image = TestImages.uniform(100, 100, 200, 160, 140)
        val m = FeatureExtractor.measure(image, SkinRegion("t", "test", Box(0, 0, 100, 100)))
        assertEquals(0.0, m.colourSpread, 1e-6)
        assertEquals(0.0, m.spotFraction, 1e-9)
    }

    @Test fun darkDotsRaiseSpotLikeContrast() {
        val w = 120
        val h = 120
        val pixels = IntArray(w * h) { ColorMath.rgb(200, 160, 140) }
        for (cy in 10 until h step 20) for (cx in 10 until w step 20) {
            for (dy in -2..2) for (dx in -2..2) pixels[(cy + dy) * w + (cx + dx)] = ColorMath.rgb(140, 100, 85)
        }
        val m = FeatureExtractor.measure(PixelImage(w, h, pixels), SkinRegion("t", "test", Box(0, 0, w, h)))
        assertTrue("spotFraction=${m.spotFraction}", m.spotFraction > 0.015)
    }
}
