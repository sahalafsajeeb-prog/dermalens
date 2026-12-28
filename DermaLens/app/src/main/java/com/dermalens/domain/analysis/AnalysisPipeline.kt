package com.dermalens.domain.analysis

import android.graphics.Bitmap
import com.dermalens.camera.BitmapUtils
import com.dermalens.domain.models.AnalysisStage
import com.dermalens.domain.models.QualityIssue
import com.dermalens.domain.quality.QualityThresholds
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.withContext
import kotlin.math.min

/** Finds face boxes and landmarks. Implementations must run fully on the device. */
fun interface FaceLocator {
    suspend fun locate(bitmap: Bitmap): List<DetectedFace>
}

/** Android wrapper around [AnalysisEngine]: resizing, face detection and cancellation. */
class AnalysisPipeline(
    private val faceLocator: FaceLocator,
    private val engine: AnalysisEngine = AnalysisEngine(),
) {
    class Output(val outcome: AnalysisOutcome, val workingImage: Bitmap)

    suspend fun analyse(source: Bitmap, onStage: (AnalysisStage) -> Unit): Output =
        withContext(Dispatchers.Default) {
            onStage(AnalysisStage.PREPARING)
            val working = BitmapUtils.scaleToMaxSide(source, WORKING_MAX_SIDE)
            if (min(working.width, working.height) < QualityThresholds.MIN_IMAGE_SIDE) {
                return@withContext Output(AnalysisOutcome.Rejected(listOf(QualityIssue.UNSUPPORTED_IMAGE)), working)
            }
            ensureActive()

            onStage(AnalysisStage.LOCATING_FACE)
            val faces = faceLocator.locate(working)
            ensureActive()

            val pixels = IntArray(working.width * working.height)
            working.getPixels(pixels, 0, working.width, 0, 0, working.width, working.height)
            val outcome = engine.run(
                PixelImage(working.width, working.height, pixels),
                faces,
                onStage = onStage,
                checkpoint = { ensureActive() },
            )
            Output(outcome, working)
        }

    companion object {
        const val WORKING_MAX_SIDE = 1024
    }
}
