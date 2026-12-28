package com.dermalens.ui.routine

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dermalens.domain.models.BudgetBand
import com.dermalens.domain.models.FragrancePreference
import com.dermalens.domain.models.RoutineLength
import com.dermalens.domain.models.Sensitivity
import com.dermalens.domain.models.SkinType
import com.dermalens.ui.AppViewModelFactory
import com.dermalens.ui.PreferencesViewModel
import com.dermalens.ui.components.Hairline
import com.dermalens.ui.components.OptionRow
import com.dermalens.ui.components.PrimaryButton
import com.dermalens.ui.components.ScreenHeader
import com.dermalens.ui.components.SectionTitle

/** FR-05: self-reported preferences. These are the main input to the routine. */
@Composable
fun PreferencesScreen(
    onBack: () -> Unit,
    onSaved: () -> Unit,
    vm: PreferencesViewModel = viewModel(factory = AppViewModelFactory),
) {
    val draft by vm.draft.collectAsStateWithLifecycle()
    val prefs = draft ?: return

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        ScreenHeader("About your skin", onBack = onBack, eyebrow = "Your answers shape the routine")
        Column(Modifier.padding(horizontal = 24.dp)) {
            Text(
                "Answer from your own experience. DermaLens never works these out from a photo.",
                style = MaterialTheme.typography.bodyLarge,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            Question("How does your skin usually feel by midday?") {
                SkinType.entries.forEach { type ->
                    OptionRow(
                        type.label,
                        prefs.skinType == type,
                        onClick = { vm.update { it.copy(skinType = type) } },
                        supporting = when (type) {
                            SkinType.OILY -> "Shiny all over"
                            SkinType.DRY -> "Tight or flaky"
                            SkinType.COMBINATION -> "Shiny in some areas, dry in others"
                            SkinType.NORMAL -> "Comfortable, neither oily nor dry"
                            SkinType.NOT_SURE -> "We'll keep things gentle and simple"
                        },
                    )
                }
            }
            Question("How often do new products sting, itch or turn your skin red?") {
                Sensitivity.entries.forEach { s ->
                    OptionRow(s.label, prefs.sensitivity == s, onClick = { vm.update { it.copy(sensitivity = s) } })
                }
            }
            Question("Fragrance in products") {
                FragrancePreference.entries.forEach { f ->
                    OptionRow(f.label, prefs.fragrance == f, onClick = { vm.update { it.copy(fragrance = f) } })
                }
                if (prefs.sensitivity != Sensitivity.NOT_SENSITIVE && prefs.fragrance == FragrancePreference.NO_PREFERENCE) {
                    Text(
                        "Because you reported sensitivity, fragrance-free options will be used anyway.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            Question("Budget") {
                BudgetBand.entries.forEach { b ->
                    OptionRow(b.label, prefs.budget == b, onClick = { vm.update { it.copy(budget = b) } })
                }
            }
            Question("How many steps do you want?") {
                RoutineLength.entries.forEach { r ->
                    OptionRow(r.label, prefs.routineLength == r, onClick = { vm.update { it.copy(routineLength = r) } })
                }
            }

            Spacer(Modifier.height(28.dp))
            PrimaryButton("Save and see my routine", onClick = { vm.save(onSaved) })
            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
private fun Question(title: String, content: @Composable () -> Unit) {
    Spacer(Modifier.height(28.dp))
    SectionTitle(title)
    Spacer(Modifier.height(8.dp))
    Column(Modifier.selectableGroup()) { content() }
    Spacer(Modifier.height(8.dp))
    Hairline()
}
