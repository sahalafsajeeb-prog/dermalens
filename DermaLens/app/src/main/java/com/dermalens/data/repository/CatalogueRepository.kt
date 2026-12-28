package com.dermalens.data.repository

import android.content.Context
import com.dermalens.data.catalogue.CatalogueParser
import com.dermalens.data.room.CatalogueDao
import com.dermalens.data.room.toDomain
import com.dermalens.data.room.toEntity
import com.dermalens.domain.models.Ingredient
import com.dermalens.domain.models.ProductCategory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.withContext

class CatalogueRepository(
    private val context: Context,
    private val dao: CatalogueDao,
) {
    val ingredients: Flow<List<Ingredient>> =
        dao.observeIngredients().map { list -> list.map { it.toDomain() } }

    val categories: Flow<List<ProductCategory>> =
        dao.observeCategories().map { list -> list.mapNotNull { it.toDomain() } }

    /** Loads the bundled catalogue into Room. Idempotent; runs at every start so updates ship with the APK. */
    suspend fun ensureSeeded() = withContext(Dispatchers.IO) {
        val json = context.assets.open(ASSET_NAME).bufferedReader().use { it.readText() }
        val catalogue = CatalogueParser.parse(json)
        dao.replaceCatalogue(
            catalogue.ingredients.map { it.toEntity() },
            catalogue.categories.map { it.toEntity() },
        )
    }

    companion object {
        const val ASSET_NAME = "catalogue.json"
    }
}
