package com.dermalens.data.room

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [
        PreferenceEntity::class,
        AnalysisSummaryEntity::class,
        IngredientEntity::class,
        ProductCategoryEntity::class,
        RoutineEntity::class,
    ],
    version = 1,
    exportSchema = false,
)
abstract class DermaLensDatabase : RoomDatabase() {
    abstract fun preferenceDao(): PreferenceDao
    abstract fun routineDao(): RoutineDao
    abstract fun summaryDao(): SummaryDao
    abstract fun catalogueDao(): CatalogueDao

    companion object {
        fun create(context: Context): DermaLensDatabase =
            Room.databaseBuilder(context, DermaLensDatabase::class.java, "dermalens.db").build()
    }
}
