package com.dermalens.ui.navigation

import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.dermalens.ui.AnalysisUiState
import com.dermalens.ui.AnalysisViewModel
import com.dermalens.ui.AppViewModelFactory
import com.dermalens.ui.SettingsViewModel
import com.dermalens.ui.capture.CaptureScreen
import com.dermalens.ui.catalogue.CatalogueScreen
import com.dermalens.ui.components.DisclaimerDialog
import com.dermalens.ui.components.DisclaimerStrip
import com.dermalens.ui.history.HistoryScreen
import com.dermalens.ui.home.HomeScreen
import com.dermalens.ui.onboarding.ConsentScreen
import com.dermalens.ui.results.ProcessingScreen
import com.dermalens.ui.results.ResultsScreen
import com.dermalens.ui.routine.PreferencesScreen
import com.dermalens.ui.routine.RoutineScreen
import com.dermalens.ui.settings.SettingsScreen
import com.dermalens.ui.theme.LocalReduceMotion

object Routes {
    const val ONBOARDING = "onboarding"
    const val HOME = "home"
    const val CAPTURE = "capture"
    const val PROCESSING = "processing"
    const val RESULTS = "results"
    const val PREFERENCES = "preferences"
    const val ROUTINE = "routine"
    const val CATALOGUE = "catalogue"
    const val HISTORY = "history"
    const val SETTINGS = "settings"
}

private data class TopLevel(val route: String, val label: String, val icon: ImageVector)

private val TOP_LEVEL = listOf(
    TopLevel(Routes.HOME, "Home", Icons.Filled.Home),
    TopLevel(Routes.ROUTINE, "Routine", Icons.AutoMirrored.Filled.List),
    TopLevel(Routes.CATALOGUE, "Ingredients", Icons.Filled.Search),
    TopLevel(Routes.HISTORY, "History", Icons.Filled.DateRange),
)
private val TOP_LEVEL_ROUTES = TOP_LEVEL.map { it.route }.toSet()

private fun NavHostController.navigateTopLevel(route: String) = navigate(route) {
    popUpTo(graph.findStartDestination().id) { saveState = true }
    launchSingleTop = true
    restoreState = true
}

/**
 * App shell. The start destination switches between consent and home; changing it (after
 * consent, or after "delete all data") rebuilds the graph and resets the back stack.
 */
