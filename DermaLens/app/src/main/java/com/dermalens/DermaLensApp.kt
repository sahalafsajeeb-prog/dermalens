package com.dermalens

import android.app.Application
import com.dermalens.privacy.PrivacyCleaner
import kotlinx.coroutines.launch

class DermaLensApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
        container.appScope.launch {
            PrivacyCleaner.purgeTemporaryImages(this@DermaLensApp)
            runCatching { container.catalogue.ensureSeeded() }
        }
    }
}
