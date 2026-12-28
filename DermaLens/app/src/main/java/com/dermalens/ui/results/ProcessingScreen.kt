package com.dermalens.ui.results

import androidx.activity.compose.BackHandler
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.dermalens.domain.models.AnalysisStage
import com.dermalens.ui.AnalysisUiState
import com.dermalens.ui.AnalysisViewModel
import com.dermalens.ui.components.Eyebrow
import com.dermalens.ui.components.SecondaryButton
import com.dermalens.ui.theme.LocalReduceMotion
import com.dermalens.ui.theme.motionSpec

/** Real, stage-based progress with a cancel action. */
@Composable
fun ProcessingScreen(vm: AnalysisViewModel, onFinished: () -> Unit, onCancelled: () -> Unit) {
    val state by vm.state.collectAsStateWithLifecycle()

    LaunchedEffect(state) {
        when (state) {
            is AnalysisUiState.Completed, is AnalysisUiState.Rejected, is AnalysisUiState.Failed -> onFinished()
            AnalysisUiState.Idle -> onCancelled()
            is AnalysisUiState.Processing -> Unit
        }
    }
    BackHandler { vm.cancel() }

    val current = (state as? AnalysisUiState.Processing)?.stage

    Column(Modifier.fillMaxSize().padding(horizontal = 24.dp, vertical = 32.dp)) {
        Eyebrow("On this phone · nothing uploaded")
        Text("Checking your photo", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.onBackground)
        Spacer(Modifier.height(32.dp))
        Column(Modifier.semantics { liveRegion = LiveRegionMode.Polite }) {
            AnalysisStage.entries.forEach { stage ->
                val status = when {
                    current == null -> StageStatus.PENDING
                    stage.ordinal < current.ordinal -> StageStatus.DONE
                    stage == current -> StageStatus.ACTIVE
                    else -> StageStatus.PENDING
                }
                StageRow(stage.label, status)
            }
        }
        Spacer(Modifier.weight(1f))
        Text(
            "The analysis stops if any check fails, and you'll see how to retake the photo.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(16.dp))
        SecondaryButton("Cancel", onClick = { vm.cancel() })
    }
}

private enum class StageStatus(val spoken: String) { DONE("done"), ACTIVE("in progress"), PENDING("waiting") }

@Composable
private fun StageRow(label: String, status: StageStatus) {
    val textColor by animateColorAsState(
        if (status == StageStatus.PENDING) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onBackground,
        animationSpec = motionSpec(),
        label = "stageText",
    )
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier = Modifier
            .fillMaxWidth()
            .heightIn(min = 48.dp)
            .semantics(mergeDescendants = true) { stateDescription = status.spoken },
    ) {
        Box(Modifier.size(28.dp), contentAlignment = Alignment.Center) {
            when (status) {
                StageStatus.DONE -> Box(
                    Modifier.size(24.dp).background(MaterialTheme.colorScheme.primaryContainer, CircleShape),
                    contentAlignment = Alignment.Center,
                ) { Icon(Icons.Filled.Check, contentDescription = null, modifier = Modifier.size(16.dp), tint = MaterialTheme.colorScheme.primary) }
                StageStatus.ACTIVE -> if (LocalReduceMotion.current) {
                    Box(Modifier.size(12.dp).background(MaterialTheme.colorScheme.primary, CircleShape))
                } else {
                    CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp)
                }
                StageStatus.PENDING -> Box(Modifier.size(10.dp).border(1.5.dp, MaterialTheme.colorScheme.outline, CircleShape))
            }
        }
        Spacer(Modifier.width(16.dp))
        Text(label, style = MaterialTheme.typography.bodyLarge, color = textColor)
    }
}