@Composable
fun DermaLensRoot(startDestination: String, analysisVm: AnalysisViewModel) {
    val nav = rememberNavController()
    val backStack by nav.currentBackStackEntryAsState()
    val route = backStack?.destination?.route
    var showNotice by remember { mutableStateOf(false) }
    val reduceMotion = LocalReduceMotion.current
    val isTopLevel = route in TOP_LEVEL_ROUTES

    // Privacy: once the result screen has left the back stack, drop the photo from memory.
    LaunchedEffect(backStack) {
        val s = analysisVm.state.value
        if (s is AnalysisUiState.Completed || s is AnalysisUiState.Rejected || s is AnalysisUiState.Failed) {
            val stillShown = listOf(Routes.RESULTS, Routes.PROCESSING).any { r ->
                runCatching { nav.getBackStackEntry(r) }.isSuccess
            }
            if (!stillShown) analysisVm.clear()
        }
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        bottomBar = {
            if (route != null && route != Routes.ONBOARDING) {
                Column {
                    DisclaimerStrip(
                        onClick = { showNotice = true },
                        modifier = if (isTopLevel) Modifier else Modifier.navigationBarsPadding(),
                    )
                    if (isTopLevel) {
                        NavigationBar(containerColor = MaterialTheme.colorScheme.surfaceContainer) {
                            TOP_LEVEL.forEach { item ->
                                NavigationBarItem(
                                    selected = route == item.route,
                                    onClick = { nav.navigateTopLevel(item.route) },
                                    icon = { Icon(item.icon, contentDescription = null) },
                                    label = { Text(item.label) },
                                    colors = NavigationBarItemDefaults.colors(
                                        indicatorColor = MaterialTheme.colorScheme.primaryContainer,
                                    ),
                                )
                            }
                        }
                    }
                }
            }
        },
    ) { padding ->
        NavHost(
            navController = nav,
            startDestination = startDestination,
            modifier = Modifier.padding(padding),
            enterTransition = { if (reduceMotion) EnterTransition.None else fadeIn(tween(220)) },
            exitTransition = { if (reduceMotion) ExitTransition.None else fadeOut(tween(180)) },
            popEnterTransition = { if (reduceMotion) EnterTransition.None else fadeIn(tween(220)) },
            popExitTransition = { if (reduceMotion) ExitTransition.None else fadeOut(tween(180)) },
        ) {
            composable(Routes.ONBOARDING) {
                val settingsVm: SettingsViewModel = viewModel(factory = AppViewModelFactory)
                ConsentScreen(
                    onAccept = { adult -> settingsVm.completeOnboarding(photoAllowed = true, adultConfirmed = adult) },
                    onContinueWithoutPhotos = { settingsVm.completeOnboarding(photoAllowed = false, adultConfirmed = false) },
                )
            }
            composable(Routes.HOME) {
                HomeScreen(
                    onScan = { nav.navigate(Routes.CAPTURE) },
                    onOpenRoutine = { nav.navigateTopLevel(Routes.ROUTINE) },
                    onOpenHistory = { nav.navigateTopLevel(Routes.HISTORY) },
                    onOpenSettings = { nav.navigate(Routes.SETTINGS) },
                    onEditPreferences = { nav.navigate(Routes.PREFERENCES) },
                )
            }
            composable(Routes.CAPTURE) {
                CaptureScreen(
                    onBack = { nav.popBackStack() },
                    onCaptured = { bitmap ->
                        analysisVm.analyseBitmap(bitmap)
                        nav.navigate(Routes.PROCESSING) { launchSingleTop = true }
                    },
                    onPicked = { uri ->
                        analysisVm.analyseUri(uri)
                        nav.navigate(Routes.PROCESSING) { launchSingleTop = true }
                    },
                )
            }
            composable(Routes.PROCESSING) {
                ProcessingScreen(
                    vm = analysisVm,
                    onFinished = {
                        nav.navigate(Routes.RESULTS) {
                            popUpTo(Routes.PROCESSING) { inclusive = true }
                            launchSingleTop = true
                        }
                    },
                    onCancelled = { nav.popBackStack(Routes.PROCESSING, inclusive = true) },
                )
            }
            composable(Routes.RESULTS) {
                ResultsScreen(
                    vm = analysisVm,
                    onRetake = {
                        nav.navigate(Routes.CAPTURE) {
                            popUpTo(Routes.HOME)
                            launchSingleTop = true
                        }
                    },
                    onOpenRoutine = { nav.navigate(Routes.ROUTINE) },
                    onDone = { nav.popBackStack(Routes.HOME, inclusive = false) },
                )
            }
            composable(Routes.PREFERENCES) {
                PreferencesScreen(
                    onBack = { nav.popBackStack() },
                    onSaved = {
                        nav.popBackStack()
                        nav.navigateTopLevel(Routes.ROUTINE)
                    },
                )
            }
            composable(Routes.ROUTINE) {
                RoutineScreen(onEditPreferences = { nav.navigate(Routes.PREFERENCES) })
            }
            composable(Routes.CATALOGUE) { CatalogueScreen() }
            composable(Routes.HISTORY) { HistoryScreen() }
            composable(Routes.SETTINGS) {
                SettingsScreen(
                    onBack = { nav.popBackStack() },
                    onEditPreferences = { nav.navigate(Routes.PREFERENCES) },
                    onAllDataDeleted = { analysisVm.clear() },
                )
            }
        }
    }

    if (showNotice) DisclaimerDialog(onDismiss = { showNotice = false })
}
