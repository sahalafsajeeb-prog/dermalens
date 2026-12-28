package com.dermalens.ui.history

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dermalens.data.repository.HistoryEntry
import com.dermalens.ui.AppViewModelFactory
import com.dermalens.ui.HistoryViewModel
import com.dermalens.ui.components.ConfirmDialog
import com.dermalens.ui.components.EmptyState
import com.dermalens.ui.components.Eyebrow
import com.dermalens.ui.components.Hairline
import com.dermalens.ui.components.ScreenHeader
import java.text.DateFormat
import java.util.Date

/** FR-08: compact timeline of opt-in summaries, with single and delete-all controls. */
@Composable
fun HistoryScreen(vm: HistoryViewModel = viewModel(factory = AppViewModelFactory)) {
    val entries by vm.entries.collectAsStateWithLifecycle()
    var pendingDelete by remember { mutableStateOf<HistoryEntry?>(null) }
    var confirmDeleteAll by remember { mutableStateOf(false) }
    val formatter = remember { DateFormat.getDateTimeInstance(DateFormat.MEDIUM, DateFormat.SHORT) }

    LazyColumn(Modifier.fillMaxSize()) {
        item {
            ScreenHeader("History", eyebrow = "Text summaries only · no photos", actions = {
                if (!entries.isNullOrEmpty()) {
                    TextButton(onClick = { confirmDeleteAll = true }) {
                        Text("Delete all", color = MaterialTheme.colorScheme.error)
                    }
                }
            })
        }
        val list = entries
        if (list != null && list.isEmpty()) {
            item {
                EmptyState(
                    title = "No saved summaries",
                    body = "After a scan you can choose to save a short text summary here. Photos are never saved.",
                    modifier = Modifier.padding(horizontal = 24.dp),
                )
            }
        }
        items(list.orEmpty(), key = { it.id }) { entry ->
            Column(Modifier.fillMaxWidth().padding(start = 24.dp, end = 8.dp, top = 16.dp, bottom = 16.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Eyebrow(entry.qualityStatus)
                        Text(formatter.format(Date(entry.timestamp)), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.onBackground)
                    }
                    IconButton(onClick = { pendingDelete = entry }) {
                        Icon(Icons.Filled.Delete, contentDescription = "Delete summary from ${formatter.format(Date(entry.timestamp))}")
                    }
                }
                Spacer(Modifier.height(6.dp))
                entry.indicators.forEach {
                    Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(end = 16.dp, top = 2.dp))
                }
                Spacer(Modifier.height(4.dp))
                Text("Algorithm ${entry.algorithmVersion}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Hairline(Modifier.padding(horizontal = 24.dp))
        }
        item { Spacer(Modifier.height(24.dp)) }
    }

    pendingDelete?.let { entry ->
        ConfirmDialog(
            title = "Delete this summary?",
            text = "This removes it from this phone. It can't be undone.",
            confirmLabel = "Delete",
            destructive = true,
            onConfirm = { vm.delete(entry.id) },
            onDismiss = { pendingDelete = null },
        )
    }
    if (confirmDeleteAll) {
        ConfirmDialog(
            title = "Delete all summaries?",
            text = "Every saved summary will be removed from this phone. It can't be undone.",
            confirmLabel = "Delete all",
            destructive = true,
            onConfirm = vm::deleteAll,
            onDismiss = { confirmDeleteAll = false },
        )
    }
}
