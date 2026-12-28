package com.dermalens.domain.recommendations

import com.dermalens.domain.models.GeneratedRoutine
import com.dermalens.domain.models.ProductCategory
import com.dermalens.domain.models.RoutineLength
import com.dermalens.domain.models.RoutineStep
import com.dermalens.domain.models.Sensitivity
import com.dermalens.domain.models.SkinType
import com.dermalens.domain.models.StepRole
import com.dermalens.domain.models.Tags
import com.dermalens.domain.models.UserPreferences

/**
 * Explicit, documented rules driven by self-reported preferences only.
 * The photo analysis never feeds into this (SRS §03: no inferred skin type).
 */
class RoutineEngine {

    fun generate(
        prefs: UserPreferences,
        catalogue: List<ProductCategory>,
        basedOnSavedAnswers: Boolean = true,
    ): GeneratedRoutine {
        val allowed = catalogue.filter { isCompatible(it, prefs) }
        fun pick(role: StepRole): ProductCategory? =
            allowed.filter { it.role == role }
                .sortedWith(compareByDescending<ProductCategory> { score(it, prefs) }.thenBy { it.isSample }.thenBy { it.id })
                .firstOrNull()

        fun step(role: StepRole, reason: String): RoutineStep {
            val category = pick(role)
            return RoutineStep(
                number = 0,
                role = role,
                title = role.genericTitle,
                category = category,
                reason = reason,
                ingredientIds = category?.ingredientIds.orEmpty(),
            )
        }

        val standard = prefs.routineLength == RoutineLength.STANDARD
        val morning = buildList {
            add(step(StepRole.CLEANSER, cleanserReason(prefs, morning = true)))
            if (standard) add(step(StepRole.HYDRATING_SERUM, HYDRATING_REASON))
            add(step(StepRole.MOISTURISER, moisturiserReason(prefs)))
            add(step(StepRole.SUNSCREEN, SUNSCREEN_REASON))
        }
        val evening = buildList {
            add(step(StepRole.CLEANSER, cleanserReason(prefs, morning = false)))
            if (standard && prefs.sensitivity != Sensitivity.VERY) {
                val treatment = step(StepRole.TREATMENT_SERUM, TREATMENT_REASON)
                if (treatment.category != null) add(treatment)
            }
            add(step(StepRole.MOISTURISER, moisturiserReason(prefs)))
        }

        return GeneratedRoutine(
            morning = morning.numbered(),
            evening = evening.numbered(),
            cautions = cautions(prefs),
            ruleVersion = RULE_VERSION,
            basedOnSavedAnswers = basedOnSavedAnswers,
        )
    }

    /** Hard exclusions: a category with a conflicting tag is never recommended (TC-06). */
    fun isCompatible(category: ProductCategory, prefs: UserPreferences): Boolean {
        if (prefs.avoidsFragrance && Tags.CONTAINS_FRAGRANCE in category.preferenceTags) return false
        if (prefs.sensitivity == Sensitivity.VERY && Tags.ACTIVE in category.preferenceTags) return false
        return true
    }

    private fun score(category: ProductCategory, prefs: UserPreferences): Int {
        var s = 0
        val skinTag = Tags.forSkinType(prefs.skinType)
        if (skinTag != null && skinTag in category.preferenceTags) s += 3
        if (Tags.forBudget(prefs.budget) in category.preferenceTags) s += 1
        if (prefs.avoidsFragrance && Tags.FRAGRANCE_FREE in category.preferenceTags) s += 2
        if (prefs.sensitivity != Sensitivity.NOT_SENSITIVE && Tags.SENSITIVE_FRIENDLY in category.preferenceTags) s += 2
        if (prefs.skinType == SkinType.NOT_SURE && Tags.SENSITIVE_FRIENDLY in category.preferenceTags) s += 1
        return s
    }

    private fun List<RoutineStep>.numbered() = mapIndexed { i, step -> step.copy(number = i + 1) }

    private fun cleanserReason(prefs: UserPreferences, morning: Boolean): String {
        val base = when (prefs.skinType) {
            SkinType.OILY -> "A gentle gel or foaming cleanser lifts excess oil without stripping the skin."
            SkinType.DRY -> "A cream or lotion cleanser cleans without leaving skin feeling tight."
            SkinType.COMBINATION -> "A gentle, low-foam cleanser suits areas that feel oily and areas that feel dry."
            SkinType.NORMAL -> "A gentle cleanser keeps the routine simple and comfortable."
            SkinType.NOT_SURE -> "A mild, fragrance-free cleanser is a broadly suitable starting point."
        }
        val timing = if (morning) {
            " In the morning a quick, gentle cleanse (or a rinse with water) is enough."
        } else {
            " In the evening it removes sunscreen, make-up and the day's build-up."
        }
        return base + timing
    }

    private fun moisturiserReason(prefs: UserPreferences): String = when (prefs.skinType) {
        SkinType.OILY -> "A lightweight gel or lotion adds moisture without feeling heavy."
        SkinType.DRY -> "A richer cream helps reduce the tight, dry feeling and supports the skin barrier."
        SkinType.COMBINATION -> "A light lotion works across both oilier and drier areas."
        SkinType.NORMAL, SkinType.NOT_SURE -> "A simple moisturiser helps keep skin comfortable and supports its barrier."
    }

    private fun cautions(prefs: UserPreferences): List<String> = buildList {
        add("Patch test each new product: apply a small amount to the inner arm or behind the ear for a few days before using it on your face.")
        add("Introduce one new product at a time and wait a week or two before adding another, so you can tell what suits you.")
        add("Stop using a product that stings, burns or causes a rash.")
        if (prefs.avoidsFragrance) {
            add("You asked for fragrance-free options, so categories that typically contain fragrance are left out. Check labels for \"parfum\" or \"fragrance\".")
        }
        if (prefs.sensitivity == Sensitivity.VERY) {
            add("Because your skin often reacts, optional active serums are left out of this routine.")
        }
        if (prefs.skinType == SkinType.NOT_SURE) {
            add("Your skin type is \"Not sure\", so the routine uses gentle, broadly suitable categories.")
        }
        add(CLINICIAN_NOTE)
    }

    companion object {
        const val RULE_VERSION = "rules-1.0"

        const val CLINICIAN_NOTE =
            "See a doctor, pharmacist or dermatologist for any skin concern that is persistent, changing, painful, bleeding or worrying. DermaLens cannot assess it."

        private const val HYDRATING_REASON =
            "A light, fragrance-free hydrating serum (for example with glycerin or hyaluronic acid) adds water-binding ingredients under your moisturiser."

        private const val TREATMENT_REASON =
            "Optional. Niacinamide is a commonly tolerated ingredient used for a more even-looking tone. Introduce it on its own and skip it if it stings."

        private const val SUNSCREEN_REASON =
            "Daily broad-spectrum SPF 30 or higher helps protect skin from UV exposure. Apply it generously as the last morning step and reapply when you're outdoors."
    }
}
