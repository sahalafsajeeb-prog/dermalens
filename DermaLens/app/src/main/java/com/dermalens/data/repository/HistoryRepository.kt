package com.dermalens.data.repository

import com.dermalens.data.room.AnalysisSummaryEntity
import com.dermalens.data.room.SummaryDao
import com.dermalens.domain.analysis.AnalysisResult
import com.dermalens.domain.analysis.Summariser
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

data class HistoryEntry(
    val id: Long,
    val timestamp: Long,
    val qualityStatus: String,
    val indicators: List<String>,
    val limitations: List<String>,
    val algorithmVersion: String,
)

/** Opt-in, text-only history (FR-08). */
class HistoryRepository(private val dao: SummaryDao) {

    val entries: Flow<List<HistoryEntry>> = dao.observeAll().map { list ->
        list.map {
            HistoryEntry(
                id = it.id,
                timestamp = it.timestamp,
                qualityStatus = it.qualityStatus,
                indicators = it.indicatorValues.lines().filter { line -> line.isNotBlank() },
                limitations = it.limitations.lines().filter { line -> line.isNotBlank() },
                algorithmVersion = it.algorithmVersion,
            )
        }
    }

    suspend fun save(result: AnalysisResult, timestamp: Long = System.currentTimeMillis()): Long =
        dao.insert(
            AnalysisSummaryEntity(
                timestamp = timestamp,
                qualityStatus = "Passed quality checks",
                indicatorValues = Summariser.summaryLines(result).joinToString("\n"),
                limitations = result.limitations.joinToString("\n"),
                algorithmVersion = result.algorithmVersion,
            )
        )

    suspend fun delete(id: Long) = dao.deleteById(id)

    suspend fun deleteAll() = dao.deleteAll()
}
