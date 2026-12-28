package com.dermalens.camera

import android.graphics.Bitmap
import com.dermalens.domain.analysis.Box
import com.dermalens.domain.analysis.DetectedFace
import com.dermalens.domain.analysis.FaceLocator
import com.dermalens.domain.analysis.FacePoint
import com.dermalens.domain.analysis.Landmark
import com.google.android.gms.tasks.Task
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.face.FaceLandmark
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException

/**
 * Bundled ML Kit face detection (model ships inside the APK, runs offline).
 * Used only for face location and landmarks: it is not a skin classifier and no face
 * embedding or identity is computed.
 */
class MlKitFaceLocator : FaceLocator {

    private val options = FaceDetectorOptions.Builder()
        .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_ACCURATE)
        .setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_ALL)
        .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_NONE)
        // Contours are off on purpose: with contours on, ML Kit reports only one face,
        // which would defeat the multiple-face check.
        .setContourMode(FaceDetectorOptions.CONTOUR_MODE_NONE)
        .setMinFaceSize(0.1f)
        .build()

    override suspend fun locate(bitmap: Bitmap): List<DetectedFace> {
        val detector = FaceDetection.getClient(options)
        try {
            val faces = detector.process(InputImage.fromBitmap(bitmap, 0)).await()
            return faces.map { face ->
                val r = face.boundingBox
                DetectedFace(
                    box = Box(r.left, r.top, r.right, r.bottom),
                    landmarks = LANDMARKS.mapNotNull { (mlKitType, ours) ->
                        face.getLandmark(mlKitType)?.position?.let { ours to FacePoint(it.x, it.y) }
                    }.toMap(),
                    headEulerY = face.headEulerAngleY,
                    headEulerZ = face.headEulerAngleZ,
                )
            }
        } finally {
            detector.close()
        }
    }

    private companion object {
        val LANDMARKS = listOf(
            FaceLandmark.LEFT_EYE to Landmark.LEFT_EYE,
            FaceLandmark.RIGHT_EYE to Landmark.RIGHT_EYE,
            FaceLandmark.NOSE_BASE to Landmark.NOSE_BASE,
            FaceLandmark.MOUTH_LEFT to Landmark.MOUTH_LEFT,
            FaceLandmark.MOUTH_RIGHT to Landmark.MOUTH_RIGHT,
            FaceLandmark.MOUTH_BOTTOM to Landmark.MOUTH_BOTTOM,
            FaceLandmark.LEFT_CHEEK to Landmark.LEFT_CHEEK,
            FaceLandmark.RIGHT_CHEEK to Landmark.RIGHT_CHEEK,
        )
    }
}

private suspend fun <T> Task<T>.await(): T = suspendCancellableCoroutine { cont ->
    addOnSuccessListener { cont.resume(it) }
    addOnFailureListener { cont.resumeWithException(it) }
    addOnCanceledListener { cont.cancel() }
}
