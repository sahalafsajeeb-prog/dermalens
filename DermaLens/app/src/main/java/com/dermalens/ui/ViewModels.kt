package com.dermalens.ui

import android.app.Application
import android.graphics.Bitmap
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.CreationExtras
import androidx.lifecycle.viewmodel.initializer
import androidx.lifecycle.viewmodel.viewModelFactory
import com.dermalens.AppContainer
import com.dermalens.DermaLensApp
import com.dermalens.camera.BitmapUtils
import com.dermalens.data.repository.AppSettings
import com.dermalens.data.repository.CatalogueRepository
import com.dermalens.data.repository.HistoryEntry
import com.dermalens.data.repository.HistoryRepository
import com.dermalens.data.repository.PreferencesRepository
import com.dermalens.data.repository.SettingsRepository
import com.dermalens.domain.analysis.AnalysisOutcome
import com.dermalens.domain.analysis.AnalysisPipeline
import com.dermalens.domain.analysis.AnalysisResult
import com.dermalens.domain.models.AnalysisStage
import com.dermalens.domain.models.GeneratedRoutine
import com.dermalens.domain.models.Ingredient
import com.dermalens.domain.models.ProductCategory
import com.dermalens.domain.models.QualityIssue
import com.dermalens.domain.models.UserPreferences
import com.dermalens.domain.recommendations.RoutineEngine
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

private fun CreationExtras.container(): AppContainer =
    (this[ViewModelProvider.AndroidViewModelFactory.APPLICATION_KEY] as DermaLensApp).container

val AppViewModelFactory: ViewModelProvider.Factory = viewModelFactory {
    initializer {
        val app = this[ViewModelProvider.AndroidViewModelFactory.APPLICATION_KEY] as DermaLensApp
        AnalysisViewModel(app, app.container.analysisPipeline, app.container.history)
    }
    initializer { HomeViewModel(container().settings, container().preferences, container().history) }
    initializer { PreferencesViewModel(container().preferences) }
    initializer { RoutineViewModel(container().preferences, container().catalogue) }
    initializer { CatalogueViewModel(container().catalogue, container().preferences, container().routineEngine) }
    initializer { HistoryViewModel(container().history) }
    initializer { SettingsViewModel(container()) }
}

private fun <T> kotlinx.coroutines.flow.Flow<T>.stateIn(vm: ViewModel, initial: T): StateFlow<T> =
    stateIn(vm.viewModelScope, SharingStarted.WhileSubscribed(5_000), initial)

// ---------------------------------------------------------------- Analysis

sealed interface AnalysisUiState {
    data object Idle : AnalysisUiState
    data class Processing(val stage: AnalysisStage) : AnalysisUiState
    data class Rejected(val issues: List<QualityIssue>) : AnalysisUiState
    data class Completed(val result: AnalysisResult, val image: Bitmap, val saved: Boolean = false) : AnalysisUiState
    data class Failed(val message: String) : AnalysisUiState
}

/** Activity-scoped. Holds the working image in memory only, and drops it on [clear]. */
class AnalysisViewModel(
    private val app: Application,
    private val pipeline: AnalysisPipeline,
    private val history: HistoryRepository,
) : ViewModel() {

    private val _state = MutableStateFlow<AnalysisUiState>(AnalysisUiState.Idle)
    val state: StateFlow<AnalysisUiState> = _state.asStateFlow()
    private var job: Job? = null

    fun analyseBitmap(bitmap: Bitmap) = start { bitmap }

    fun analyseUri(uri: Uri) = start { withContext(Dispatchers.IO) { BitmapUtils.decodeOriented(app, uri) } }

    private fun start(load: suspend () -> Bitmap?) {
        job?.cancel()
        _state.value = AnalysisUiState.Processing(AnalysisStage.PREPARING)
        job = viewModelScope.launch {
            try {
                val source = load()
                if (source == null) {
                    _state.value = AnalysisUiState.Rejected(listOf(QualityIssue.UNSUPPORTED_IMAGE))
                    return@launch
                }
                val output = pipeline.analyse(source) { stage ->
                    if (isActive) _state.value = AnalysisUiState.Processing(stage)
                }
                if (source !== output.workingImage) source.recycle()
                _state.value = when (val outcome = output.outcome) {
                    is AnalysisOutcome.Rejected -> {
                        output.workingImage.recycle()
                        AnalysisUiState.Rejected(outcome.issues)
                    }
                    is AnalysisOutcome.Completed -> AnalysisUiState.Completed(outcome.result, output.workingImage)
                }
            } catch (e: CancellationException) {
                throw e
            } catch (e: Exception) {
                // No fabricated result on error; no sensitive details logged.
                _state.value = AnalysisUiState.Failed(
                    "The analysis couldn't run on this photo, so no result was produced. You can try another photo or use the questionnaire routine."
                )
            }
        }
    }

    fun cancel() {
        job?.cancel()
        job = null
        _state.value = AnalysisUiState.Idle
    }

    /** Drops the photo from memory. */
    fun clear() = cancel()

    fun saveSummary() {
        val current = _state.value as? AnalysisUiState.Completed ?: return
        if (current.saved) return
        viewModelScope.launch {
            history.save(current.result)
            _state.update { if (it is AnalysisUiState.Completed) it.copy(saved = true) else it }
        }
    }

    override fun onCleared() {
        job?.cancel()
    }
}

