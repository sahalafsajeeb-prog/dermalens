package com.dermalens.data.room

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "preferences")
data class PreferenceEntity(
    @PrimaryKey val id: Int = SINGLE_ROW_ID,
    val selfReportedSkinType: String,
    val sensitivity: String,
    val fragrancePreference: String,
    val budgetBand: String,
    val routineLength: String,
) {
    companion object { const val SINGLE_ROW_ID = 1 }
}

/** Text-only summary. No photo, face data or embedding is ever stored. */
@Entity(tableName = "analysis_summaries")
data class AnalysisSummaryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val timestamp: Long,
    val qualityStatus: String,
    val indicatorValues: String,
    val limitations: String,
    val algorithmVersion: String,
)

@Entity(tableName = "ingredients")
data class IngredientEntity(
    @PrimaryKey val id: String,
    val name: String,
    val aliases: String,
    val cosmeticPurpose: String,
    val cautions: String,
    val sourceNote: String,
    val isSample: Boolean,
)

@Entity(tableName = "product_categories")
data class ProductCategoryEntity(
    @PrimaryKey val id: String,
    val name: String,
    val role: String,
    val description: String,
    val ingredientIds: String,
    val preferenceTags: String,
    val sourceNote: String,
    val isSample: Boolean,
)

@Entity(tableName = "routines")
data class RoutineEntity(
    @PrimaryKey val id: Int = 1,
    val preferenceId: Int,
    val morningSteps: String,
    val eveningSteps: String,
    val ruleVersion: String,
    val generatedAt: Long,
)
