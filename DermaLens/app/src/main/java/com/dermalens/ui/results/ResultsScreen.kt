package com.dermalens.ui.results

import android.graphics.Bitmap
import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.KeyboardArrowDown
import androidx.compose.material.icons.filled.KeyboardArrowUp
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.min
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.dermalens.domain.analysis.ALGORITHM_LABEL
import com.dermalens.domain.analysis.AnalysisResult
import com.dermalens.domain.models.Indicator
import com.dermalens.domain.models.QualityIssue
import com.dermalens.domain.recommendations.RoutineEngine
import com.dermalens.ui.AnalysisUiState
import com.dermalens.ui.AnalysisViewModel
import com.dermalens.ui.components.ConfirmDialog
import com.dermalens.ui.components.Eyebrow
import com.dermalens.ui.components.Hairline
import com.dermalens.ui.components.PrimaryButton
import com.dermalens.ui.components.ScreenHeader
import com.dermalens.ui.components.SecondaryButton
import com.dermalens.ui.components.SectionTitle
import com.dermalens.ui.components.Tag
import com.dermalens.ui.theme.LocalReduceMotion
import com.dermalens.ui.theme.motionSpec

@Composable
fun ResultsScreen(
    vm: AnalysisViewModel,
    onRetake: () -> Unit,
    onOpenRoutine: () -> Unit,
    onDone: () -> Unit,
) {
    val state by vm.state.collectAsStateWithLifecycle()
    // Keep showing the last result while the screen animates out after the photo is discarded.
    var shown by remember { mutableStateOf(state) }
    if (state !is AnalysisUiState.Idle && state !is AnalysisUiState.Processing) shown = state
    val finish = { onDone(); vm.clear() }
    BackHandler { finish() }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        when (val s = shown) {
            is AnalysisUiState.Completed -> CompletedContent(s, onSave = vm::saveSummary, onOpenRoutine = onOpenRoutine, onDone = finish)
            is AnalysisUiState.Rejected -> RejectedContent(s.issues, onRetake = { vm.clear(); onRetake() }, onOpenRoutine = onOpenRoutine, onDone = finish)
            is AnalysisUiState.Failed -> MessageContent("No result", s.message, onRetake = { vm.clear(); onRetake() }, onDone = finish)
            else -> MessageContent(
                "Nothing to show",
                "There's no photo result in memory. Photos aren't kept once you leave the result.",
                onRetake = { vm.clear(); onRetake() },
                onDone = finish,
            )
        }
    }
}

