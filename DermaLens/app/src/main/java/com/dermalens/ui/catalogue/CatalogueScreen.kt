package com.dermalens.ui.catalogue

import androidx.compose.foundation.ExperimentalLayoutApi
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.AssistChip
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dermalens.domain.models.Ingredient
import com.dermalens.domain.models.ProductCategory
import com.dermalens.ui.AppViewModelFactory
import com.dermalens.ui.CatalogueViewModel
import com.dermalens.ui.components.EmptyState
import com.dermalens.ui.components.Eyebrow
import com.dermalens.ui.components.Hairline
import com.dermalens.ui.components.IngredientSheet
import com.dermalens.ui.components.ScreenHeader
import com.dermalens.ui.components.Tag

/** FR-07: ingredient and product-category catalogue, filterable by preferences. */
@Composable
fun CatalogueScreen(vm: CatalogueViewModel = viewModel(factory = AppViewModelFactory)) {
    val state by vm.state.collectAsStateWithLifecycle()
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var openIngredient by remember { mutableStateOf<String?>(null) }

    LazyColumn(Modifier.fillMaxSize()) {
        item {
            ScreenHeader("Ingredient guide", eyebrow = "Stored on this phone")
            Column(Modifier.padding(horizontal = 24.dp)) {
                OutlinedTextField(
                    value = state.query,
                    onValueChange = vm::setQuery,
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    label = { Text("Search ingredients or categories") },
                    leadingIcon = { Icon(Icons.Filled.Search, contentDescription = null) },
                    trailingIcon = {
                        if (state.query.isNotEmpty()) {
                            IconButton(onClick = { vm.setQuery("") }) { Icon(Icons.Filled.Clear, contentDescription = "Clear search") }
                        }
                    },
                )
                Spacer(Modifier.height(12.dp))
            }
            TabRow(selectedTabIndex = tab, containerColor = MaterialTheme.colorScheme.background) {
                Tab(selected = tab == 0, onClick = { tab = 0 }, text = { Text("Ingredients") })
                Tab(selected = tab == 1, onClick = { tab = 1 }, text = { Text("Product types") })
            }
        }

        if (tab == 0) {
            if (state.loaded && state.ingredients.isEmpty()) {
                item { NotInCatalogue(state.query) }
            }
            items(state.ingredients, key = { it.id }) { ingredient ->
                IngredientRow(ingredient, onClick = { openIngredient = ingredient.id })
            }
        } else {
            item {
                Column(Modifier.padding(horizontal = 24.dp, vertical = 12.dp)) {
                    FilterChip(
                        selected = state.onlyMatching,
                        onClick = { vm.setOnlyMatching(!state.onlyMatching) },
                        label = { Text("Only types that suit my answers") },
                    )
                    if (state.onlyMatching && !state.hasPreferences) {
                        Text(
                            "You haven't answered the questionnaire yet, so default answers are used.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }
            if (state.loaded && state.categories.isEmpty()) {
                item { NotInCatalogue(state.query) }
            }
            items(state.categories, key = { it.id }) { category ->
                CategoryRow(category, state.allIngredients, onIngredient = { openIngredient = it })
            }
        }

        item {
            Text(
                "Entries are general cosmetic descriptions written for this prototype, not medical advice. \"Sample entry\" marks illustrative items included to demonstrate filtering.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.padding(24.dp),
            )
        }
    }

    openIngredient?.let { id ->
        IngredientSheet(ingredientId = id, ingredient = state.allIngredients[id], onDismiss = { openIngredient = null })
    }
}

@Composable
private fun NotInCatalogue(query: String) {
    EmptyState(
        title = if (query.isBlank()) "Nothing here yet" else "\u201C${query.trim()}\u201D isn't in the local catalogue",
        body = "DermaLens only shows information it has stored and won't make up facts. Check the product label or ask a pharmacist.",
        modifier = Modifier.padding(horizontal = 24.dp),
    )
}

@Composable
private fun IngredientRow(ingredient: Ingredient, onClick: () -> Unit) {
    Column(
        Modifier
            .fillMaxWidth()
            .clickable(onClickLabel = "Open details", onClick = onClick)
            .heightIn(min = 64.dp)
            .padding(horizontal = 24.dp, vertical = 14.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(ingredient.name, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground)
            if (ingredient.isSample) { Spacer(Modifier.width(8.dp)); Tag("Sample entry", emphasised = true) }
        }
        Spacer(Modifier.height(2.dp))
        Text(ingredient.cosmeticPurpose, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2)
    }
    Hairline(Modifier.padding(horizontal = 24.dp))
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CategoryRow(category: ProductCategory, ingredients: Map<String, Ingredient>, onIngredient: (String) -> Unit) {
    Column(Modifier.fillMaxWidth().padding(horizontal = 24.dp, vertical = 16.dp)) {
        Eyebrow(category.role.genericTitle)
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(category.name, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground)
            if (category.isSample) { Spacer(Modifier.width(8.dp)); Tag("Sample entry", emphasised = true) }
        }
        Spacer(Modifier.height(4.dp))
        Text(category.description, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(8.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            category.preferenceTags.filterNot { it.startsWith("budget-") }.sorted().forEach { Tag(it) }
        }
        Spacer(Modifier.height(4.dp))
        FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            category.ingredientIds.forEach { id ->
                AssistChip(onClick = { onIngredient(id) }, label = { Text(ingredients[id]?.name ?: id) })
            }
        }
    }
    Hairline(Modifier.padding(horizontal = 24.dp))
}
