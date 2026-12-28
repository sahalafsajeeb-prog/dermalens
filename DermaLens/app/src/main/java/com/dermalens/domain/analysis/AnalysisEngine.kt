package com.dermalens.domain.analysis

import com.dermalens.domain.models.AnalysisStage
import com.dermalens.domain.models.Band
import com.dermalens.domain.models.Indicator
import com.dermalens.domain.models.IndicatorKind
import com.dermalens.domain.models.QualityIssue
import com.dermalens.domain.quality.FaceGate
import com.dermalens.domain.quality.QualityGate
import com.dermalens.domain.quality.QualityReport
import java.util.Locale
import kotlin.math.abs
import kotlin.math.max

const val ALGORITHM_VERSION = "img-rules-0.1"
const val ALGORITHM_LABEL = "Experimental image-processing rules · no ML skin model"

data class AnalysisResult(
    val faceBox: Box,
    val measured: List<RegionMeasurement>,
    val excluded: List<RegionMeasurement>,
    val indicators: List<Indicator>,
    val limitations: List<String>,
    val quality: QualityReport,
    val algorithmVersion: String = ALGORITHM_VERSION,
)

sealed interface AnalysisOutcome {
    data class Rejected(val issues: List<QualityIssue>) : AnalysisOutcome
    data class Completed(val result: AnalysisResult) : AnalysisOutcome
}

/**
 * Pure analysis core: face gate → quality gate → region planning → measurement → summary.
 * [checkpoint] lets the caller cancel between steps; [onStage] reports real progress.
 */
class AnalysisEngine {

    fun run(
        image: PixelImage,
        faces: List<DetectedFace>,
        onStage: (AnalysisStage) -> Unit = {},
        checkpoint: () -> Unit = {},
    ): AnalysisOutcome {
        val faceIssues = FaceGate.evaluate(faces, image.width, image.height)
        if (faceIssues.isNotEmpty()) return AnalysisOutcome.Rejected(faceIssues)
        val face = faces.single()

        onStage(AnalysisStage.CHECKING_QUALITY)
        val quality = QualityGate.evaluate(image, face.box)
        if (quality.issues.isNotEmpty()) return AnalysisOutcome.Rejected(quality.issues)
        checkpoint()

        onStage(AnalysisStage.MEASURING)
        val regions = RegionPlanner.plan(face, image.width, image.height)
        if (regions.isEmpty()) return AnalysisOutcome.Rejected(listOf(QualityIssue.LANDMARKS_UNAVAILABLE))
        val measurements = regions.map { region ->
            checkpoint()
            FeatureExtractor.measure(image, region)
        }

        onStage(AnalysisStage.SUMMARISING)
        return AnalysisOutcome.Completed(Summariser.summarise(face.box, quality, measurements))
    }
}

object Summariser {

    val BASE_LIMITATIONS = listOf(
        "These are experimental image-processing measurements with uncalibrated thresholds. They are not a skin assessment or a diagnosis.",
        "Results describe this photo only. Lighting, camera processing, make-up, distance and angle all change them.",
        "DermaLens does not identify skin conditions and does not work out skin type from photos.",
        "Taking another photo in different conditions can give a different result.",
    )

