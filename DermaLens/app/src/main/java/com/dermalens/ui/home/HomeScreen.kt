package com.dermalens.ui.home

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.KeyboardArrowRight
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dermalens.domain.models.RoutineStep
import com.dermalens.ui.AppViewModelFactory
import com.dermalens.ui.HomeViewModel
import com.dermalens.ui.components.Eyebrow
import com.dermalens.ui.components.Hairline
import com.dermalens.ui.components.PrimaryButton
import com.dermalens.ui.components.SecondaryButton
import com.dermalens.ui.components.SectionTitle
import com.dermalens.ui.components.Tag

@Composable
fun HomeScreen(
    onScan: () -> Unit,
    onOpenRoutine: () -> Unit,
    onOpenHistory: () -> Unit,
    onOpenSettings: () -> Unit,
    onEditPreferences: () -> Unit,
    vm: HomeViewModel = viewModel(factory = AppViewModelFactory),
) {
    val state by vm.state.collectAsStateWithLifecycle()

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
    ) {
        Row(
            Modifier.fillMaxWidth().padding(start = 24.dp, end = 8.dp, top = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("DermaLens", style = MaterialTheme.typography.titleLarge, color = MaterialTheme.colorScheme.onBackground)
            Spacer(Modifier.weight(1f))
            IconButton(onClick = onOpenSettings) { Icon(Icons.Filled.Settings, contentDescription = "Settings") }
        }

        Column(Modifier.padding(horizontal = 24.dp)) {
            Spacer(Modifier.height(24.dp))
            Eyebrow("Your skincare, explained plainly")
            Text(
                if (state.settings.canScan) "Take a calm, well-lit photo and see what it shows." else "A simple routine built from your answers.",
                style = MaterialTheme.typography.displaySmall,
                color = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.semantics { heading() },
            )
            Spacer(Modifier.height(24.dp))

            when {
                state.settings.rulesOnlyMode -> ModeNote(
                    "Rules-only mode",
                    "Photo analysis is switched off. Your routine comes from your answers only.",
                    "Change in Settings", onOpenSettings,
                )
                !state.settings.photoAnalysisAllowed -> ModeNote(
                    "Photo analysis is off",
                    "You chose to continue without photos. The routine and ingredient guide work fully.",
                    "Turn on in Settings", onOpenSettings,
                )
                else -> {
                    PrimaryButton("Scan face", onClick = onScan)
                    Spacer(Modifier.height(8.dp))
                    Text(
                        "Processed on this phone. The photo is not saved.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            Spacer(Modifier.height(36.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                SectionTitle("This morning", Modifier.weight(1f))
                if (!state.hasPreferences) Tag("Default", emphasised = true)
            }
            Spacer(Modifier.height(12.dp))
            state.routine?.morning?.forEach { RoutinePreviewRow(it) }
            Spacer(Modifier.height(12.dp))
            SecondaryButton("See full routine", onClick = onOpenRoutine)
            if (!state.hasPreferences) {
                Spacer(Modifier.height(8.dp))
                SecondaryButton("Answer 5 quick questions", onClick = onEditPreferences)
            } else {
                Spacer(Modifier.height(8.dp))
                Text(
                    "Based on: " + state.preferences.summaryLine(),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            Spacer(Modifier.height(32.dp))
            Hairline()
            NavRow(
                title = "History",
                detail = if (state.historyCount == 0) "No saved summaries" else "${state.historyCount} saved ${if (state.historyCount == 1) "summary" else "summaries"}",
                onClick = onOpenHistory,
            )
            Hairline()
            Spacer(Modifier.height(24.dp))
        }
    }
}

@Composable
private fun ModeNote(title: String, body: String, action: String, onAction: () -> Unit) {
    Column {
        Tag(title, emphasised = true)
        Spacer(Modifier.height(8.dp))
        Text(body, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(12.dp))
        SecondaryButton(action, onClick = onAction)
    }
}

@Composable
private fun RoutinePreviewRow(step: RoutineStep) {
    Row(Modifier.fillMaxWidth().padding(vertical = 8.dp), verticalAlignment = Alignment.Top) {
        Text(
            "${step.number}",
            style = MaterialTheme.typography.titleLarge,
            color = MaterialTheme.colorScheme.tertiary,
            modifier = Modifier.widthIn(min = 28.dp),
        )
        Spacer(Modifier.width(8.dp))
        Column {
            Text(step.title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground)
            step.category?.let {
                Text(it.name, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@Composable
private fun NavRow(title: String, detail: String, onClick: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 64.dp)
            .clickable(onClick = onClick)
            .padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground)
            Text(detail, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Icon(Icons.AutoMirrored.Filled.KeyboardArrowRight, contentDescription = null)
    }
}
