package com.dermalens.ui.capture

import android.Manifest
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.SystemClock
import android.provider.Settings
import android.util.Size
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageCapture
import androidx.camera.core.ImageCaptureException
import androidx.camera.core.ImageProxy
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.view.CameraController
import androidx.camera.view.LifecycleCameraController
import androidx.camera.view.PreviewView
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size as GeoSize
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.dermalens.camera.BitmapUtils
import com.dermalens.ui.components.Eyebrow
import com.dermalens.ui.components.PrimaryButton
import com.dermalens.ui.components.ScreenHeader
import com.dermalens.ui.components.SecondaryButton
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

@Composable
fun CaptureScreen(
    onBack: () -> Unit,
    onCaptured: (Bitmap) -> Unit,
    onPicked: (Uri) -> Unit,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    var hasPermission by remember { mutableStateOf(context.hasCameraPermission()) }
    var askedOnce by rememberSaveable { mutableStateOf(false) }

    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        hasPermission = granted
        askedOnce = true
    }
    // Android photo picker: no storage permission needed. Cancelling simply returns null (TC-01).
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) onPicked(uri)
    }
    val pickFromGallery = {
        picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
    }

    // Re-check on resume, e.g. after the user changes the permission in system settings.
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_RESUME) hasPermission = context.hasCameraPermission()
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
    }

    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
        ScreenHeader("Take a photo", onBack = onBack, eyebrow = "Front camera · stays on this phone")
        Column(Modifier.padding(horizontal = 24.dp)) {
            if (hasPermission) {
                CameraSection(onCaptured = onCaptured, onGallery = pickFromGallery)
            } else {
                PermissionSection(
                    askedOnce = askedOnce,
                    onRequest = { permissionLauncher.launch(Manifest.permission.CAMERA) },
                    onGallery = pickFromGallery,
                )
            }
        }
    }
}

private fun Context.hasCameraPermission() =
    ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED

@Composable
private fun PermissionSection(askedOnce: Boolean, onRequest: () -> Unit, onGallery: () -> Unit) {
    val context = LocalContext.current
    val permanentlyDenied = askedOnce && (context as? Activity)?.let {
        !ActivityCompat.shouldShowRequestPermissionRationale(it, Manifest.permission.CAMERA)
    } == true

    Spacer(Modifier.height(16.dp))
    Text(
        "DermaLens uses the camera only while this screen is open. Frames are analysed in memory and nothing is recorded or uploaded.",
        style = MaterialTheme.typography.bodyLarge,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    Spacer(Modifier.height(24.dp))
    if (permanentlyDenied) {
        Text(
            "Camera access is turned off for DermaLens. You can turn it on in system settings, or choose a photo instead.",
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onBackground,
        )
        Spacer(Modifier.height(12.dp))
        SecondaryButton("Open app settings", onClick = {
            context.startActivity(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null))
            )
        })
    } else {
        PrimaryButton("Allow camera", onClick = onRequest)
    }
    Spacer(Modifier.height(12.dp))
    SecondaryButton("Choose a photo instead", onClick = onGallery)
    Spacer(Modifier.height(24.dp))
}

private enum class Lighting(val message: String) {
    DARK("It looks dark. Face a window or a soft lamp."),
    BRIGHT("It looks very bright. Step out of direct light and turn off the flash."),
    OK("Lighting looks usable. Keep it even on both sides of your face."),
}

