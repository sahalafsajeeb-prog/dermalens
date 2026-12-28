package com.dermalens

import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.dermalens.data.repository.AppSettings
import com.dermalens.ui.AnalysisViewModel
import com.dermalens.ui.AppViewModelFactory
import com.dermalens.ui.navigation.DermaLensRoot
import com.dermalens.ui.navigation.Routes
import com.dermalens.ui.theme.DermaLensTheme
import com.dermalens.ui.theme.LocalReduceMotion

class MainActivity : ComponentActivity() {

    private val analysisVm: AnalysisViewModel by viewModels { AppViewModelFactory }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val container = (application as DermaLensApp).container

        setContent {
            val settings: AppSettings? by container.settings.settings.collectAsStateWithLifecycle<AppSettings?>(initialValue = null)
            val systemAnimationsOff = remember {
                Settings.Global.getFloat(contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
            }
            DermaLensTheme {
                CompositionLocalProvider(LocalReduceMotion provides (systemAnimationsOff || settings?.reduceMotion == true)) {
                    val current = settings
                    if (current == null) {
                        Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background))
                    } else {
                        DermaLensRoot(
                            startDestination = if (current.onboardingComplete) Routes.HOME else Routes.ONBOARDING,
                            analysisVm = analysisVm,
                        )
                    }
                }
            }
        }
    }
}
