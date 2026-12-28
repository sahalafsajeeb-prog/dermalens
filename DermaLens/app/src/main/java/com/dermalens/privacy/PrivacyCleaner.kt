package com.dermalens.privacy

import android.content.Context
import java.io.File

/**
 * DermaLens keeps photos in memory only. This is a safety net: it removes any image file that
 * might ever land in the app's private cache (e.g. from a future code path or a crash).
 */
object PrivacyCleaner {
    private val IMAGE_EXTENSIONS = setOf("jpg", "jpeg", "png", "webp", "heic", "heif", "tmp")

    fun purgeTemporaryImages(context: Context) {
        listOfNotNull(context.cacheDir, context.codeCacheDir).forEach { purge(it) }
    }

    private fun purge(dir: File) {
        dir.walkBottomUp()
            .filter { it.isFile && it.extension.lowercase() in IMAGE_EXTENSIONS }
            .forEach { it.delete() }
    }
}
