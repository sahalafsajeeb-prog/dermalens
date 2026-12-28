package com.dermalens.data.catalogue

import com.dermalens.domain.models.Catalogue
import com.dermalens.domain.models.Ingredient
import com.dermalens.domain.models.ProductCategory
import com.dermalens.domain.models.StepRole
import org.json.JSONArray
import org.json.JSONObject

/** Parses the bundled assets/catalogue.json. Entries with unknown roles are skipped, not guessed. */
object CatalogueParser {

    fun parse(json: String): Catalogue {
        val root = JSONObject(json)
        val defaultNote = root.optString("defaultSourceNote", "")

        val ingredients = root.getJSONArray("ingredients").objects().map { o ->
            Ingredient(
                id = o.getString("id"),
                name = o.getString("name"),
                aliases = o.optJSONArray("aliases").strings(),
                cosmeticPurpose = o.getString("cosmeticPurpose"),
                cautions = o.getString("cautions"),
                sourceNote = o.optString("sourceNote", defaultNote),
                isSample = o.optBoolean("isSample", false),
            )
        }

        val categories = root.getJSONArray("categories").objects().mapNotNull { o ->
            val role = runCatching { StepRole.valueOf(o.getString("role")) }.getOrNull() ?: return@mapNotNull null
            ProductCategory(
                id = o.getString("id"),
                name = o.getString("name"),
                role = role,
                description = o.optString("description", ""),
                ingredientIds = o.optJSONArray("ingredientIds").strings(),
                preferenceTags = o.optJSONArray("preferenceTags").strings().toSet(),
                sourceNote = o.optString("sourceNote", defaultNote),
                isSample = o.optBoolean("isSample", false),
            )
        }

        return Catalogue(root.optInt("version", 1), ingredients, categories)
    }

    private fun JSONArray.objects(): List<JSONObject> = (0 until length()).map { getJSONObject(it) }
    private fun JSONArray?.strings(): List<String> =
        if (this == null) emptyList() else (0 until length()).map { getString(it) }
}
