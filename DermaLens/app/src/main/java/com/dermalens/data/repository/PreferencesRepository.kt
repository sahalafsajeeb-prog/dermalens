package com.dermalens.data.repository

import com.dermalens.data.room.PreferenceDao
import com.dermalens.data.room.PreferenceEntity
import com.dermalens.data.room.RoutineDao
import com.dermalens.data.room.RoutineEntity
import com.dermalens.data.room.toDomain
import com.dermalens.data.room.toEntity
import com.dermalens.domain.models.GeneratedRoutine
import com.dermalens.domain.models.RoutineStep
import com.dermalens.domain.models.UserPreferences
import com.dermalens.domain.recommendations.RoutineEngine
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

class PreferencesRepository(
    private val dao: PreferenceDao,
    private val routineDao: RoutineDao,
    private val catalogue: CatalogueRepository,
    private val engine: RoutineEngine,
) {
    /** Null until the user has answered the questionnaire. */
    val savedPreferences: Flow<UserPreferences?> = dao.observe().map { it?.toDomain() }

    /** Always available: falls back to the default gentle routine when nothing is saved. */
    val routine: Flow<GeneratedRoutine> = combine(savedPreferences, catalogue.categories) { prefs, categories ->
        engine.generate(prefs ?: UserPreferences(), categories, basedOnSavedAnswers = prefs != null)
    }

    suspend fun save(prefs: UserPreferences) {
        dao.upsert(prefs.toEntity())
        val routine = engine.generate(prefs, catalogue.categories.first())
        routineDao.upsert(
            RoutineEntity(
                preferenceId = PreferenceEntity.SINGLE_ROW_ID,
                morningSteps = routine.morning.joinToString("\n") { it.asLine() },
                eveningSteps = routine.evening.joinToString("\n") { it.asLine() },
                ruleVersion = routine.ruleVersion,
                generatedAt = System.currentTimeMillis(),
            )
        )
    }

    suspend fun deleteAll() {
        dao.deleteAll()
        routineDao.deleteAll()
    }

    private fun RoutineStep.asLine() = "$number. $title" + (category?.let { " — ${it.name}" } ?: "")
}