@Composable
private fun CameraSection(onCaptured: (Bitmap) -> Unit, onGallery: () -> Unit) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val latestOnCaptured by rememberUpdatedState(onCaptured)
    val mainExecutor = remember { ContextCompat.getMainExecutor(context) }
    val worker: ExecutorService = remember { Executors.newSingleThreadExecutor() }

    var lighting by remember { mutableStateOf<Lighting?>(null) }
    var wantFront by rememberSaveable { mutableStateOf(true) }
    var isFront by remember { mutableStateOf(true) }
    var noCamera by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    val controller = remember {
        LifecycleCameraController(context).apply {
            setEnabledUseCases(CameraController.IMAGE_CAPTURE or CameraController.IMAGE_ANALYSIS)
            setImageCaptureResolutionSelector(
                ResolutionSelector.Builder()
                    .setResolutionStrategy(
                        ResolutionStrategy(Size(1920, 1440), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)
                    ).build()
            )
            setImageAnalysisResolutionSelector(
                ResolutionSelector.Builder()
                    .setResolutionStrategy(
                        ResolutionStrategy(Size(640, 480), ResolutionStrategy.FALLBACK_RULE_CLOSEST_LOWER_THEN_HIGHER)
                    ).build()
            )
            setImageAnalysisBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
        }
    }

    // Declared first so it is disposed last, after the camera has stopped using the executor.
    DisposableEffect(Unit) { onDispose { worker.shutdown() } }

    DisposableEffect(lifecycleOwner) {
        var last = 0L
        controller.setImageAnalysisAnalyzer(worker) { proxy ->
            val now = SystemClock.elapsedRealtime()
            if (now - last >= 400) {
                last = now
                val mean = meanCentreLuma(proxy)
                val result = when {
                    mean < 55 -> Lighting.DARK
                    mean > 205 -> Lighting.BRIGHT
                    else -> Lighting.OK
                }
                mainExecutor.execute { lighting = result }
            }
            proxy.close()
        }
        controller.bindToLifecycle(lifecycleOwner)
        onDispose {
            controller.clearImageAnalysisAnalyzer()
            controller.unbind()
        }
    }

    LaunchedEffect(wantFront) {
        controller.initializationFuture.addListener({
            val desired = if (wantFront) CameraSelector.DEFAULT_FRONT_CAMERA else CameraSelector.DEFAULT_BACK_CAMERA
            val other = if (wantFront) CameraSelector.DEFAULT_BACK_CAMERA else CameraSelector.DEFAULT_FRONT_CAMERA
            val chosen = runCatching {
                when {
                    controller.hasCamera(desired) -> desired
                    controller.hasCamera(other) -> other
                    else -> null
                }
            }.getOrNull()
            if (chosen == null) {
                noCamera = true
            } else {
                controller.cameraSelector = chosen
                isFront = chosen == CameraSelector.DEFAULT_FRONT_CAMERA
            }
        }, mainExecutor)
    }

    Spacer(Modifier.height(8.dp))
    if (noCamera) {
        Text("No camera was found on this device. You can choose a photo instead.", style = MaterialTheme.typography.bodyLarge)
        Spacer(Modifier.height(16.dp))
        PrimaryButton("Choose a photo", onClick = onGallery)
        return
    }

    Box(
        Modifier
            .fillMaxWidth()
            .aspectRatio(3f / 4f)
            .clip(RoundedCornerShape(20.dp))
            .background(Color(0xFF101512))
            .semantics { contentDescription = "Camera preview with an oval guide for your face" },
    ) {
        AndroidView(
            factory = { ctx ->
                PreviewView(ctx).apply {
                    scaleType = PreviewView.ScaleType.FILL_CENTER
                    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
                    this.controller = controller
                }
            },
            modifier = Modifier.fillMaxSize(),
        )
        FaceGuide(Modifier.fillMaxSize())
    }

    Spacer(Modifier.height(16.dp))
    Text(
        lighting?.message ?: "Checking the light…",
        style = MaterialTheme.typography.bodyLarge,
        color = MaterialTheme.colorScheme.onBackground,
        textAlign = TextAlign.Center,
        modifier = Modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite },
    )
    error?.let {
        Spacer(Modifier.height(8.dp))
        Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.error, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
    }

    Spacer(Modifier.height(16.dp))
    Row(
        Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        OutlinedButton(onClick = onGallery, shape = RoundedCornerShape(14.dp), modifier = Modifier.widthIn(min = 96.dp).height(52.dp)) {
            Text("Gallery")
        }
        FilledIconButton(
            onClick = {
                if (busy) return@FilledIconButton
                busy = true
                error = null
                val mirror = isFront
                controller.takePicture(worker, object : ImageCapture.OnImageCapturedCallback() {
                    override fun onCaptureSuccess(image: ImageProxy) {
                        val bitmap = runCatching { image.use { BitmapUtils.fromImageProxy(it, mirror) } }.getOrNull()
                        mainExecutor.execute {
                            busy = false
                            if (bitmap != null) latestOnCaptured(bitmap) else error = "That photo couldn't be read. Please try again."
                        }
                    }

                    override fun onError(exception: ImageCaptureException) {
                        mainExecutor.execute {
                            busy = false
                            error = "Couldn't take a photo. Please try again."
                        }
                    }
                })
            },
            enabled = !busy,
            shape = CircleShape,
            colors = IconButtonDefaults.filledIconButtonColors(containerColor = MaterialTheme.colorScheme.primary),
            modifier = Modifier
                .size(76.dp)
                .border(4.dp, MaterialTheme.colorScheme.primaryContainer, CircleShape)
                .semantics { contentDescription = "Take photo" },
        ) {}
        IconButton(onClick = { wantFront = !wantFront }, modifier = Modifier.size(52.dp)) {
            Icon(Icons.Filled.Refresh, contentDescription = "Switch between front and back camera")
        }
    }

    Spacer(Modifier.height(24.dp))
    Eyebrow("For a usable photo")
    Text(
        "Face soft daylight · remove glasses · pull hair back · neutral expression · hold the phone at eye level. Make-up and filters change results.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )
    Spacer(Modifier.height(24.dp))
}

/** Neutral alignment oval. Static: no scanning animation. */
@Composable
private fun FaceGuide(modifier: Modifier = Modifier) {
    Canvas(modifier) {
        val w = size.width * 0.62f
        val h = size.height * 0.64f
        drawOval(
            color = Color(0xCCFAF6EF),
            topLeft = Offset((size.width - w) / 2f, (size.height - h) / 2f - size.height * 0.02f),
            size = GeoSize(w, h),
            style = Stroke(width = 2.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(14f, 10f))),
        )
    }
}

/** Mean of the Y (luma) plane over the central area, sampled sparsely. */
private fun meanCentreLuma(image: ImageProxy): Double {
    val plane = image.planes[0]
    val buffer = plane.buffer
    val rowStride = plane.rowStride
    val pixelStride = plane.pixelStride
    var sum = 0L
    var n = 0
    for (y in image.height / 4 until image.height * 3 / 4 step 8) {
        for (x in image.width / 4 until image.width * 3 / 4 step 8) {
            val index = y * rowStride + x * pixelStride
            if (index < buffer.limit()) {
                sum += buffer.get(index).toInt() and 0xFF
                n++
            }
        }
    }
    return if (n == 0) 0.0 else sum.toDouble() / n
}
