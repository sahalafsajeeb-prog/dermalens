package com.dermalens.domain.models

/** Real pipeline stages, reported as they happen (no simulated progress). */
enum class AnalysisStage(val label: String) {
    PREPARING("Preparing a private working copy"),
    LOCATING_FACE("Finding a single face"),
    CHECKING_QUALITY("Checking lighting and sharpness"),
    MEASURING("Measuring colour and contrast in skin areas"),
    SUMMARISING("Writing a plain-language summary"),
}

/** Reasons to abstain, each with an actionable retake instruction (FR-03). */
enum class QualityIssue(val title: String, val instruction: String) {
    UNSUPPORTED_IMAGE(
        "This image couldn't be used",
        "Choose a regular photo (JPEG or PNG) that is at least a few hundred pixels wide.",
    ),
    NO_FACE(
        "No face found",
        "Make sure your whole face is inside the frame, facing the camera, in even light.",
    ),
    MULTIPLE_FACES(
        "More than one face is visible",
        "Take a photo with only your face in the frame.",
    ),
    FACE_TOO_SMALL(
        "Your face is too small in the photo",
        "Move closer so your face fills most of the oval guide.",
    ),
    FACE_CUT_OFF(
        "Part of your face is outside the photo",
        "Centre your face so your forehead and chin are both visible.",
    ),
    NOT_FACING_CAMERA(
        "Your head is turned or tilted",
        "Look straight at the camera and keep your head level.",
    ),
    LANDMARKS_UNAVAILABLE(
        "Skin areas couldn't be located reliably",
        "Remove glasses or anything covering your face, pull hair back and face the camera.",
    ),
    TOO_DARK(
        "The photo is too dark",
        "Face a window or a soft light source. Avoid sitting with a light behind you.",
    ),
    OVEREXPOSED(
        "The photo is too bright or has glare",
        "Step out of direct sunlight, turn off the flash and avoid lights pointing at your face.",
    ),
    UNEVEN_LIGHTING(
        "One side of your face is in shadow",
        "Turn so the light falls evenly on both sides of your face.",
    ),
    BLURRY(
        "The photo looks blurry",
        "Hold the phone steady, tap to focus and wipe the camera lens.",
    ),
}

enum class IndicatorKind(val title: String, val measureNote: String) {
    COLOUR_VARIATION(
        "Colour variation",
        "90th-percentile colour difference between small patches and the area average (CIELAB ΔE, lightness half-weighted)",
    ),
    REDNESS_LIKE(
        "Redness-leaning difference",
        "90th-percentile rise in the CIELAB a* (red–green) value above the area average",
    ),
    SPOT_LIKE_CONTRAST(
        "Spot-like contrast",
        "Share of measured pixels noticeably darker than their immediate surroundings",
    ),
}

/** Relative, descriptive bands. Deliberately not severity grades. */
enum class Band(val label: String) { LESS("Less"), SOME("Some"), MORE("More") }

sealed interface Indicator {
    val kind: IndicatorKind

    data class Available(
        override val kind: IndicatorKind,
        val band: Band,
        val value: Double,
        val formattedValue: String,
        val description: String,
    ) : Indicator

    data class Unavailable(
        override val kind: IndicatorKind,
        val reason: String,
    ) : Indicator
}