    fun summarise(faceBox: Box, quality: QualityReport, measurements: List<RegionMeasurement>): AnalysisResult {
        val limitations = BASE_LIMITATIONS.toMutableList()
        val medianL = FeatureExtractor.median(measurements.map { it.meanL })
        val (valid, excluded) = measurements.partition {
            abs(it.meanL - medianL) <= FeatureThresholds.REGION_L_DEVIATION
        }
        if (excluded.isNotEmpty()) {
            limitations += "Not measured: " + excluded.joinToString { it.region.label.lowercase(Locale.ROOT) } +
                ". Its brightness was very different from the other areas (possibly hair, shadow or glare)."
        }

        if (valid.size < 2) {
            val reason = "Not enough clear skin area was visible to measure reliably."
            return AnalysisResult(
                faceBox, valid, excluded,
                IndicatorKind.entries.map { Indicator.Unavailable(it, reason) },
                limitations, quality,
            )
        }

        val colour = FeatureExtractor.median(valid.map { it.colourSpread })
        val spots = FeatureExtractor.median(valid.map { it.spotFraction })
        val indicators = mutableListOf<Indicator>()

        indicators += Indicator.Available(
            IndicatorKind.COLOUR_VARIATION,
            band(colour, FeatureThresholds.COLOUR_SOME, FeatureThresholds.COLOUR_MORE),
            colour,
            String.format(Locale.ROOT, "%.1f ΔE", colour),
            when (band(colour, FeatureThresholds.COLOUR_SOME, FeatureThresholds.COLOUR_MORE)) {
                Band.LESS -> "Colour looks fairly even across the measured areas of this photo."
                Band.SOME -> "Some visible colour variation was measured across the measured areas of this photo."
                Band.MORE -> "More noticeable colour variation was measured across the measured areas of this photo."
            },
        )

        indicators += rednessIndicator(valid, limitations)

        val spotBand = band(spots, FeatureThresholds.SPOT_SOME, FeatureThresholds.SPOT_MORE)
        indicators += Indicator.Available(
            IndicatorKind.SPOT_LIKE_CONTRAST,
            spotBand,
            spots,
            String.format(Locale.ROOT, "%.1f%% of measured pixels", spots * 100),
            when (spotBand) {
                Band.LESS -> "Few small darker spots of contrast were measured in this photo."
                Band.SOME -> "Some small spot-like areas of contrast were measured in this photo."
                Band.MORE -> "Spot-like contrast appears more often in the measured areas of this photo."
            },
        )

        return AnalysisResult(faceBox, valid, excluded, indicators, limitations, quality)
    }

    private fun rednessIndicator(valid: List<RegionMeasurement>, limitations: MutableList<String>): Indicator {
        val kind = IndicatorKind.REDNESS_LIKE
        val faceL = valid.map { it.meanL }.average()
        if (faceL < FeatureThresholds.REDNESS_MIN_L || faceL > FeatureThresholds.REDNESS_MAX_L) {
            limitations += "Redness-leaning differences were not reported: this simple colour measure is unreliable at this brightness."
            return Indicator.Unavailable(kind, "Not reliable at this photo's brightness level.")
        }
        val cheeks = valid.filter { it.region.id.startsWith("cheek") }
        if (cheeks.size < 2) {
            return Indicator.Unavailable(kind, "Both cheeks need to be measured to check consistency.")
        }
        val r1 = cheeks[0].rednessSpread
        val r2 = cheeks[1].rednessSpread
        if (abs(r1 - r2) > max(2.0, 0.6 * max(r1, r2))) {
            limitations += "Redness-leaning differences were not reported: the two cheeks disagreed, which usually points to uneven or coloured light."
            return Indicator.Unavailable(kind, "The two cheeks gave inconsistent readings, likely due to lighting.")
        }
        val value = FeatureExtractor.median(valid.map { it.rednessSpread })
        val b = band(value, FeatureThresholds.REDNESS_SOME, FeatureThresholds.REDNESS_MORE)
        return Indicator.Available(
            kind, b, value,
            String.format(Locale.ROOT, "%.1f a*", value),
            when (b) {
                Band.LESS -> "Little redness-leaning colour difference was measured in this photo."
                Band.SOME -> "Some redness-leaning colour difference was measured in this photo."
                Band.MORE -> "More redness-leaning colour difference was measured in this photo."
            } + " Light colour and camera white balance strongly affect this.",
        )
    }

    private fun band(value: Double, some: Double, more: Double): Band = when {
        value < some -> Band.LESS
        value < more -> Band.SOME
        else -> Band.MORE
    }

    /** Text lines stored in history (no image data). */
    fun summaryLines(result: AnalysisResult): List<String> = result.indicators.map { indicator ->
        when (indicator) {
            is Indicator.Available -> "${indicator.kind.title}: ${indicator.band.label} (${indicator.formattedValue})"
            is Indicator.Unavailable -> "${indicator.kind.title}: not reported (${indicator.reason})"
        }
    }
}
