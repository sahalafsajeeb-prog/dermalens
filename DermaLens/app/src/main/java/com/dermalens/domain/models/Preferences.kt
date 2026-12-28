package com.dermalens.domain.models

/** Self-reported answers. These, not the photo, drive the routine (SRS §03). */
enum class SkinType(val label: String) {
    NOT_SURE("Not sure"),
    OILY("Oily"),
    DRY("Dry"),
    COMBINATION("Combination"),
    NORMAL("Balanced"),
}

enum class Sensitivity(val label: String) {
    NOT_SENSITIVE("Rarely reacts to products"),
    SOMEWHAT("Sometimes reacts"),
    VERY("Often reacts"),
}

enum class FragrancePreference(val label: String) {
    NO_PREFERENCE("No preference"),
    FRAGRANCE_FREE("Fragrance-free only"),
}

enum class BudgetBand(val label: String) {
    LOW("Budget-friendly"),
    MEDIUM("Mid-range"),
    HIGH("Flexible"),
}

enum class RoutineLength(val label: String) {
    MINIMAL("Minimal: fewest steps"),
    STANDARD("Standard: one extra step each"),
}

data class UserPreferences(
    val skinType: SkinType = SkinType.NOT_SURE,
    val sensitivity: Sensitivity = Sensitivity.NOT_SENSITIVE,
    val fragrance: FragrancePreference = FragrancePreference.NO_PREFERENCE,
    val budget: BudgetBand = BudgetBand.MEDIUM,
    val routineLength: RoutineLength = RoutineLength.MINIMAL,
) {
    /** Anyone reporting sensitivity is offered fragrance-free options only. */
    val avoidsFragrance: Boolean
        get() = fragrance == FragrancePreference.FRAGRANCE_FREE ||
            sensitivity != Sensitivity.NOT_SENSITIVE

    fun summaryLine(): String = listOf(
        skinType.label,
        sensitivity.label,
        if (avoidsFragrance) "Fragrance-free" else "Fragrance OK",
        budget.label,
    ).joinToString(" · ")
}

inline fun <reified T : Enum<T>> safeEnum(name: String?, default: T): T =
    name?.let { runCatching { enumValueOf<T>(it) }.getOrNull() } ?: default
