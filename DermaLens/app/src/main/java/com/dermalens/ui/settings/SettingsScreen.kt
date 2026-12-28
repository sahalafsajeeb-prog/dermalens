package com.dermalens.ui.settings

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dermalens.domain.analysis.ALGORITHM_LABEL
import com.dermalens.domain.analysis.ALGORITHM_VERSION
import com.dermalens.domain.recommendations.RoutineEngine
import com.dermalens.ui.AppViewModelFactory
import com.dermalens.ui.SettingsViewModel
import com.dermalens.ui.components.ConfirmDialog
import com.dermalens.ui.components.Hairline
import com.dermalens.ui.components.ScreenHeader
import com.dermalens.ui.components.SecondaryButton
import com.dermalens.ui.components.SectionTitle

@Composable
fun SettingsScreen(
    onBack: () -> Unit,
    onEditPreferences: () -> Unit,
    onAllDataDeleted: () -> Unit,
    vm: SettingsViewModel = viewModel(factory = AppViewModelFactory),
) {
    val settings by vm.settings.collectAsStateWithLifecycle()
    val s = settings ?: return
    var askAdult by remember { mutableStateOf(false) }
    var confirmHistory by remember { mutableStateOf(false) }
    var confirmAll by remember { mutableStateOf(false) }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        ScreenHeader("Settings & privacy", onBack = onBack)
        Column(Modifier.padding(horizontal = 24.dp)) {
            Spacer(Modifier.height(8.dp))
            SectionTitle("Photo analysis")
            ToggleRow(
                "Allow photo analysis",
                "Uses the camera or a picked photo, processed on this phone only. Adults only.",
                checked = s.photoAnalysisAllowed,
                onChange = { on ->
                    when {
                        !on -> vm.setPhotoAnalysis(false, s.adultConfirmed)
                        s.adultConfirmed -> vm.setPhotoAnalysis(true, true)
                        else -> askAdult = true
                    }
                },
            )
            ToggleRow(
                "Rules-only mode",
                "Skip photo analysis entirely. Your routine comes from your answers only.",
                checked = s.rulesOnlyMode,
                onChange = vm::setRulesOnly,
            )
            ToggleRow(
                "Reduce motion",
                "Turns off transitions and progress animations.",
                checked = s.reduceMotion,
                onChange = vm::setReduceMotion,
            )

            Spacer(Modifier.height(24.dp))
            SectionTitle("Your data")
            Spacer(Modifier.height(8.dp))
            Bullet("No internet permission: nothing can be uploaded.")
            Bullet("Photos stay in memory and are discarded when you leave the result.")
            Bullet("Text summaries are saved only when you choose to.")
            Bullet("No face recognition, identity, face templates, advertising or analytics.")
            Bullet("App data is excluded from device backups.")
            Spacer(Modifier.height(16.dp))
            SecondaryButton("Edit skin answers", onClick = onEditPreferences)
            Spacer(Modifier.height(12.dp))
            SecondaryButton("Delete saved summaries", onClick = { confirmHistory = true })
            Spacer(Modifier.height(12.dp))
            SecondaryButton("Delete all data and start again", onClick = { confirmAll = true })

            Spacer(Modifier.height(28.dp))
            Hairline()
            Spacer(Modifier.height(16.dp))
            SectionTitle("About")
            Spacer(Modifier.height(8.dp))
            Text(
                "DermaLens 0.1 · student prototype\n$ALGORITHM_LABEL ($ALGORITHM_VERSION)\nRoutine rules ${RoutineEngine.RULE_VERSION}\n\n" +
                    "Face detection (Google ML Kit, bundled) finds where a face is. It doesn't classify skin. " +
                    "Colour and contrast measurements use fixed, uncalibrated thresholds and have not been validated across skin tones or lighting. " +
                    "DermaLens is not a medical device and does not diagnose.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(32.dp))
        }
    }

    if (askAdult) {
        ConfirmDialog(
            title = "Confirm your age",
            text = "Photo analysis is for adults only. Please confirm you are 18 or older.",
            confirmLabel = "I am 18 or older",
            onConfirm = { vm.setPhotoAnalysis(true, true) },
            onDismiss = { askAdult = false },
        )
    }
    if (confirmHistory) {
        ConfirmDialog(
            title = "Delete all saved summaries?",
            text = "This removes every saved summary from this phone. It can't be undone.",
            confirmLabel = "Delete",
            destructive = true,
            onConfirm = vm::deleteHistory,
            onDismiss = { confirmHistory = false },
        )
    }
    if (confirmAll) {
        ConfirmDialog(
            title = "Delete all data?",
            text = "Summaries, answers, routine and settings will be removed, and you'll see the consent screen again. It can't be undone.",
            confirmLabel = "Delete everything",
            destructive = true,
            onConfirm = { onAllDataDeleted(); vm.deleteAllData() },
            onDismiss = { confirmAll = false },
        )
    }
}

@Composable
private fun ToggleRow(title: String, body: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .heightIn(min = 64.dp)
            .toggleable(value = checked, onValueChange = onChange, role = Role.Switch)
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground)
            Text(body, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Spacer(Modifier.width(16.dp))
        Switch(checked = checked, onCheckedChange = null)
    }
}

@Composable
private fun Bullet(text: String) {
    Text("• $text", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onBackground, modifier = Modifier.padding(vertical = 3.dp))
}