@Composable
private fun CompletedContent(
    state: AnalysisUiState.Completed,
    onSave: () -> Unit,
    onOpenRoutine: () -> Unit,
    onDone: () -> Unit,
) {
    val result = state.result
    var showRegions by rememberSaveable { mutableStateOf(true) }
    var showLimits by rememberSaveable { mutableStateOf(false) }
    var confirmSave by remember { mutableStateOf(false) }

    ScreenHeader("What this photo shows", onBack = onDone, eyebrow = "Passed quality checks")
    Column(Modifier.padding(horizontal = 24.dp)) {
        Tag(ALGORITHM_LABEL, emphasised = true)
        Spacer(Modifier.height(16.dp))

        PhotoWithRegions(state.image, result, showRegions)
        Row(
            Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .toggleable(value = showRegions, onValueChange = { showRegions = it }, role = Role.Switch),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("Show measured areas", style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
            Switch(checked = showRegions, onCheckedChange = null)
        }
        Text(
            "Measured: " + result.measured.joinToString { it.region.label.lowercase() } + ".",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        Spacer(Modifier.height(28.dp))
        SectionTitle("Observations")
        Spacer(Modifier.height(4.dp))
        result.indicators.forEach { IndicatorBlock(it) }

        Spacer(Modifier.height(8.dp))
        Row(
            Modifier
                .fillMaxWidth()
                .heightIn(min = 48.dp)
                .clickable(onClickLabel = if (showLimits) "Hide limitations" else "Show limitations") { showLimits = !showLimits },
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("Limitations of this result", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
            Icon(if (showLimits) Icons.Filled.KeyboardArrowUp else Icons.Filled.KeyboardArrowDown, contentDescription = null)
        }
        val reduce = LocalReduceMotion.current
        AnimatedVisibility(
            visible = showLimits,
            enter = if (reduce) EnterTransition.None else fadeIn(motionSpec()) + expandVertically(motionSpec()),
            exit = if (reduce) ExitTransition.None else fadeOut(motionSpec()) + shrinkVertically(motionSpec()),
        ) {
            Column {
                result.limitations.forEach {
                    Text("• $it", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(vertical = 4.dp))
                }
            }
        }

        Spacer(Modifier.height(16.dp))
        Hairline()
        Spacer(Modifier.height(16.dp))
        Text(
            "Your routine is based on your answers, not on this photo.",
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onBackground,
        )
        Spacer(Modifier.height(4.dp))
        Text(RoutineEngine.CLINICIAN_NOTE, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(20.dp))

        PrimaryButton("View my routine", onClick = onOpenRoutine)
        Spacer(Modifier.height(12.dp))
        SecondaryButton(
            if (state.saved) "Summary saved" else "Save text summary to history",
            onClick = { confirmSave = true },
            enabled = !state.saved,
        )
        Spacer(Modifier.height(12.dp))
        SecondaryButton("Done · discard photo", onClick = onDone)
        Spacer(Modifier.height(24.dp))
    }

    if (confirmSave) {
        ConfirmDialog(
            title = "Save a text summary?",
            text = "DermaLens will save the date and the observations above on this phone only. The photo is not saved. You can delete summaries at any time.",
            confirmLabel = "Save summary",
            onConfirm = onSave,
            onDismiss = { confirmSave = false },
        )
    }
}

/** Original image (still in memory) with optional neutral outlines; no heatmaps or scores. */
@Composable
private fun PhotoWithRegions(bitmap: Bitmap, result: AnalysisResult, showRegions: Boolean) {
    val image = remember(bitmap) { bitmap.asImageBitmap() }
    val ratio = bitmap.width.toFloat() / bitmap.height
    val outline = Color(0xFFFAF6EF)
    val shadow = Color(0x991E3A2F)
    BoxWithConstraints(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
        val width = min(maxWidth, 400.dp * ratio)
        Canvas(
            Modifier
                .width(width)
                .aspectRatio(ratio)
                .clip(RoundedCornerShape(16.dp))
                .semantics { contentDescription = "Your photo" + if (showRegions) " with outlines around the measured skin areas" else "" },
        ) {
            drawImage(image, dstSize = IntSize(size.width.toInt(), size.height.toInt()))
            if (showRegions) {
                val scale = size.width / bitmap.width
                result.measured.forEach { m ->
                    val topLeft = Offset(m.region.box.left * scale, m.region.box.top * scale)
                    val boxSize = Size(m.region.box.width * scale, m.region.box.height * scale)
                    drawRect(shadow, topLeft, boxSize, style = Stroke(3.dp.toPx()))
                    drawRect(outline, topLeft, boxSize, style = Stroke(1.5.dp.toPx()))
                }
            }
        }
    }
}

@Composable
private fun IndicatorBlock(indicator: Indicator) {
    Column(Modifier.fillMaxWidth().padding(vertical = 12.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
            Text(indicator.kind.title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground, modifier = Modifier.weight(1f))
            when (indicator) {
                is Indicator.Available -> Tag(indicator.band.label)
                is Indicator.Unavailable -> Tag("Not reported", emphasised = true)
            }
        }
        Spacer(Modifier.height(4.dp))
        when (indicator) {
            is Indicator.Available -> {
                Text(indicator.description, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onBackground)
                Spacer(Modifier.height(4.dp))
                Text(
                    "Measured ${indicator.formattedValue} · ${indicator.kind.measureNote}. Uncalibrated.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            is Indicator.Unavailable -> Text(indicator.reason, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
    Hairline()
}

@Composable
private fun RejectedContent(issues: List<QualityIssue>, onRetake: () -> Unit, onOpenRoutine: () -> Unit, onDone: () -> Unit) {
    ScreenHeader("Let's try another photo", onBack = onDone, eyebrow = "No result for this photo")
    Column(Modifier.padding(horizontal = 24.dp)) {
        Text(
            "DermaLens stops rather than guess when a photo isn't suitable. Here's what to change:",
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(20.dp))
        issues.forEach { issue ->
            Column(Modifier.padding(vertical = 10.dp)) {
                Text(issue.title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground)
                Spacer(Modifier.height(2.dp))
                Text(issue.instruction, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Hairline()
        }
        Spacer(Modifier.height(24.dp))
        PrimaryButton("Retake photo", onClick = onRetake)
        Spacer(Modifier.height(12.dp))
        SecondaryButton("Use my questionnaire routine", onClick = onOpenRoutine)
        Spacer(Modifier.height(24.dp))
    }
}

@Composable
private fun MessageContent(title: String, message: String, onRetake: () -> Unit, onDone: () -> Unit) {
    ScreenHeader(title, onBack = onDone)
    Column(Modifier.padding(horizontal = 24.dp)) {
        Eyebrow("Nothing was saved")
        Text(message, style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(24.dp))
        PrimaryButton("Try another photo", onClick = onRetake)
        Spacer(Modifier.height(12.dp))
        SecondaryButton("Back to home", onClick = onDone)
    }
}
