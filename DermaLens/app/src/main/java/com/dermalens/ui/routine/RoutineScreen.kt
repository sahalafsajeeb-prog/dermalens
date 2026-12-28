package com.dermalens.ui.routine

import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.ExperimentalLayoutApi
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AssistChip
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dermalens.domain.models.Ingredient
import com.dermalens.domain.models.RoutineStep
import com.dermalens.ui.AppViewModelFactory
import com.dermalens.ui.RoutineViewModel
import com.dermalens.ui.components.Eyebrow
import com.dermalens.ui.components.Hairline
import com.dermalens.ui.components.IngredientSheet
import com.dermalens.ui.components.ScreenHeader
import com.dermalens.ui.components.SecondaryButton
import com.dermalens.ui.components.SectionTitle
import com.dermalens.ui.components.Tag
import com.dermalens.ui.theme.motionSpec

/** FR-06: AM/PM tabs, numbered steps with reasons, ingredient detail sheet, general cautions. */
@Composable
fun RoutineScreen(
    onEditPreferences: () -> Unit,
    vm: RoutineViewModel = viewModel(factory = AppViewModelFactory),
) {
    val state by vm.state.collectAsStateWithLifecycle()
    var tab by rememberSaveable { mutableIntStateOf(0) }
    var openIngredient by remember { mutableStateOf<String?>(null) }
    val routine = state.routine

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        ScreenHeader(
            "Your routine",
            eyebrow = if (state.preferences != null) "Built from your answers" else "Default gentle routine",
        )
        Column(Modifier.padding(horizontal = 24.dp)) {
            Text(
                state.preferences?.summaryLine()
                    ?: "Answer a few questions to tailor this. Until then it's a gentle routine that suits most people.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(12.dp))
            SecondaryButton(if (state.preferences != null) "Edit my answers" else "Answer 5 quick questions", onClick = onEditPreferences)
            Spacer(Modifier.height(20.dp))
        }

        TabRow(selectedTabIndex = tab, containerColor = MaterialTheme.colorScheme.background) {
            Tab(selected = tab == 0, onClick = { tab = 0 }, text = { Text("Morning") })
            Tab(selected = tab == 1, onClick = { tab = 1 }, text = { Text("Evening") })
        }

        Column(Modifier.padding(horizontal = 24.dp).animateContentSize(motionSpec())) {
            if (routine == null) {
                Spacer(Modifier.height(24.dp))
                Text("Loading the local catalogue…", style = MaterialTheme.typography.bodyLarge)
            } else {
                val steps = if (tab == 0) routine.morning else routine.evening
                Spacer(Modifier.height(8.dp))
                steps.forEach { step ->
                    StepBlock(step, state.ingredients, onIngredient = { openIngredient = it })
                    Hairline()
                }

                Spacer(Modifier.height(28.dp))
                SectionTitle("Good to know")
                Spacer(Modifier.height(8.dp))
                routine.cautions.forEach {
                    Text("• $it", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onBackground, modifier = Modifier.padding(vertical = 4.dp))
                }
                Spacer(Modifier.height(16.dp))
                Text(
                    "Rule set ${routine.ruleVersion}. Recommendations are general product categories, not specific brands or treatments.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(24.dp))
            }
        }
    }

    openIngredient?.let { id ->
        IngredientSheet(ingredientId = id, ingredient = state.ingredients[id], onDismiss = { openIngredient = null })
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun StepBlock(step: RoutineStep, ingredients: Map<String, Ingredient>, onIngredient: (String) -> Unit) {
    Row(Modifier.fillMaxWidth().padding(vertical = 18.dp), verticalAlignment = Alignment.Top) {
        Text(
            step.number.toString(),
            style = MaterialTheme.typography.headlineMedium,
            color = MaterialTheme.colorScheme.tertiary,
            modifier = Modifier.widthIn(min = 36.dp).semantics { contentDescription = "Step ${step.number}" },
        )
        Spacer(Modifier.width(8.dp))
        Column(Modifier.weight(1f)) {
            Text(step.title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground)
            Spacer(Modifier.height(4.dp))
            if (step.category != null) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(step.category.name, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    if (step.category.isSample) { Spacer(Modifier.width(8.dp)); Tag("Sample entry", emphasised = true) }
                }
            } else {
                Text(
                    "No matching category in the local catalogue. Choose a gentle, fragrance-free option.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Spacer(Modifier.height(8.dp))
            Text(step.reason, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onBackground)
            if (step.ingredientIds.isNotEmpty()) {
                Spacer(Modifier.height(8.dp))
                Eyebrow("Typical ingredients")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    step.ingredientIds.forEach { id ->
                        AssistChip(
                            onClick = { onIngredient(id) },
                            label = { Text(ingredients[id]?.name ?: id) },
                        )
                    }
                }
            }
        }
    }
}
