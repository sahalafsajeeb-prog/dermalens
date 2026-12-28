package com.dermalens

import android.content.Context
import com.dermalens.camera.MlKitFaceLocator
import com.dermalens.data.repository.CatalogueRepository
import com.dermalens.data.repository.HistoryRepository
import com.dermalens.data.repository.PreferencesRepository
import com.dermalens.data.repository.SettingsRepository
import com.dermalens.data.repository.settingsDataStore
import com.dermalens.data.room.DermaLensDatabase
import com.dermalens.domain.analysis.AnalysisPipeline
import com.dermalens.domain.recommendations.RoutineEngine
import com.dermalens.privacy.PrivacyCleaner
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob

/** Manual dependency container; small enough that a DI framework isn't justified. */
class AppContainer(context: Context) {
    private val appContext = context.applicationContext

    val appScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val database = DermaLensDatabase.create(appContext)

    val settings = SettingsRepository(appContext.settingsDataStore)
    val catalogue = CatalogueRepository(appContext, database.catalogueDao())
    val routineEngine = RoutineEngine()
    val preferences = PreferencesRepository(
        database.preferenceDao(), database.routineDao(), catalogue, routineEngine,
    )
    val history = HistoryRepository(database.summaryDao())
    val analysisPipeline = AnalysisPipeline(MlKitFaceLocator())

    /** Delete-all control: history, answers, routine and settings (consent is asked again). */
    suspend fun deleteAllUserData() {
        history.deleteAll()
        preferences.deleteAll()
        settings.resetAll()
        PrivacyCleaner.purgeTemporaryImages(appContext)
    }
}
