package com.dermalens.camera

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Matrix
import android.net.Uri
import androidx.camera.core.ImageProxy
import androidx.exifinterface.media.ExifInterface
import kotlin.math.max
import kotlin.math.roundToInt

/** In-memory image helpers. Nothing here writes to disk. */
object BitmapUtils {

    /** Decodes a picked image, downsampled, with EXIF orientation applied. Null if unsupported. */
    fun decodeOriented(context: Context, uri: Uri, maxSide: Int = 2048): Bitmap? = runCatching {
        val resolver = context.contentResolver
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return@runCatching null

        var sample = 1
        while (max(bounds.outWidth, bounds.outHeight) / (sample * 2) >= maxSide) sample *= 2
        val options = BitmapFactory.Options().apply {
            inSampleSize = sample
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        val decoded = resolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, options) }
            ?: return@runCatching null

        val orientation = resolver.openInputStream(uri)?.use {
            ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)
        } ?: ExifInterface.ORIENTATION_NORMAL
        applyExifOrientation(decoded, orientation)
    }.getOrNull()

    fun applyExifOrientation(src: Bitmap, orientation: Int): Bitmap {
        val m = Matrix()
        when (orientation) {
            ExifInterface.ORIENTATION_ROTATE_90 -> m.postRotate(90f)
            ExifInterface.ORIENTATION_ROTATE_180 -> m.postRotate(180f)
            ExifInterface.ORIENTATION_ROTATE_270 -> m.postRotate(270f)
            ExifInterface.ORIENTATION_FLIP_HORIZONTAL -> m.postScale(-1f, 1f)
            ExifInterface.ORIENTATION_FLIP_VERTICAL -> m.postScale(1f, -1f)
            ExifInterface.ORIENTATION_TRANSPOSE -> { m.postRotate(90f); m.postScale(-1f, 1f) }
            ExifInterface.ORIENTATION_TRANSVERSE -> { m.postRotate(-90f); m.postScale(-1f, 1f) }
            else -> return src
        }
        return transform(src, m)
    }

    /** Converts a CameraX capture to an upright bitmap; front-camera shots are mirrored to match the preview. */
    fun fromImageProxy(image: ImageProxy, mirror: Boolean): Bitmap {
        val bitmap = image.toBitmap()
        val m = Matrix()
        val rotation = image.imageInfo.rotationDegrees
        if (rotation != 0) m.postRotate(rotation.toFloat())
        if (mirror) m.postScale(-1f, 1f)
        return if (m.isIdentity) bitmap else transform(bitmap, m)
    }

    fun scaleToMaxSide(src: Bitmap, maxSide: Int): Bitmap {
        val argb = if (src.config == Bitmap.Config.ARGB_8888) src else src.copy(Bitmap.Config.ARGB_8888, false)
        val longest = max(argb.width, argb.height)
        if (longest <= maxSide) return argb
        val scale = maxSide.toFloat() / longest
        return Bitmap.createScaledBitmap(
            argb,
            (argb.width * scale).roundToInt().coerceAtLeast(1),
            (argb.height * scale).roundToInt().coerceAtLeast(1),
            true,
        )
    }

    private fun transform(src: Bitmap, m: Matrix): Bitmap {
        val out = Bitmap.createBitmap(src, 0, 0, src.width, src.height, m, true)
        if (out !== src) src.recycle()
        return out
    }
}
