package com.dermalens.data.repository

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import java.io.IOException

val Context.settingsDataStore: DataStore<Preferences> by preferencesDataStore(name = "settings")

data class AppSettings(
    val onboardingComplete: Boolean = false,
    /** Consent to photo analysis. False keeps the questionnaire and routine usable (FR-02). */
    val photoAnalysisAllowed: Boolean = false,
    val adultConfirmed: Boolean = false,
    /** TC-05: questionnaire-only mode, clearly labelled. */
    val rulesOnlyMode: Boolean = false,
    val reduceMotion: Boolean = false,
) {
    val canScan: Boolean get() = photoAnalysisAllowed && adultConfirmed && !rulesOnlyMode
}

class SettingsRepository(private val store: DataStore<Preferences>) {

    private object Keys {
        val ONBOARDING = booleanPreferencesKey("onboarding_complete")
        val PHOTO = booleanPreferencesKey("photo_analysis_allowed")
        val ADULT = booleanPreferencesKey("adult_confirmed")
        val RULES_ONLY = booleanPreferencesKey("rules_only_mode")
        val REDUCE_MOTION = booleanPreferencesKey("reduce_motion")
    }

    val settings: Flow<AppSettings> = store.data
        .catch { e -> if (e is IOException) emit(emptyPreferences()) else throw e }
        .map { p ->
            AppSettings(
                onboardingComplete = p[Keys.ONBOARDING] ?: false,
                photoAnalysisAllowed = p[Keys.PHOTO] ?: false,
                adultConfirmed = p[Keys.ADULT] ?: false,
                rulesOnlyMode = p[Keys.RULES_ONLY] ?: false,
                reduceMotion = p[Keys.REDUCE_MOTION] ?: false,
            )
        }

    suspend fun completeOnboarding(photoAllowed: Boolean, adultConfirmed: Boolean) {
        store.edit {
            it[Keys.ONBOARDING] = true
            it[Keys.PHOTO] = photoAllowed
            it[Keys.ADULT] = adultConfirmed
        }
    }

    /** Enabling photo analysis requires the caller to have confirmed the user is an adult. */
    suspend fun setPhotoAnalysisAllowed(allowed: Boolean, adultConfirmed: Boolean) {
        store.edit {
            it[Keys.PHOTO] = allowed && adultConfirmed
            if (adultConfirmed) it[Keys.ADULT] = true
        }
    }

    suspend fun setRulesOnly(enabled: Boolean) = store.edit { it[Keys.RULES_ONLY] = enabled }

    suspend fun setReduceMotion(enabled: Boolean) = store.edit { it[Keys.REDUCE_MOTION] = enabled }

    suspend fun resetAll() = store.edit { it.clear() }
}
