package com.dermalens.ui.theme

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

// Editorial palette: warm ivory surfaces, deep forest type, muted sage accents.
val Ivory = Color(0xFFFAF6EF)
val IvoryRaised = Color(0xFFFFFCF7)
val Parchment = Color(0xFFF1EBE0)
val ParchmentDeep = Color(0xFFE8E0D2)
val Forest = Color(0xFF1E3A2F)
val ForestSoft = Color(0xFF3F5A4E)
val Sage = Color(0xFF7E9A82)
val SageMist = Color(0xFFE2E9DF)
val Stone = Color(0xFFD5CCBC)
val InkMuted = Color(0xFF56635B)
val Clay = Color(0xFF8C4A3A)

private val Night = Color(0xFF131A16)
private val NightRaised = Color(0xFF1B2420)
private val NightHigh = Color(0xFF25302A)
private val Linen = Color(0xFFEDE6DA)
private val SageLight = Color(0xFFA9C2AC)
private val MossDeep = Color(0xFF2C3D33)

private val LightColors = lightColorScheme(
    primary = Forest,
    onPrimary = Ivory,
    primaryContainer = SageMist,
    onPrimaryContainer = Forest,
    secondary = ForestSoft,
    onSecondary = Ivory,
    secondaryContainer = SageMist,
    onSecondaryContainer = Forest,
    tertiary = Sage,
    onTertiary = Forest,
    background = Ivory,
    onBackground = Forest,
    surface = Ivory,
    onSurface = Forest,
    surfaceVariant = Parchment,
    onSurfaceVariant = InkMuted,
    surfaceContainerLowest = IvoryRaised,
    surfaceContainerLow = IvoryRaised,
    surfaceContainer = Parchment,
    surfaceContainerHigh = Parchment,
    surfaceContainerHighest = ParchmentDeep,
    outline = Stone,
    outlineVariant = Stone,
    error = Clay,
    onError = Ivory,
)

private val DarkColors = darkColorScheme(
    primary = SageLight,
    onPrimary = Night,
    primaryContainer = MossDeep,
    onPrimaryContainer = Linen,
    secondary = SageLight,
    onSecondary = Night,
    secondaryContainer = MossDeep,
    onSecondaryContainer = Linen,
    tertiary = SageLight,
    background = Night,
    onBackground = Linen,
    surface = Night,
    onSurface = Linen,
    surfaceVariant = NightRaised,
    onSurfaceVariant = Color(0xFFBFC8C0),
    surfaceContainerLowest = Night,
    surfaceContainerLow = NightRaised,
    surfaceContainer = NightRaised,
    surfaceContainerHigh = NightHigh,
    surfaceContainerHighest = NightHigh,
    outline = Color(0xFF4A5750),
    outlineVariant = Color(0xFF3A4640),
    error = Color(0xFFE3A08F),
    onError = Night,
)

private val Serif = FontFamily.Serif
private val Sans = FontFamily.SansSerif

private val DermaTypography = Typography(
    displaySmall = TextStyle(fontFamily = Serif, fontWeight = FontWeight.Normal, fontSize = 38.sp, lineHeight = 44.sp, letterSpacing = (-0.5).sp),
    headlineMedium = TextStyle(fontFamily = Serif, fontWeight = FontWeight.Normal, fontSize = 30.sp, lineHeight = 36.sp, letterSpacing = (-0.3).sp),
    headlineSmall = TextStyle(fontFamily = Serif, fontWeight = FontWeight.Normal, fontSize = 24.sp, lineHeight = 30.sp),
    titleLarge = TextStyle(fontFamily = Serif, fontWeight = FontWeight.Normal, fontSize = 21.sp, lineHeight = 28.sp),
    titleMedium = TextStyle(fontFamily = Sans, fontWeight = FontWeight.SemiBold, fontSize = 16.sp, lineHeight = 22.sp),
    titleSmall = TextStyle(fontFamily = Sans, fontWeight = FontWeight.SemiBold, fontSize = 14.sp, lineHeight = 20.sp),
    bodyLarge = TextStyle(fontFamily = Sans, fontSize = 16.sp, lineHeight = 24.sp),
    bodyMedium = TextStyle(fontFamily = Sans, fontSize = 14.sp, lineHeight = 21.sp),
    bodySmall = TextStyle(fontFamily = Sans, fontSize = 12.sp, lineHeight = 17.sp),
    labelLarge = TextStyle(fontFamily = Sans, fontWeight = FontWeight.Medium, fontSize = 15.sp, lineHeight = 20.sp, letterSpacing = 0.2.sp),
    labelMedium = TextStyle(fontFamily = Sans, fontWeight = FontWeight.Medium, fontSize = 12.sp, lineHeight = 16.sp, letterSpacing = 0.3.sp),
    labelSmall = TextStyle(fontFamily = Sans, fontWeight = FontWeight.SemiBold, fontSize = 11.sp, lineHeight = 16.sp, letterSpacing = 1.4.sp),
)

@Composable
fun DermaLensTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        typography = DermaTypography,
        content = content,
    )
}

/** True when the user (in app or system settings) asked for reduced motion. */
val LocalReduceMotion = staticCompositionLocalOf { false }

/** Functional transition spec: 220 ms ease, or instant when motion is reduced. */
@Composable
fun <T> motionSpec(): FiniteAnimationSpec<T> =
    if (LocalReduceMotion.current) snap() else tween(durationMillis = 220, easing = FastOutSlowInEasing)
