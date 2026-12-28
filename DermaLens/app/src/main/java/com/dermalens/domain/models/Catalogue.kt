package com.dermalens.domain.models

enum class StepRole(val genericTitle: String) {
    CLEANSER("Gentle cleanser"),
    HYDRATING_SERUM("Hydrating serum"),
    TREATMENT_SERUM("Niacinamide serum"),
    MOISTURISER("Moisturiser"),
    SUNSCREEN("Broad-spectrum sunscreen, SPF 30+"),
}

data class Ingredient(
    val id: String,
    val name: String,
    val aliases: List<String>,
    val cosmeticPurpose: String,
    val cautions: String,
    val sourceNote: String,
    val isSample: Boolean,
) {
    fun matches(query: String): Boolean {
        val q = query.trim()
        if (q.isEmpty()) return true
        return name.contains(q, ignoreCase = true) || aliases.any { it.contains(q, ignoreCase = true) }
    }
}

/** A generic product category. No brands: current brand details are not verified (SRS §03). */
data class ProductCategory(
    val id: String,
    val name: String,
    val role: StepRole,
    val description: String,
    val ingredientIds: List<String>,
    val preferenceTags: Set<String>,
    val sourceNote: String,
    /** True for illustrative entries included only to demonstrate filtering. */
    val isSample: Boolean,
)

object Tags {
    const val FRAGRANCE_FREE = "fragrance-free"
    const val CONTAINS_FRAGRANCE = "contains-fragrance"
    const val SENSITIVE_FRIENDLY = "sensitive-friendly"
    const val ACTIVE = "active"

    fun forSkinType(type: SkinType): String? = when (type) {
        SkinType.OILY -> "oily"
        SkinType.DRY -> "dry"
        SkinType.COMBINATION -> "combination"
        SkinType.NORMAL -> "normal"
        SkinType.NOT_SURE -> null
    }

    fun forBudget(band: BudgetBand): String = "budget-" + band.name.lowercase()
}

data class Catalogue(
    val version: Int,
    val ingredients: List<Ingredient>,
    val categories: List<ProductCategory>,
)
