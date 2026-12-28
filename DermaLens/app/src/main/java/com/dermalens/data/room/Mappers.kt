package com.dermalens.data.room

import com.dermalens.domain.models.BudgetBand
import com.dermalens.domain.models.FragrancePreference
import com.dermalens.domain.models.Ingredient
import com.dermalens.domain.models.ProductCategory
import com.dermalens.domain.models.RoutineLength
import com.dermalens.domain.models.Sensitivity
import com.dermalens.domain.models.SkinType
import com.dermalens.domain.models.StepRole
import com.dermalens.domain.models.UserPreferences
import com.dermalens.domain.models.safeEnum

private const val LIST_SEPARATOR = "|"

internal fun List<String>.encode(): String = joinToString(LIST_SEPARATOR)
internal fun Collection<String>.encodeSet(): String = joinToString(LIST_SEPARATOR)
internal fun String.decodeList(): List<String> = split(LIST_SEPARATOR).filter { it.isNotBlank() }

fun PreferenceEntity.toDomain() = UserPreferences(
    skinType = safeEnum(selfReportedSkinType, SkinType.NOT_SURE),
    sensitivity = safeEnum(sensitivity, Sensitivity.NOT_SENSITIVE),
    fragrance = safeEnum(fragrancePreference, FragrancePreference.NO_PREFERENCE),
    budget = safeEnum(budgetBand, BudgetBand.MEDIUM),
    routineLength = safeEnum(routineLength, RoutineLength.MINIMAL),
)

fun UserPreferences.toEntity() = PreferenceEntity(
    selfReportedSkinType = skinType.name,
    sensitivity = sensitivity.name,
    fragrancePreference = fragrance.name,
    budgetBand = budget.name,
    routineLength = routineLength.name,
)

fun IngredientEntity.toDomain() = Ingredient(
    id = id, name = name, aliases = aliases.decodeList(),
    cosmeticPurpose = cosmeticPurpose, cautions = cautions,
    sourceNote = sourceNote, isSample = isSample,
)

fun Ingredient.toEntity() = IngredientEntity(
    id = id, name = name, aliases = aliases.encode(),
    cosmeticPurpose = cosmeticPurpose, cautions = cautions,
    sourceNote = sourceNote, isSample = isSample,
)

fun ProductCategoryEntity.toDomain(): ProductCategory? {
    val parsedRole = runCatching { StepRole.valueOf(role) }.getOrNull() ?: return null
    return ProductCategory(
        id = id, name = name, role = parsedRole, description = description,
        ingredientIds = ingredientIds.decodeList(),
        preferenceTags = preferenceTags.decodeList().toSet(),
        sourceNote = sourceNote, isSample = isSample,
    )
}

fun ProductCategory.toEntity() = ProductCategoryEntity(
    id = id, name = name, role = role.name, description = description,
    ingredientIds = ingredientIds.encode(), preferenceTags = preferenceTags.encodeSet(),
    sourceNote = sourceNote, isSample = isSample,
)
