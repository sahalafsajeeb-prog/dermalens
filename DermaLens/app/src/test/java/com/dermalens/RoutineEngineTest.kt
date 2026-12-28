package com.dermalens

import com.dermalens.domain.models.FragrancePreference
import com.dermalens.domain.models.ProductCategory
import com.dermalens.domain.models.RoutineLength
import com.dermalens.domain.models.Sensitivity
import com.dermalens.domain.models.SkinType
import com.dermalens.domain.models.StepRole
import com.dermalens.domain.models.Tags
import com.dermalens.domain.models.UserPreferences
import com.dermalens.domain.recommendations.RoutineEngine
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class RoutineEngineTest {
    private val engine = RoutineEngine()

    private fun cat(id: String, role: StepRole, vararg tags: String, sample: Boolean = false) =
        ProductCategory(id, id, role, "", listOf("glycerin"), tags.toSet(), "note", sample)

    private val catalogue = listOf(
        cat("gel_cleanser", StepRole.CLEANSER, "oily", "fragrance-free"),
        cat("scented_cleanser", StepRole.CLEANSER, "oily", "contains-fragrance", sample = true),
        cat("cream_cleanser", StepRole.CLEANSER, "dry", "fragrance-free", "sensitive-friendly"),
        cat("serum", StepRole.HYDRATING_SERUM, "fragrance-free"),
        cat("niacinamide", StepRole.TREATMENT_SERUM, "oily", "active"),
        cat("gel_moist", StepRole.MOISTURISER, "oily", "fragrance-free"),
        cat("scented_cream", StepRole.MOISTURISER, "dry", "contains-fragrance", sample = true),
        cat("rich_cream", StepRole.MOISTURISER, "dry", "fragrance-free", "sensitive-friendly"),
        cat("spf", StepRole.SUNSCREEN, "fragrance-free"),
    )

    @Test fun defaultRoutineIsCleanserMoisturiserSpfThenCleanserMoisturiser() {
        val r = engine.generate(UserPreferences(), catalogue)
        assertEquals(listOf(StepRole.CLEANSER, StepRole.MOISTURISER, StepRole.SUNSCREEN), r.morning.map { it.role })
        assertEquals(listOf(StepRole.CLEANSER, StepRole.MOISTURISER), r.evening.map { it.role })
        assertEquals(listOf(1, 2, 3), r.morning.map { it.number })
        assertTrue(r.morning.last().title.contains("SPF 30+"))
    }

    @Test fun sensitivityExcludesFragrancedCategories() {
        val prefs = UserPreferences(skinType = SkinType.DRY, sensitivity = Sensitivity.SOMEWHAT)
        val r = engine.generate(prefs, catalogue)
        val all = (r.morning + r.evening).mapNotNull { it.category }
        assertTrue(all.isNotEmpty())
        assertFalse(all.any { Tags.CONTAINS_FRAGRANCE in it.preferenceTags })
    }

    @Test fun fragranceFreePreferenceExcludesFragrance() {
        val prefs = UserPreferences(skinType = SkinType.OILY, fragrance = FragrancePreference.FRAGRANCE_FREE)
        val cleanser = engine.generate(prefs, catalogue).morning.first().category
        assertEquals("gel_cleanser", cleanser?.id)
    }

    @Test fun verySensitiveSkipsActives() {
        val prefs = UserPreferences(skinType = SkinType.OILY, sensitivity = Sensitivity.VERY, routineLength = RoutineLength.STANDARD)
        val r = engine.generate(prefs, catalogue)
        assertFalse(r.evening.any { it.role == StepRole.TREATMENT_SERUM })
    }

    @Test fun standardRoutineAddsSteps() {
        val prefs = UserPreferences(skinType = SkinType.OILY, routineLength = RoutineLength.STANDARD)
        val r = engine.generate(prefs, catalogue)
        assertTrue(r.morning.any { it.role == StepRole.HYDRATING_SERUM })
        assertTrue(r.evening.any { it.role == StepRole.TREATMENT_SERUM })
    }

    @Test fun cautionsAlwaysIncludePatchTestAndClinicianReferral() {
        val cautions = engine.generate(UserPreferences(), catalogue).cautions
        assertTrue(cautions.any { it.contains("Patch test") })
        assertTrue(cautions.any { it.contains("one new product at a time") })
        assertTrue(cautions.contains(RoutineEngine.CLINICIAN_NOTE))
    }

    @Test fun missingCategoryIsLeftEmptyNotInvented() {
        val r = engine.generate(UserPreferences(), catalogue.filter { it.role != StepRole.SUNSCREEN })
        val spf = r.morning.first { it.role == StepRole.SUNSCREEN }
        assertNull(spf.category)
        assertTrue(spf.ingredientIds.isEmpty())
    }
}