// ---------------------------------------------------------------- Home

data class HomeUiState(
    val settings: AppSettings = AppSettings(),
    val hasPreferences: Boolean = false,
    val preferences: UserPreferences = UserPreferences(),
    val routine: GeneratedRoutine? = null,
    val historyCount: Int = 0,
)

class HomeViewModel(
    settings: SettingsRepository,
    preferences: PreferencesRepository,
    history: HistoryRepository,
) : ViewModel() {
    val state: StateFlow<HomeUiState> = combine(
        settings.settings, preferences.savedPreferences, preferences.routine, history.entries,
    ) { s, p, r, h ->
        HomeUiState(s, p != null, p ?: UserPreferences(), r, h.size)
    }.stateIn(this, HomeUiState())
}

// ---------------------------------------------------------------- Preferences

class PreferencesViewModel(private val repo: PreferencesRepository) : ViewModel() {
    private val _draft = MutableStateFlow<UserPreferences?>(null)
    val draft: StateFlow<UserPreferences?> = _draft.asStateFlow()

    init {
        viewModelScope.launch { _draft.value = repo.savedPreferences.first() ?: UserPreferences() }
    }

    fun update(transform: (UserPreferences) -> UserPreferences) = _draft.update { it?.let(transform) }

    fun save(onSaved: () -> Unit) {
        val prefs = _draft.value ?: return
        viewModelScope.launch {
            repo.save(prefs)
            onSaved()
        }
    }
}

// ---------------------------------------------------------------- Routine

data class RoutineUiState(
    val routine: GeneratedRoutine? = null,
    val preferences: UserPreferences? = null,
    val ingredients: Map<String, Ingredient> = emptyMap(),
)

class RoutineViewModel(prefs: PreferencesRepository, catalogue: CatalogueRepository) : ViewModel() {
    val state: StateFlow<RoutineUiState> = combine(
        prefs.routine, prefs.savedPreferences, catalogue.ingredients,
    ) { r, p, i -> RoutineUiState(r, p, i.associateBy { it.id }) }
        .stateIn(this, RoutineUiState())
}

// ---------------------------------------------------------------- Catalogue

data class CatalogueUiState(
    val query: String = "",
    val onlyMatching: Boolean = false,
    val hasPreferences: Boolean = false,
    val ingredients: List<Ingredient> = emptyList(),
    val categories: List<ProductCategory> = emptyList(),
    val allIngredients: Map<String, Ingredient> = emptyMap(),
    val loaded: Boolean = false,
)

class CatalogueViewModel(
    catalogue: CatalogueRepository,
    prefs: PreferencesRepository,
    engine: RoutineEngine,
) : ViewModel() {
    private val query = MutableStateFlow("")
    private val onlyMatching = MutableStateFlow(false)

    val state: StateFlow<CatalogueUiState> = combine(
        catalogue.ingredients, catalogue.categories, prefs.savedPreferences, query, onlyMatching,
    ) { ingredients, categories, saved, q, only ->
        val p = saved ?: UserPreferences()
        CatalogueUiState(
            query = q,
            onlyMatching = only,
            hasPreferences = saved != null,
            ingredients = ingredients.filter { it.matches(q) },
            categories = categories.filter { c ->
                (q.isBlank() || c.name.contains(q.trim(), true) || c.description.contains(q.trim(), true)) &&
                    (!only || engine.isCompatible(c, p))
            },
            allIngredients = ingredients.associateBy { it.id },
            loaded = true,
        )
    }.stateIn(this, CatalogueUiState())

    fun setQuery(value: String) { query.value = value }
    fun setOnlyMatching(value: Boolean) { onlyMatching.value = value }
}

// ---------------------------------------------------------------- History

class HistoryViewModel(private val history: HistoryRepository) : ViewModel() {
    val entries: StateFlow<List<HistoryEntry>?> = history.entries.stateIn<List<HistoryEntry>?>(this, null)

    fun delete(id: Long) { viewModelScope.launch { history.delete(id) } }
    fun deleteAll() { viewModelScope.launch { history.deleteAll() } }
}

// ---------------------------------------------------------------- Settings & consent

class SettingsViewModel(private val container: AppContainer) : ViewModel() {
    val settings: StateFlow<AppSettings?> = container.settings.settings.stateIn<AppSettings?>(this, null)

    fun completeOnboarding(photoAllowed: Boolean, adultConfirmed: Boolean) {
        viewModelScope.launch { container.settings.completeOnboarding(photoAllowed, adultConfirmed) }
    }

    fun setPhotoAnalysis(allowed: Boolean, adultConfirmed: Boolean) {
        viewModelScope.launch { container.settings.setPhotoAnalysisAllowed(allowed, adultConfirmed) }
    }

    fun setRulesOnly(enabled: Boolean) { viewModelScope.launch { container.settings.setRulesOnly(enabled) } }
    fun setReduceMotion(enabled: Boolean) { viewModelScope.launch { container.settings.setReduceMotion(enabled) } }
    fun deleteHistory() { viewModelScope.launch { container.history.deleteAll() } }
    /** Runs in the app scope: resetting settings closes this screen, which would cancel viewModelScope. */
    fun deleteAllData() { container.appScope.launch { container.deleteAllUserData() } }
}
