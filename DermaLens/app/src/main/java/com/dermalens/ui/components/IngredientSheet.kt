package com.dermalens.ui.components

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.dermalens.domain.models.Ingredient

/**
 * Ingredient detail bottom sheet. When [ingredient] is null the id is not in the local
 * catalogue and the sheet says so instead of inventing facts (TC-07).
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun IngredientSheet(ingredientId: String, ingredient: Ingredient?, onDismiss: () -> Unit) {
    ModalBottomSheet(onDismissRequest = onDismiss, containerColor = MaterialTheme.colorScheme.surfaceContainerLow) {
        Column(
            Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp)
                .padding(bottom = 24.dp)
                .navigationBarsPadding()
        ) {
            if (ingredient == null) {
                Eyebrow("Not in catalogue")
                Text(ingredientId, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
                Spacer(Modifier.height(12.dp))
                Text(
                    "DermaLens has no stored information about this ingredient, so it won't guess. Check the product label or a pharmacist.",
                    style = MaterialTheme.typography.bodyLarge,
                )
            } else {
                IngredientDetail(ingredient)
            }
        }
    }
}

@Composable
private fun IngredientDetail(ingredient: Ingredient) {
    Column {
            Row { Eyebrow("Ingredient"); if (ingredient.isSample) { Spacer(Modifier.padding(4.dp)); Tag("Sample entry", emphasised = true) } }
            Text(ingredient.name, style = MaterialTheme.typography.headlineSmall, modifier = Modifier.semantics { heading() })
            if (ingredient.aliases.isNotEmpty()) {
                Text(
                    "Also listed as: " + ingredient.aliases.joinToString(),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Spacer(Modifier.height(20.dp))
            Text("What it does", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(4.dp))
            Text(ingredient.cosmeticPurpose, style = MaterialTheme.typography.bodyLarge)
            Spacer(Modifier.height(16.dp))
            Text("Cautions", style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(4.dp))
            Text(ingredient.cautions, style = MaterialTheme.typography.bodyLarge)
            Spacer(Modifier.height(20.dp))
            Hairline()
            Spacer(Modifier.height(12.dp))
            Text(
                "Source note: " + ingredient.sourceNote,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
    }
}
