package com.dermalens.domain.models

data class RoutineStep(
    val number: Int,
    val role: StepRole,
    val title: String,
    /** Null when the local catalogue has no compatible category: never invented. */
    val category: ProductCategory?,
    val reason: String,
    val ingredientIds: List<String>,
)

data class GeneratedRoutine(
    val morning: List<RoutineStep>,
    val evening: List<RoutineStep>,
    val cautions: List<String>,
    val ruleVersion: String,
    val basedOnSavedAnswers: Boolean,
)
