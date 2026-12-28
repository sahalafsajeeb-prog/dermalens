package com.dermalens

import com.dermalens.domain.analysis.Box
import com.dermalens.domain.models.QualityIssue
import com.dermalens.domain.quality.FaceGate
import com.dermalens.domain.quality.QualityGate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class QualityGateTest {
    private val faceBox = Box(100, 100, 300, 300)

    @Test fun darkImageIsRejected() {
        val report = QualityGate.evaluate(TestImages.uniform(400, 400, 30, 30, 30), faceBox)
        assertTrue(QualityIssue.TOO_DARK in report.issues)
    }

    @Test fun overexposedImageIsRejected() {
        val report = QualityGate.evaluate(TestImages.uniform(400, 400, 252, 252, 252), faceBox)
        assertTrue(QualityIssue.OVEREXPOSED in report.issues)
    }

    @Test fun featurelessImageIsBlurry() {
        val report = QualityGate.evaluate(TestImages.smoothGradient(400, 400), faceBox)
        assertTrue(report.issues.toString(), QualityIssue.BLURRY in report.issues)
    }

    @Test fun strongSideShadowIsRejected() {
        val report = QualityGate.evaluate(TestImages.halfLit(400, 400, left = 200, right = 80), faceBox)
        assertTrue(QualityIssue.UNEVEN_LIGHTING in report.issues)
    }

    @Test fun wellLitTexturedImagePasses() {
        val report = QualityGate.evaluate(TestImages.textured(400, 400), faceBox)
        assertEquals(emptyList<QualityIssue>(), report.issues)
    }

    @Test fun noFaceAndMultipleFacesAreRejected() {
        assertEquals(listOf(QualityIssue.NO_FACE), FaceGate.evaluate(emptyList(), 400, 400))
        val two = listOf(TestImages.face(), TestImages.face(Box(10, 10, 120, 120)))
        assertEquals(listOf(QualityIssue.MULTIPLE_FACES), FaceGate.evaluate(two, 400, 400))
    }

    @Test fun smallTurnedOrCutOffFacesAreRejected() {
        assertTrue(QualityIssue.FACE_TOO_SMALL in FaceGate.evaluate(listOf(TestImages.face(Box(180, 180, 230, 230))), 400, 400))
        assertTrue(QualityIssue.NOT_FACING_CAMERA in FaceGate.evaluate(listOf(TestImages.face(yaw = 30f)), 400, 400))
        assertTrue(QualityIssue.FACE_CUT_OFF in FaceGate.evaluate(listOf(TestImages.face(Box(250, 100, 450, 300))), 400, 400))
        assertTrue(QualityIssue.LANDMARKS_UNAVAILABLE in FaceGate.evaluate(listOf(TestImages.face(withEyes = false)), 400, 400))
    }

    @Test fun goodFacePassesFaceGate() {
        assertEquals(emptyList<QualityIssue>(), FaceGate.evaluate(listOf(TestImages.face()), 400, 400))
    }
}
