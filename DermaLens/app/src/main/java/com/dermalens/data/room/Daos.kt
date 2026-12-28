package com.dermalens.data.room

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Transaction
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

@Dao
interface PreferenceDao {
    @Query("SELECT * FROM preferences WHERE id = 1")
    fun observe(): Flow<PreferenceEntity?>

    @Upsert
    suspend fun upsert(entity: PreferenceEntity)

    @Query("DELETE FROM preferences")
    suspend fun deleteAll()
}

@Dao
interface RoutineDao {
    @Query("SELECT * FROM routines WHERE id = 1")
    fun observe(): Flow<RoutineEntity?>

    @Upsert
    suspend fun upsert(entity: RoutineEntity)

    @Query("DELETE FROM routines")
    suspend fun deleteAll()
}

@Dao
interface SummaryDao {
    @Query("SELECT * FROM analysis_summaries ORDER BY timestamp DESC")
    fun observeAll(): Flow<List<AnalysisSummaryEntity>>

    @Insert
    suspend fun insert(entity: AnalysisSummaryEntity): Long

    @Query("DELETE FROM analysis_summaries WHERE id = :id")
    suspend fun deleteById(id: Long)

    @Query("DELETE FROM analysis_summaries")
    suspend fun deleteAll()

    @Query("SELECT COUNT(*) FROM analysis_summaries")
    suspend fun count(): Int
}

@Dao
abstract class CatalogueDao {
    @Query("SELECT * FROM ingredients ORDER BY name")
    abstract fun observeIngredients(): Flow<List<IngredientEntity>>

    @Query("SELECT * FROM product_categories ORDER BY name")
    abstract fun observeCategories(): Flow<List<ProductCategoryEntity>>

    @Query("DELETE FROM ingredients")
    abstract suspend fun clearIngredients()

    @Query("DELETE FROM product_categories")
    abstract suspend fun clearCategories()

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    abstract suspend fun insertIngredients(items: List<IngredientEntity>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    abstract suspend fun insertCategories(items: List<ProductCategoryEntity>)

    /** Replaces the catalogue with the bundled asset in one transaction. */
    @Transaction
    open suspend fun replaceCatalogue(ingredients: List<IngredientEntity>, categories: List<ProductCategoryEntity>) {
        clearIngredients()
        clearCategories()
        insertIngredients(ingredients)
        insertCategories(categories)
    }
}
