package com.resq.emergencymap.ui

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Looper
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AltRoute
import androidx.compose.material.icons.filled.ArrowUpward
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.Directions
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.Flag
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Layers
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.filled.ReportProblem
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material.icons.filled.Stop
import androidx.compose.material.icons.filled.TurnLeft
import androidx.compose.material.icons.filled.TurnRight
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Map
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.google.android.gms.location.LocationCallback
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.location.Priority
import com.google.android.gms.maps.CameraUpdateFactory
import com.google.android.gms.maps.model.CameraPosition
import com.google.android.gms.maps.model.Dash
import com.google.android.gms.maps.model.Gap
import com.google.android.gms.maps.model.LatLng
import com.google.maps.android.compose.Circle
import com.google.maps.android.compose.GoogleMap
import com.google.maps.android.compose.MapProperties
import com.google.maps.android.compose.MapType
import com.google.maps.android.compose.MapUiSettings
import com.google.maps.android.compose.Marker
import com.google.maps.android.compose.MarkerState
import com.google.maps.android.compose.Polyline
import com.google.maps.android.compose.rememberCameraPositionState
import com.resq.emergencymap.data.ActiveNavigationState
import com.resq.emergencymap.data.AlertSeverity
import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.ComputedSafeRoute
import com.resq.emergencymap.data.EmergencyContact
import com.resq.emergencymap.data.EmergencyPlace
import com.resq.emergencymap.data.FailureStateNotice
import com.resq.emergencymap.data.FailureStateSeverity
import com.resq.emergencymap.data.GeoCoordinate
import com.resq.emergencymap.data.HazardConfirmation
import com.resq.emergencymap.data.HazardReportLogic
import com.resq.emergencymap.data.HazardReportStatus
import com.resq.emergencymap.data.LocalHazardReportStore
import com.resq.emergencymap.data.LocalSosStore
import com.resq.emergencymap.data.MainAppTab
import com.resq.emergencymap.data.MapDisplayType
import com.resq.emergencymap.data.NavigationGuidanceMode
import com.resq.emergencymap.data.OfflineAlertCache
import com.resq.emergencymap.data.OfflineCacheLogic
import com.resq.emergencymap.data.OfflineEmergencyCache
import com.resq.emergencymap.data.PlaceCategory
import com.resq.emergencymap.data.PublicPendingReportPin
import com.resq.emergencymap.data.RoadHazardPlace
import com.resq.emergencymap.data.RoutePlanStatus
import com.resq.emergencymap.data.SafeAreaPlace
import com.resq.emergencymap.data.SafeRoutePlan
import com.resq.emergencymap.data.SampleAlertRepository
import com.resq.emergencymap.data.SampleMapRepository
import com.resq.emergencymap.data.ShelterPlace
import com.resq.emergencymap.data.ShelterStatus
import com.resq.emergencymap.data.SosDialerHelper
import com.resq.emergencymap.data.SosLocationSource
import com.resq.emergencymap.data.TurnInstructionType
import com.resq.emergencymap.data.ViewMode
import com.resq.emergencymap.routing.NavigationEngine
import com.resq.emergencymap.routing.SafeRouter
import com.resq.emergencymap.ui.theme.BorderOutline
import com.resq.emergencymap.ui.theme.DangerContainer
import com.resq.emergencymap.ui.theme.DangerOnContainer
import com.resq.emergencymap.ui.theme.DangerRed
import com.resq.emergencymap.ui.theme.NavyPrimary
import com.resq.emergencymap.ui.theme.SafeGreen
import com.resq.emergencymap.ui.theme.SafeGreenBg
import com.resq.emergencymap.ui.theme.SurfaceCanvas
import com.resq.emergencymap.ui.theme.TealSecondary
import com.resq.emergencymap.ui.theme.WarningAmberBg
import com.resq.emergencymap.ui.theme.WarningAmberText
import com.resq.emergencymap.voice.VoiceGuidanceManager
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EmergencyMapScreen(
    viewModel: EmergencyMapViewModel = viewModel(),
) {
    val state by viewModel.uiState.collectAsState()
    val context = LocalContext.current
    val fusedClient = remember { LocationServices.getFusedLocationProviderClient(context) }

    // Phase 4: Local SharedPreferences cache for shelters, contacts, alerts, reports & SOS demo state
    val offlineCache = remember(context) { OfflineEmergencyCache(context) }
    val offlineAlertCache = remember(context) { OfflineAlertCache(context) }
    val hazardReportStore = remember(context) { LocalHazardReportStore(context) }
    val localSosStore = remember(context) { LocalSosStore(context) }
    LaunchedEffect(offlineCache, offlineAlertCache, hazardReportStore, localSosStore) {
        viewModel.attachCache(offlineCache)
        viewModel.attachAlertCache(offlineAlertCache)
        viewModel.attachHazardReportStore(hazardReportStore)
        viewModel.attachSosStore(localSosStore)
    }

    // Phase 4: Observe device internet connectivity using Android ConnectivityManager
    DisposableEffect(context) {
        val cm = context.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        fun checkOnline(): Boolean {
            val active = cm?.activeNetwork ?: return false
            val caps = cm.getNetworkCapabilities(active) ?: return false
            return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
        }
        viewModel.setDeviceOnline(checkOnline())

        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                viewModel.setDeviceOnline(true)
            }

            override fun onLost(network: Network) {
                viewModel.setDeviceOnline(checkOnline())
            }
        }
        val request = NetworkRequest.Builder()
            .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
            .build()
        try {
            cm?.registerNetworkCallback(request, callback)
        } catch (_: Exception) {
            // Fall back to initial connectivity reading
        }
        onDispose {
            try {
                cm?.unregisterNetworkCallback(callback)
            } catch (_: Exception) {
                // Ignore if already unregistered
            }
        }
    }

    // Phase 3: Android TextToSpeech manager with lifecycle-safe disposal
    val voiceGuidance = remember(context) { VoiceGuidanceManager(context) }
    DisposableEffect(voiceGuidance) {
        onDispose {
            voiceGuidance.shutdown()
        }
    }

    // Speak new directions, reroute announcements, or repeated steps aloud in English or Kannada
    LaunchedEffect(state.navigation?.speakSequence, state.navigation?.isActive, state.language) {
        val nav = state.navigation
        if (nav == null || !nav.isActive) {
            voiceGuidance.stop()
        } else if (nav.lastSpokenText.isNotBlank()) {
            val langTag = if (state.language == AppLanguage.KN) "kn-IN" else "en-US"
            voiceGuidance.speak(nav.lastSpokenText, nav.isMuted, langTag)
        }
    }

    // Immediately stop speech when user toggles Mute
    LaunchedEffect(state.isVoiceMuted) {
        if (state.isVoiceMuted) {
            voiceGuidance.stop()
        }
    }

    // Smooth 250ms continuous Google Maps-style demo navigation movement loop
    val isDemoNavMoving = state.navigation?.isActive == true &&
        state.navigation?.mode == NavigationGuidanceMode.SIMULATED_DEMO &&
        state.navigation?.isPaused == false &&
        state.navigation?.hasArrived == false

    LaunchedEffect(isDemoNavMoving) {
        while (isDemoNavMoving) {
            delay(250L)
            viewModel.tickDemoNavigation(stepMeters = 18)
        }
    }

    // Continuous device location updates while active navigation runs in LIVE_GPS mode
    val isLiveGpsNavActive = state.navigation?.isActive == true &&
        state.navigation?.mode == NavigationGuidanceMode.LIVE_GPS

    @SuppressLint("MissingPermission")
    DisposableEffect(isLiveGpsNavActive) {
        if (!isLiveGpsNavActive) {
            onDispose {}
        } else {
            val request = LocationRequest.Builder(Priority.PRIORITY_HIGH_ACCURACY, 3000L)
                .setMinUpdateIntervalMillis(1500L)
                .build()
            val callback = object : LocationCallback() {
                override fun onLocationResult(result: LocationResult) {
                    val loc = result.lastLocation ?: return
                    viewModel.onLiveLocationUpdate(loc.latitude, loc.longitude)
                }
            }
            try {
                fusedClient.requestLocationUpdates(request, callback, Looper.getMainLooper())
            } catch (_: SecurityException) {
                viewModel.onLiveLocationUnavailableDuringNavigation()
            }
            onDispose {
                fusedClient.removeLocationUpdates(callback)
            }
        }
    }

    @SuppressLint("MissingPermission")
    fun fetchLastLocation(forNavigation: Boolean) {
        fusedClient.lastLocation
            .addOnSuccessListener { location ->
                if (location != null) {
                    val accuracy = if (location.hasAccuracy()) location.accuracy.roundToInt() else null
                    viewModel.onGpsLocationResolved(location.latitude, location.longitude, accuracy)
                } else {
                    viewModel.onLocationPermissionDenied(forNavigation)
                }
            }
            .addOnFailureListener {
                viewModel.onLocationPermissionDenied(forNavigation)
            }
    }

    // Location permission is requested ONLY when the user taps "My location" or "Start Navigation".
    val locationPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestMultiplePermissions(),
    ) { result ->
        val granted = result[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            result[Manifest.permission.ACCESS_COARSE_LOCATION] == true
        if (granted) {
            fetchLastLocation(forNavigation = state.pendingStartNavigation)
        } else {
            viewModel.onLocationPermissionDenied(forNavigation = state.pendingStartNavigation)
        }
    }

    fun handleStartNavigationClick() {
        val existingStart = state.startingLocation
        if (existingStart != null) {
            viewModel.startNavigationFromKnownLocation()
        } else {
            viewModel.markPendingNavigationStart()
            locationPermissionLauncher.launch(
                arrayOf(
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION,
                )
            )
        }
    }

    // Real phones open the dialer via ACTION_DIAL (never auto-calling); emulators/demo open simulated 112 screen.
    fun handleCall112Click() {
        if (SosDialerHelper.isDemoOrEmulatorDevice()) {
            viewModel.openSimulatedCall112Dialog()
        } else {
            val dialIntent = SosDialerHelper.createActionDial112Intent()
            try {
                context.startActivity(dialIntent)
            } catch (_: Exception) {
                viewModel.openSimulatedCall112Dialog()
            }
        }
    }

    fun handleOneTapSosClick() {
        voiceGuidance.stop()
        val needsGps = viewModel.triggerOneTapSos()
        if (needsGps) {
            locationPermissionLauncher.launch(
                arrayOf(
                    Manifest.permission.ACCESS_FINE_LOCATION,
                    Manifest.permission.ACCESS_COARSE_LOCATION,
                )
            )
        }
    }

    Scaffold(
        topBar = {
            Column {
                TopAppBar(
                    title = {
                        Text(
                            text = "ResQ Safe Map",
                            fontWeight = FontWeight.Bold,
                        )
                    },
                    actions = {
                        IconButton(onClick = viewModel::openResidentProfile) {
                            Icon(
                                imageVector = Icons.Default.Person,
                                contentDescription = "Resident profile and preferences",
                                tint = Color(0xFFA7F3D0),
                            )
                        }
                        TextButton(
                            onClick = viewModel::toggleLanguage,
                            colors = ButtonDefaults.textButtonColors(contentColor = Color.White),
                        ) {
                            Text(
                                text = if (state.language == AppLanguage.EN) "ಕನ್ನಡ" else "English",
                                fontWeight = FontWeight.Bold,
                            )
                        }
                        TextButton(
                            onClick = viewModel::openOfflineDirectory,
                            colors = ButtonDefaults.textButtonColors(
                                contentColor = if (!state.effectiveOnline || state.shelterFreshness.isStale) {
                                    Color(0xFFFDE68A)
                                } else {
                                    Color(0xFFA7F3D0)
                                },
                            ),
                        ) {
                            Icon(
                                imageVector = if (!state.effectiveOnline) Icons.Default.CloudOff else Icons.Default.Phone,
                                contentDescription = null,
                                modifier = Modifier.size(18.dp),
                            )
                            Spacer(Modifier.width(4.dp))
                            Text(
                                text = when {
                                    !state.effectiveOnline -> "Offline"
                                    state.shelterFreshness.isStale -> "Saved (Old)"
                                    else -> "Saved"
                                },
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = NavyPrimary,
                        titleContentColor = Color.White,
                    ),
                )
                // Persistent DEMO DATA label + saved freshness summary
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(WarningAmberBg)
                        .padding(horizontal = 16.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(
                        imageVector = Icons.Default.Warning,
                        contentDescription = null,
                        tint = WarningAmberText,
                        modifier = Modifier.size(18.dp),
                    )
                    Text(
                        text = "DEMO DATA — practice map, not live emergency info · Saved ${state.shelterFreshness.relativeAgeLabel}",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = WarningAmberText,
                    )
                }

                // Phase 4: Plain-language offline / stale-data warning bar
                if (!state.effectiveOnline || state.shelterFreshness.isStale) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(if (!state.effectiveOnline) DangerContainer else Color(0xFFFFF7ED))
                            .padding(horizontal = 16.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (!state.effectiveOnline) {
                                    "No internet — saved shelter details & contacts remain available."
                                } else {
                                    "Saved shelter list may be old (${state.shelterFreshness.relativeAgeLabel})."
                                },
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold,
                                color = if (!state.effectiveOnline) DangerOnContainer else WarningAmberText,
                            )
                            Text(
                                text = "Live Google map tiles may still need internet.",
                                style = MaterialTheme.typography.labelSmall,
                                color = if (!state.effectiveOnline) DangerOnContainer else WarningAmberText,
                            )
                        }
                        TextButton(onClick = viewModel::openOfflineDirectory) {
                            Text("Open saved", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        },
        bottomBar = {
            if (state.navigation?.isActive != true) {
                NavigationBar(containerColor = Color.White) {
                    NavigationBarItem(
                        selected = state.activeTab == MainAppTab.HOME && !state.showResidentProfileDialog,
                        onClick = {
                            voiceGuidance.stop()
                            viewModel.dismissResidentProfile()
                            viewModel.selectMainTab(MainAppTab.HOME)
                        },
                        icon = { Icon(Icons.Default.Home, contentDescription = null) },
                        label = { Text(if (state.language == AppLanguage.KN) "ಮುಖಪುಟ" else "Home") },
                    )
                    NavigationBarItem(
                        selected = state.activeTab == MainAppTab.MAP && !state.showResidentProfileDialog,
                        onClick = {
                            voiceGuidance.stop()
                            viewModel.dismissResidentProfile()
                            viewModel.selectMainTab(MainAppTab.MAP)
                        },
                        icon = { Icon(Icons.Default.Map, contentDescription = null) },
                        label = { Text(if (state.language == AppLanguage.KN) "ನಕ್ಷೆ" else "Map") },
                    )
                    NavigationBarItem(
                        selected = state.activeTab == MainAppTab.ALERTS && !state.showResidentProfileDialog,
                        onClick = {
                            viewModel.dismissResidentProfile()
                            viewModel.selectMainTab(MainAppTab.ALERTS)
                        },
                        icon = { Icon(Icons.Default.Notifications, contentDescription = null) },
                        label = {
                            val base = if (state.language == AppLanguage.KN) "ಎಚ್ಚರಿಕೆ" else "Alerts"
                            Text(if (state.unreadAlertsCount > 0) "$base (${state.unreadAlertsCount})" else base)
                        },
                    )
                    NavigationBarItem(
                        selected = state.activeTab == MainAppTab.SOS && !state.showResidentProfileDialog,
                        onClick = {
                            voiceGuidance.stop()
                            viewModel.dismissResidentProfile()
                            viewModel.selectMainTab(MainAppTab.SOS)
                        },
                        icon = {
                            Icon(
                                Icons.Default.Warning,
                                contentDescription = null,
                                tint = DangerRed,
                            )
                        },
                        label = {
                            Text(
                                text = if (state.activeResidentSos != null) "SOS!" else "SOS",
                                color = DangerRed,
                                fontWeight = FontWeight.ExtraBold,
                            )
                        },
                    )
                    NavigationBarItem(
                        selected = state.showResidentProfileDialog,
                        onClick = {
                            voiceGuidance.stop()
                            viewModel.openResidentProfile()
                        },
                        icon = { Icon(Icons.Default.Person, contentDescription = null) },
                        label = { Text(if (state.language == AppLanguage.KN) "ಪ್ರೊಫೈಲ್" else "Profile") },
                    )
                }
            }
        },
        containerColor = SurfaceCanvas,
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding),
        ) {
            if (state.activeTab == MainAppTab.HOME && state.navigation?.isActive != true) {
                ResidentHomeSection(
                    language = state.language,
                    areas = SampleAlertRepository.villageAreas,
                    areaSelection = state.areaSelection,
                    alerts = state.alerts,
                    alertFreshness = state.alertFreshness,
                    shelterFreshness = state.shelterFreshness,
                    isOnline = state.effectiveOnline,
                    locationPermissionDenied = state.locationPermissionDenied,
                    places = state.effectivePlaces,
                    intersections = SampleMapRepository.intersections,
                    roads = SampleMapRepository.roadSegments,
                    savedReportsCount = state.residentOwnReports.size,
                    activeSos = state.activeResidentSos,
                    trustedContactsCount = state.cachedContacts.contacts.count { it.isTrustedSosContact },
                    onOpenVillagePicker = viewModel::openVillagePicker,
                    onOpenAlertDetails = viewModel::openAlertDetailFromHome,
                    onOpenAlertOnMap = { alert ->
                        voiceGuidance.stop()
                        viewModel.openAlertAffectedAreaOnMap(alert)
                    },
                    onOpenAlertsInbox = { viewModel.selectMainTab(MainAppTab.ALERTS) },
                    onRefreshAlerts = viewModel::refreshSavedAlerts,
                    onTriggerOneTapSos = ::handleOneTapSosClick,
                    onOpenSosScreen = {
                        voiceGuidance.stop()
                        viewModel.selectMainTab(MainAppTab.SOS)
                    },
                    onCall112Click = ::handleCall112Click,
                    onOpenEmergencyMap = {
                        voiceGuidance.stop()
                        viewModel.selectMainTab(MainAppTab.MAP)
                    },
                    onOpenReportHazard = viewModel::openReportHazard,
                    onFindSafestShelter = viewModel::findSafestOpenShelter,
                    onOpenMyReports = {
                        voiceGuidance.stop()
                        viewModel.selectMainTab(MainAppTab.MY_REPORTS)
                    },
                    onOpenOfflineDirectory = viewModel::openOfflineDirectory,
                    onOpenResidentProfile = viewModel::openResidentProfile,
                )
                return@Column
            }

            if (state.activeTab == MainAppTab.ALERTS && state.navigation?.isActive != true) {
                EmergencyAlertsSection(
                    language = state.language,
                    alerts = state.filteredAlerts,
                    readAlertIds = state.readAlertIds,
                    selectedAlert = state.selectedAlert,
                    areas = SampleAlertRepository.villageAreas,
                    areaSelection = state.areaSelection,
                    filterMode = state.alertFilterMode,
                    freshness = state.alertFreshness,
                    isOnline = state.effectiveOnline,
                    isVoiceMuted = state.isVoiceMuted,
                    isKannadaVoiceAvailable = voiceGuidance.isKannadaVoiceAvailable,
                    simulateOffline = state.simulateOffline,
                    simulateStale = state.simulateStaleCache,
                    onSelectFilter = viewModel::selectAlertFilter,
                    onOpenVillagePicker = viewModel::openVillagePicker,
                    onSelectAlert = viewModel::openAlertDetail,
                    onBackFromDetail = {
                        voiceGuidance.stop()
                        viewModel.closeAlertDetail()
                    },
                    onSpeakAlert = { alert ->
                        val langTag = if (state.language == AppLanguage.KN) "kn-IN" else "en-US"
                        voiceGuidance.speak(alert.copyFor(state.language).spokenScript, false, langTag)
                    },
                    onStopSpeaking = voiceGuidance::stop,
                    onToggleMute = viewModel::toggleMute,
                    onRefreshAlerts = viewModel::refreshSavedAlerts,
                    onSimulateIncomingAlert = viewModel::simulateIncomingDemoAlert,
                    onSimulateExpireTopAlert = viewModel::simulateExpireTopAlert,
                    onToggleSimulateOffline = viewModel::toggleSimulateOffline,
                    onToggleSimulateStale = viewModel::toggleSimulateStaleCache,
                    onResetDemoAlerts = viewModel::resetDemoAlerts,
                    onViewAffectedAreaOnMap = { alert ->
                        voiceGuidance.stop()
                        viewModel.openAlertAffectedAreaOnMap(alert)
                    },
                )
                return@Column
            }

            if (state.activeTab == MainAppTab.MY_REPORTS && state.navigation?.isActive != true) {
                MyReportsSection(
                    language = state.language,
                    reports = state.filteredMyReports,
                    allReportsCount = state.residentOwnReports.size,
                    selectedReport = state.selectedMyReport,
                    statusFilter = state.myReportsStatusFilter,
                    isOnline = state.effectiveOnline,
                    lastUploadErrorMessage = state.lastReportUploadError,
                    onSelectStatusFilter = viewModel::selectMyReportsFilter,
                    onSelectReport = viewModel::openMyReportDetail,
                    onBackFromDetail = viewModel::closeMyReportDetail,
                    onOpenNewReport = viewModel::openReportHazard,
                    onViewOnMap = viewModel::viewSavedReportPinOnMap,
                    onResumeDraft = viewModel::resumeDraftReport,
                    onTryUploadReport = viewModel::tryUploadHazardReport,
                    onChangeDemoStatus = viewModel::updateDemoReportStatus,
                    onDeleteReport = viewModel::deleteLocalReport,
                )
                return@Column
            }

            if (state.activeTab == MainAppTab.COORDINATOR_REVIEW && state.navigation?.isActive != true) {
                CoordinatorReviewSection(
                    language = state.language,
                    reports = state.coordinatorIncomingReports,
                    selectedReportId = state.selectedCoordinatorReportId,
                    intersections = SampleMapRepository.intersections,
                    roads = SampleMapRepository.roadSegments,
                    onSelectReport = viewModel::selectCoordinatorReport,
                    onSubmitReviewDecision = viewModel::submitCoordinatorReviewDecision,
                    onViewReportOnMap = viewModel::viewSavedReportPinOnMap,
                )
                return@Column
            }

            if (state.activeTab == MainAppTab.SOS && state.navigation?.isActive != true) {
                SosSection(
                    language = state.language,
                    subTab = state.sosSubTab,
                    activeSos = state.activeResidentSos,
                    residentHistory = state.residentSosHistory,
                    allRequests = state.sosState.requests,
                    profile = state.sosState.profile,
                    contacts = state.cachedContacts.contacts,
                    isVolunteerOptedIn = state.sosState.isVolunteerOptedIn,
                    sosGpsMessage = state.sosGpsMessage,
                    manualLandmarks = SampleMapRepository.manualStartOptions,
                    intersections = SampleMapRepository.intersections,
                    roads = SampleMapRepository.roadSegments,
                    onSelectSubTab = viewModel::selectSosSubTab,
                    onTriggerOneTapSos = ::handleOneTapSosClick,
                    onUpdateHelpType = viewModel::updateActiveSosHelpType,
                    onUpdateNote = viewModel::updateActiveSosNote,
                    onRequestSosGps = {
                        viewModel.markPendingGpsForSos()
                        locationPermissionLauncher.launch(
                            arrayOf(
                                Manifest.permission.ACCESS_FINE_LOCATION,
                                Manifest.permission.ACCESS_COARSE_LOCATION,
                            )
                        )
                    },
                    onStartManualSosPinPicker = viewModel::startSosManualPinPicker,
                    onSelectManualLandmarkForSos = viewModel::selectManualLandmarkForSos,
                    onCancelActiveSos = viewModel::cancelActiveSos,
                    onResolveActiveSos = viewModel::resolveActiveSos,
                    onSaveProfile = viewModel::saveResidentSosProfile,
                    onSaveContact = viewModel::saveEmergencyContact,
                    onAddTrustedContact = { name, relationship, phone, shareExact ->
                        viewModel.addEmergencyContact(
                            label = name,
                            role = relationship.ifBlank { "Trusted contact" },
                            phoneNumber = phone,
                            note = "Added as trusted SOS contact on this device.",
                            isTrustedSosContact = true,
                            shareExactLocationOnSos = shareExact,
                            relationship = relationship,
                        )
                    },
                    onDeleteContact = viewModel::deleteEmergencyContact,
                    onToggleVolunteerOptIn = viewModel::toggleVolunteerOptIn,
                    onAcknowledgeSos = viewModel::acknowledgeSosRequest,
                    onAcceptSos = viewModel::acceptSosRequest,
                    onResolveAnySos = viewModel::resolveAnySosRequest,
                    onCall112Click = ::handleCall112Click,
                )
                return@Column
            }

            // Hide search/filter header during active Google Maps-style navigation so map fills the screen
            if (state.navigation?.isActive != true) {
            // Primary Rescue Hero CTA + Search, My location & Category Filters
            Surface(color = Color.White, shadowElevation = 1.dp) {
                Column(modifier = Modifier.padding(12.dp)) {
                    // ONE prominent 52dp Rescue Emerald action for immediate calm guidance
                    Button(
                        onClick = viewModel::findSafestOpenShelter,
                        colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 52.dp),
                    ) {
                        Icon(Icons.Default.Directions, contentDescription = null, modifier = Modifier.size(22.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(
                            if (state.routePlan != null) {
                                "Update safest open shelter"
                            } else {
                                "Find safest open shelter"
                            },
                            fontWeight = FontWeight.Bold,
                        )
                    }

                    Spacer(Modifier.height(8.dp))

                    // Prominent 1-Tap Resident SOS + Call 112 Action Row
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Button(
                            onClick = ::handleOneTapSosClick,
                            colors = ButtonDefaults.buttonColors(containerColor = DangerRed),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 50.dp),
                        ) {
                            Icon(Icons.Default.Warning, contentDescription = null, modifier = Modifier.size(20.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = if (state.activeResidentSos != null) {
                                    if (state.language == AppLanguage.KN) "SOS ಸಕ್ರಿಯ" else "SOS Active"
                                } else {
                                    if (state.language == AppLanguage.KN) "ತುರ್ತು SOS" else "Emergency SOS"
                                },
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                        OutlinedButton(
                            onClick = ::handleCall112Click,
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.outlinedButtonColors(
                                containerColor = DangerContainer,
                                contentColor = DangerOnContainer,
                            ),
                            modifier = Modifier.heightIn(min = 50.dp),
                        ) {
                            Icon(Icons.Default.Phone, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text(
                                text = if (state.language == AppLanguage.KN) "112 ಕರೆ" else "Call 112",
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                    }

                    Spacer(Modifier.height(8.dp))

                    // Resident "Report a hazard" secondary 48dp touch-target CTA (local demo only)
                    OutlinedButton(
                        onClick = viewModel::openReportHazard,
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = WarningAmberBg,
                            contentColor = WarningAmberText,
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp),
                    ) {
                        Icon(Icons.Default.ReportProblem, contentDescription = null, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(8.dp))
                        val pendingLabel = if (state.pendingReportPins.isNotEmpty()) {
                            " (${state.pendingReportPins.size} pending)"
                        } else {
                            ""
                        }
                        Text(
                            text = if (state.language == AppLanguage.KN) {
                                "ಅಪಾಯ ವರದಿ ಮಾಡಿ$pendingLabel"
                            } else {
                                "Report a hazard$pendingLabel"
                            },
                            fontWeight = FontWeight.Bold,
                        )
                    }

                    Spacer(Modifier.height(10.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        OutlinedTextField(
                            value = state.searchQuery,
                            onValueChange = viewModel::updateSearch,
                            placeholder = { Text("Search shelter or road") },
                            leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                            trailingIcon = {
                                if (state.searchQuery.isNotEmpty()) {
                                    IconButton(onClick = { viewModel.updateSearch("") }) {
                                        Icon(Icons.Default.Close, contentDescription = "Clear search")
                                    }
                                }
                            },
                            singleLine = true,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f),
                        )

                        Button(
                            onClick = {
                                locationPermissionLauncher.launch(
                                    arrayOf(
                                        Manifest.permission.ACCESS_FINE_LOCATION,
                                        Manifest.permission.ACCESS_COARSE_LOCATION,
                                    )
                                )
                            },
                            colors = ButtonDefaults.buttonColors(
                                containerColor = Color(0xFFEFF6FF),
                                contentColor = Color(0xFF1D4ED8),
                            ),
                            shape = RoundedCornerShape(12.dp),
                            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 14.dp),
                        ) {
                            Icon(Icons.Default.MyLocation, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("My location", fontWeight = FontWeight.Bold)
                        }
                    }

                    Spacer(Modifier.height(8.dp))

                    // Category filter chips + Map | List toggle
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Row(
                            modifier = Modifier
                                .weight(1f)
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            FilterChip(
                                selected = state.showShelters,
                                onClick = { viewModel.toggleCategory(PlaceCategory.SHELTERS) },
                                label = { Text("Shelters") },
                                leadingIcon = { Icon(Icons.Default.Home, contentDescription = null, modifier = Modifier.size(16.dp)) },
                            )
                            FilterChip(
                                selected = state.showHazards,
                                onClick = { viewModel.toggleCategory(PlaceCategory.HAZARDS) },
                                label = { Text("Danger") },
                                leadingIcon = { Icon(Icons.Default.Warning, contentDescription = null, modifier = Modifier.size(16.dp)) },
                            )
                            FilterChip(
                                selected = state.showSafeAreas,
                                onClick = { viewModel.toggleCategory(PlaceCategory.SAFE_AREAS) },
                                label = { Text("Safe ground") },
                                leadingIcon = { Icon(Icons.Default.Shield, contentDescription = null, modifier = Modifier.size(16.dp)) },
                            )
                        }

                        Spacer(Modifier.width(8.dp))

                        SingleChoiceSegmentedButtonRow {
                            SegmentedButton(
                                selected = state.viewMode == ViewMode.MAP,
                                onClick = { viewModel.setViewMode(ViewMode.MAP) },
                                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                            ) { Text("Map") }
                            SegmentedButton(
                                selected = state.viewMode == ViewMode.LIST,
                                onClick = { viewModel.setViewMode(ViewMode.LIST) },
                                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                            ) { Text("List") }
                        }
                    }
                }
            }
            }

            // Main Map or List workspace
            Box(modifier = Modifier.weight(1f).fillMaxWidth()) {
                if (state.viewMode == ViewMode.MAP) {
                    if (state.effectiveHasMapKey) {
                        ConfiguredGoogleMapPane(
                            state = state,
                            onSelectPlace = viewModel::selectPlace,
                            onSelectPendingReportPin = viewModel::selectPendingReportPin,
                            onPickIncidentPin = { coord ->
                                if (state.isSosPinPickerActive) {
                                    viewModel.pickSosManualLocationOnMap(coord)
                                } else {
                                    viewModel.pickIncidentLocationOnMap(coord)
                                }
                            },
                            onToggleMapType = viewModel::toggleMapDisplayType,
                            onRecenter = viewModel::recenter,
                        )
                    } else {
                        SchematicDemoMapPane(
                            state = state,
                            onSelectPlace = viewModel::selectPlace,
                            onSelectPendingReportPin = viewModel::selectPendingReportPin,
                            onPickIncidentPin = { coord ->
                                if (state.isSosPinPickerActive) {
                                    viewModel.pickSosManualLocationOnMap(coord)
                                } else {
                                    viewModel.pickIncidentLocationOnMap(coord)
                                }
                            },
                            onZoomIn = { viewModel.adjustZoom(0.2f) },
                            onZoomOut = { viewModel.adjustZoom(-0.2f) },
                            onRecenter = viewModel::recenter,
                            onToggleCompass = viewModel::toggleCompassNorth,
                            onToggleMapType = viewModel::toggleMapDisplayType,
                        )
                    }

                    // Resident Incident Pin Placement Mode overlays over existing map
                    if (state.isPinPickerActive) {
                        Surface(
                            color = NavyPrimary.copy(alpha = 0.96f),
                            shape = RoundedCornerShape(14.dp),
                            shadowElevation = 6.dp,
                            modifier = Modifier
                                .align(Alignment.TopCenter)
                                .padding(10.dp)
                                .fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Text(
                                    text = if (state.language == AppLanguage.KN) {
                                        "ಘಟನೆಯ ಸ್ಥಳವನ್ನು ನಕ್ಷೆಯಲ್ಲಿ ಟ್ಯಾಪ್ ಮಾಡಿ"
                                    } else {
                                        "Tap the map to place or adjust the incident pin"
                                    },
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White,
                                )
                                Text(
                                    text = "This marks the incident location — it may be different from where you are standing right now.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color(0xFFFDE68A),
                                )
                                state.reportGpsMessage?.let { msg ->
                                    Text(
                                        text = msg,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Color(0xFFA7F3D0),
                                    )
                                }
                            }
                        }

                        Surface(
                            color = Color.White,
                            shape = RoundedCornerShape(16.dp),
                            shadowElevation = 8.dp,
                            modifier = Modifier
                                .align(Alignment.BottomCenter)
                                .padding(10.dp)
                                .fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Text(
                                    text = if (state.reportDraft.incidentLocation != null) {
                                        "Pinned incident: ${state.reportDraft.incidentLocationLabel}"
                                    } else {
                                        "No pin placed yet — tap anywhere on the map above."
                                    },
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                )
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    OutlinedButton(
                                        onClick = {
                                            viewModel.markPendingGpsForReport()
                                            locationPermissionLauncher.launch(
                                                arrayOf(
                                                    Manifest.permission.ACCESS_FINE_LOCATION,
                                                    Manifest.permission.ACCESS_COARSE_LOCATION,
                                                )
                                            )
                                        },
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier.heightIn(min = 48.dp),
                                    ) {
                                        Icon(Icons.Default.MyLocation, contentDescription = null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(6.dp))
                                        Text("Use my location", fontWeight = FontWeight.Bold)
                                    }
                                    OutlinedButton(
                                        onClick = viewModel::confirmReportMapPin,
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier.heightIn(min = 48.dp),
                                    ) {
                                        Text("Back")
                                    }
                                }
                                Button(
                                    onClick = viewModel::confirmReportMapPin,
                                    enabled = state.reportDraft.incidentLocation != null,
                                    colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .heightIn(min = 48.dp),
                                ) {
                                    Icon(Icons.Default.LocationOn, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Confirm incident location", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }

                    // Resident SOS Manual Pin Fallback Overlay on Existing Map
                    if (state.isSosPinPickerActive && state.activeResidentSos != null) {
                        val sosLoc = state.activeResidentSos?.exactLocation
                        Surface(
                            color = DangerRed.copy(alpha = 0.96f),
                            shape = RoundedCornerShape(14.dp),
                            shadowElevation = 6.dp,
                            modifier = Modifier
                                .align(Alignment.TopCenter)
                                .padding(10.dp)
                                .fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Text(
                                    text = "Place SOS location pin (Manually selected)",
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = Color.White,
                                )
                                Text(
                                    text = "Tap anywhere on the map where emergency help is needed. It will be labeled Manually selected.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color(0xFFFDE68A),
                                )
                            }
                        }

                        Surface(
                            color = Color.White,
                            shape = RoundedCornerShape(16.dp),
                            shadowElevation = 8.dp,
                            modifier = Modifier
                                .align(Alignment.BottomCenter)
                                .padding(10.dp)
                                .fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Text(
                                    text = if (sosLoc != null) {
                                        val tag = if (sosLoc.source == SosLocationSource.MANUAL_PIN) "Manually selected" else "GPS"
                                        "SOS pin: ${sosLoc.areaLabel} ($tag)"
                                    } else {
                                        "No SOS pin placed yet — tap anywhere on the map above."
                                    },
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                )
                                Button(
                                    onClick = viewModel::confirmSosManualPin,
                                    enabled = sosLoc != null,
                                    colors = ButtonDefaults.buttonColors(containerColor = DangerRed),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .heightIn(min = 48.dp),
                                ) {
                                    Text("Confirm SOS location", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }

                    // Floating Alert Affected Area Context Banner when arriving from Alert Details
                    val focusedAlert = state.focusedMapAlert
                    if (focusedAlert != null && state.navigation?.isActive != true && !state.isPinPickerActive && !state.isSosPinPickerActive) {
                        Surface(
                            color = NavyPrimary.copy(alpha = 0.95f),
                            shape = RoundedCornerShape(14.dp),
                            shadowElevation = 6.dp,
                            modifier = Modifier
                                .align(Alignment.TopStart)
                                .padding(10.dp)
                                .fillMaxWidth(0.84f),
                        ) {
                            Column(
                                modifier = Modifier.padding(12.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = if (state.language == AppLanguage.KN) {
                                                "ಎಚ್ಚರಿಕೆ ಪೀಡಿತ ಪ್ರದೇಶ (ಪ್ರದರ್ಶನ)"
                                            } else {
                                                "Alert Affected Area (Demo)"
                                            },
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Bold,
                                            color = Color(0xFFFDE68A),
                                        )
                                        Text(
                                            text = focusedAlert.copyFor(state.language).title,
                                            style = MaterialTheme.typography.titleSmall,
                                            fontWeight = FontWeight.Bold,
                                            color = Color.White,
                                        )
                                    }
                                    IconButton(onClick = viewModel::clearFocusedMapAlert) {
                                        Icon(
                                            Icons.Default.Close,
                                            contentDescription = "Dismiss alert focus",
                                            tint = Color.White,
                                        )
                                    }
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = viewModel::findSafestOpenShelter,
                                        colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                                    ) {
                                        Text(if (state.language == AppLanguage.KN) "ಸುರಕ್ಷಿತ ಆಶ್ರಯ" else "Safe Route")
                                    }
                                    OutlinedButton(
                                        onClick = {
                                            viewModel.openAlertDetail(focusedAlert)
                                            viewModel.selectMainTab(MainAppTab.ALERTS)
                                        },
                                        colors = ButtonDefaults.outlinedButtonColors(contentColor = Color.White),
                                    ) {
                                        Text(if (state.language == AppLanguage.KN) "ಎಚ್ಚರಿಕೆ" else "Alert")
                                    }
                                }
                            }
                        }
                    }

                    // Google Maps-style Active Navigation Overlay OR Safe Route Preview Card
                    if (!state.isPinPickerActive) {
                    val nav = state.navigation
                    val activeRoute = state.activeRoute
                    if (nav?.isActive == true && activeRoute != null) {
                        ActiveNavigationDemoCard(
                            route = activeRoute,
                            navigation = nav,
                            language = state.language,
                            extraBlockedCount = state.extraBlockedRoadIds.size,
                            onStopNavigation = {
                                voiceGuidance.stop()
                                viewModel.stopNavigation()
                            },
                            onToggleMute = viewModel::toggleMute,
                            onToggleLanguage = viewModel::toggleLanguage,
                            onRepeatDirection = viewModel::repeatCurrentDirection,
                            onTogglePause = viewModel::toggleNavigationPause,
                            onAdvanceDemoStep = viewModel::advanceDemoStep,
                            onSimulateOffRoute = viewModel::simulateOffRouteMovement,
                            onSimulateBlockage = viewModel::simulateBlockageOnActiveRoute,
                            onResetBlockages = viewModel::resetDemoBlockages,
                            onChangeManualStart = viewModel::openManualLocationPickerForNavigation,
                            modifier = Modifier
                                .align(Alignment.BottomCenter)
                                .fillMaxWidth()
                                .heightIn(max = 410.dp)
                                .padding(10.dp),
                        )
                    } else {
                        state.routePlan?.let { plan ->
                            SafeRouteDemoCard(
                                plan = plan,
                                language = state.language,
                                useAlternate = state.useAlternateRoute,
                                extraBlockedCount = state.extraBlockedRoadIds.size,
                                onSelectAlternate = viewModel::selectAlternateRoute,
                                onStartNavigation = ::handleStartNavigationClick,
                                onSimulateBlockage = viewModel::simulateBlockageOnActiveRoute,
                                onResetBlockages = viewModel::resetDemoBlockages,
                                onFindBestOpenShelter = viewModel::findSafestOpenShelter,
                                onClose = viewModel::clearRoute,
                                modifier = Modifier
                                    .align(Alignment.BottomCenter)
                                    .fillMaxWidth()
                                    .heightIn(max = 360.dp)
                                    .padding(10.dp),
                            )
                        }
                    }
                    }
                } else {
                    EmergencyPlaceList(
                        places = state.filteredPlaces,
                        onSelectPlace = { place ->
                            viewModel.selectPlace(place)
                            viewModel.setViewMode(ViewMode.MAP)
                        },
                    )
                }
            }
        }
    }

    // Detail Bottom Sheet
    state.selectedPlace?.let { place ->
        ModalBottomSheet(onDismissRequest = { viewModel.selectPlace(null) }) {
            PlaceDetailContent(
                place = place,
                onRouteToShelter = viewModel::routeToShelter,
                onFindBestOpenShelter = viewModel::findSafestOpenShelter,
                onClose = { viewModel.selectPlace(null) },
            )
        }
    }

    // Privacy-safe Pending Review Resident Report Detail Sheet (never renders private photos/videos)
    state.selectedPendingReportPin?.let { pin ->
        ModalBottomSheet(onDismissRequest = { viewModel.selectPendingReportPin(null) }) {
            PendingReviewPinDetailContent(
                pin = pin,
                language = state.language,
                onClose = { viewModel.selectPendingReportPin(null) },
            )
        }
    }

    // Manual Starting Location Fallback Dialog
    if (state.showManualLocationDialog) {
        AlertDialog(
            onDismissRequest = viewModel::dismissManualLocationDialog,
            title = { Text("Choose a starting location") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(state.manualLocationMessage)
                    SampleMapRepository.manualStartOptions.forEach { intersection ->
                        Card(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { viewModel.selectManualIntersection(intersection) },
                            colors = CardDefaults.cardColors(containerColor = SurfaceCanvas),
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(intersection.name, fontWeight = FontWeight.Bold)
                                Text(
                                    intersection.description,
                                    style = MaterialTheme.typography.bodySmall,
                                )
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = viewModel::dismissManualLocationDialog) {
                    Text("Close")
                }
            },
        )
    }

    // Phase 4: Offline Shelter Directory, Editable Contacts & Failure States Dialog
    if (state.showOfflineDirectoryDialog) {
        OfflineDirectoryDialog(
            state = state,
            onRefreshShelters = viewModel::refreshSavedShelters,
            onSaveContact = viewModel::saveEmergencyContact,
            onAddContact = viewModel::addEmergencyContact,
            onResetContacts = viewModel::resetEmergencyContacts,
            onToggleOffline = viewModel::toggleSimulateOffline,
            onToggleStale = viewModel::toggleSimulateStaleCache,
            onToggleAllSheltersFull = viewModel::toggleSimulateAllSheltersFull,
            onToggleMissingMapKey = viewModel::toggleSimulateMissingMapKey,
            onResetDemoStates = viewModel::resetDemoFailureStates,
            onDismiss = viewModel::dismissOfflineDirectory,
        )
    }

    // Emergency Alerts Village / Gram Panchayat Picker Dialog
    if (state.showVillagePickerDialog) {
        VillagePanchayatPickerDialog(
            language = state.language,
            areas = SampleAlertRepository.villageAreas,
            selection = state.areaSelection,
            locationDenied = state.locationPermissionDenied,
            onUseGpsLocation = {
                locationPermissionLauncher.launch(
                    arrayOf(
                        Manifest.permission.ACCESS_FINE_LOCATION,
                        Manifest.permission.ACCESS_COARSE_LOCATION,
                    )
                )
            },
            onSelectPrimaryArea = viewModel::selectPrimaryVillageArea,
            onToggleWatchedArea = viewModel::toggleWatchedVillageArea,
            onDismiss = viewModel::dismissVillagePicker,
        )
    }

    // Resident "Report a hazard" 3-step Flow Dialog (Form -> Review -> Confirmed local demo save)
    if (state.showReportHazardDialog) {
        ReportHazardDialog(
            language = state.language,
            step = state.reportHazardStep,
            draft = state.reportDraft,
            savedReport = state.lastSavedReport,
            manualLandmarks = SampleMapRepository.manualStartOptions,
            gpsFeedbackMessage = state.reportGpsMessage,
            onSelectCategory = viewModel::selectReportCategory,
            onUpdateDescription = viewModel::updateReportDescription,
            onSetPrivatePhoto = viewModel::setReportPrivatePhoto,
            onSetPrivateVideoClip = viewModel::setReportPrivateVideoClip,
            onPickLocationOnMap = viewModel::startReportMapPinPicker,
            onRequestMyLocationForIncident = {
                viewModel.markPendingGpsForReport()
                locationPermissionLauncher.launch(
                    arrayOf(
                        Manifest.permission.ACCESS_FINE_LOCATION,
                        Manifest.permission.ACCESS_COARSE_LOCATION,
                    )
                )
            },
            onSelectManualLandmark = viewModel::selectManualLandmarkForReport,
            onSaveDraft = viewModel::saveReportDraft,
            onProceedToReview = viewModel::proceedToReportReview,
            onBackToEdit = viewModel::backToEditReport,
            onSaveDemoReport = viewModel::saveDemoHazardReport,
            onViewPinOnMap = viewModel::viewSavedReportPinOnMap,
            onOpenInMyReports = viewModel::openSavedReportInMyReports,
            onReportAnother = viewModel::startAnotherReport,
            onDismiss = viewModel::dismissReportHazard,
        )
    }

    if (state.showSimulatedCall112Dialog) {
        SimulatedCall112Dialog(
            language = state.language,
            onDismiss = viewModel::dismissSimulatedCall112Dialog,
        )
    }

    if (state.showResidentProfileDialog) {
        ResidentProfileDialog(
            language = state.language,
            profile = state.sosState.profile,
            contacts = state.cachedContacts.contacts,
            areas = SampleAlertRepository.villageAreas,
            areaSelection = state.areaSelection,
            onSelectLanguage = viewModel::selectLanguage,
            onSelectDefaultVillage = viewModel::selectPrimaryVillageArea,
            onSaveProfile = viewModel::saveResidentSosProfile,
            onSaveContact = viewModel::saveEmergencyContact,
            onAddTrustedContact = { name, relationship, phone, shareExact ->
                viewModel.addEmergencyContact(
                    label = name,
                    role = relationship.ifBlank { "Trusted contact" },
                    phoneNumber = phone,
                    note = "Added as trusted SOS contact on this device.",
                    isTrustedSosContact = true,
                    shareExactLocationOnSos = shareExact,
                    relationship = relationship,
                )
            },
            onDeleteContact = viewModel::deleteEmergencyContact,
            onDismiss = viewModel::dismissResidentProfile,
        )
    }
}

@Composable
private fun ConfiguredGoogleMapPane(
    state: EmergencyMapUiState,
    onSelectPlace: (EmergencyPlace) -> Unit,
    onSelectPendingReportPin: (PublicPendingReportPin) -> Unit,
    onPickIncidentPin: (GeoCoordinate) -> Unit,
    onToggleMapType: () -> Unit,
    onRecenter: () -> Unit,
) {
    val defaultCenter = LatLng(15.3675, 75.1305)
    val cameraState = rememberCameraPositionState {
        position = CameraPosition.fromLatLngZoom(defaultCenter, 14f)
    }
    val scope = rememberCoroutineScope()
    val nodeLookup = remember { SampleMapRepository.intersections.associateBy { it.id } }

    // Smooth Google Maps-style camera follow with heading-up bearing & perspective tilt during active navigation
    val activeNav = state.navigation?.takeIf { it.isActive }
    LaunchedEffect(activeNav?.currentCoordinate, activeNav?.headingDegrees) {
        val nav = activeNav ?: return@LaunchedEffect
        val navCamera = CameraPosition.Builder()
            .target(LatLng(nav.currentCoordinate.lat, nav.currentCoordinate.lng))
            .zoom(16.2f)
            .bearing(nav.headingDegrees)
            .tilt(42f)
            .build()
        cameraState.animate(CameraUpdateFactory.newCameraPosition(navCamera), durationMs = 240)
    }

    // Focus camera on affected alert area when arriving via "View affected area on Map"
    val focusedAlert = state.focusedMapAlert
    LaunchedEffect(focusedAlert?.id) {
        val alert = focusedAlert ?: return@LaunchedEffect
        if (state.navigation?.isActive == true) return@LaunchedEffect
        cameraState.animate(
            CameraUpdateFactory.newLatLngZoom(
                LatLng(alert.mapFocusPoint.lat, alert.mapFocusPoint.lng),
                15.4f,
            ),
            durationMs = 400,
        )
    }

    Box(modifier = Modifier.fillMaxSize()) {
        GoogleMap(
            modifier = Modifier.fillMaxSize(),
            cameraPositionState = cameraState,
            properties = MapProperties(
                mapType = if (state.mapDisplayType == MapDisplayType.SATELLITE) {
                    MapType.SATELLITE
                } else {
                    MapType.NORMAL
                },
                isMyLocationEnabled = state.startingLocation?.isManual == false,
            ),
            uiSettings = MapUiSettings(
                zoomControlsEnabled = true,
                compassEnabled = true,
                myLocationButtonEnabled = false,
            ),
            onMapClick = { latLng ->
                if (state.isPinPickerActive || state.isSosPinPickerActive) {
                    onPickIncidentPin(
                        HazardReportLogic.projectLatLngToCoordinate(latLng.latitude, latLng.longitude)
                    )
                }
            },
        ) {
            state.secondaryRoute?.let { alt ->
                val points = alt.nodeIds.mapNotNull { id ->
                    nodeLookup[id]?.let { LatLng(it.coordinate.lat, it.coordinate.lng) }
                }
                if (points.size >= 2) {
                    Polyline(
                        points = points,
                        color = TealSecondary.copy(alpha = 0.55f),
                        width = 10f,
                        pattern = listOf(Dash(24f), Gap(14f)),
                    )
                }
            }

            // Affected-area highlight ring when arriving from Emergency Alerts
            focusedAlert?.let { alert ->
                val zoneColor = if (alert.severity == AlertSeverity.HIGH) DangerRed else WarningAmberText
                Circle(
                    center = LatLng(alert.mapFocusPoint.lat, alert.mapFocusPoint.lng),
                    radius = 280.0,
                    fillColor = zoneColor.copy(alpha = 0.16f),
                    strokeColor = zoneColor,
                    strokeWidth = 6f,
                )
            }

            state.activeRoute?.let { route ->
                val points = route.nodeIds.mapNotNull { id ->
                    nodeLookup[id]?.let { LatLng(it.coordinate.lat, it.coordinate.lng) }
                }
                if (points.size >= 2) {
                    Polyline(
                        points = points,
                        color = TealSecondary,
                        width = 14f,
                    )
                }
            }

            // Active navigation position marker when simulating or tracking demo guidance
            state.navigation?.takeIf { it.isActive }?.let { nav ->
                Marker(
                    state = MarkerState(LatLng(nav.currentCoordinate.lat, nav.currentCoordinate.lng)),
                    title = if (nav.mode == NavigationGuidanceMode.SIMULATED_DEMO) {
                        "Simulated demo position"
                    } else {
                        "Your location (Demo route)"
                    },
                )
            }

            SampleMapRepository.roadSegments
                .filter { state.extraBlockedRoadIds.contains(it.id) }
                .forEach { seg ->
                    val from = nodeLookup[seg.fromNodeId]
                    val to = nodeLookup[seg.toNodeId]
                    if (from != null && to != null) {
                        Polyline(
                            points = listOf(
                                LatLng(from.coordinate.lat, from.coordinate.lng),
                                LatLng(to.coordinate.lat, to.coordinate.lng),
                            ),
                            color = DangerRed,
                            width = 12f,
                            pattern = listOf(Dash(18f), Gap(10f)),
                        )
                    }
                }

            state.filteredPlaces.forEach { place ->
                Marker(
                    state = MarkerState(LatLng(place.coordinate.lat, place.coordinate.lng)),
                    title = place.name,
                    snippet = place.lastUpdated,
                    onClick = {
                        if (!state.isPinPickerActive) {
                            onSelectPlace(place)
                        }
                        true
                    },
                )
            }

            // Saved local resident reports — clearly distinguish Verified vs Unverified, never showing private media
            state.pendingReportPins.forEach { pin ->
                val statusPrefix = when {
                    pin.isVerified || pin.status == HazardReportStatus.VERIFIED -> "Verified"
                    pin.status == HazardReportStatus.RESOLVED -> "Resolved"
                    else -> "Unverified · ${pin.statusLabelEn}"
                }
                val reviewerNote = pin.reviewedByLabel?.let { " · By $it" }.orEmpty()
                Marker(
                    state = MarkerState(LatLng(pin.incidentLocation.lat, pin.incidentLocation.lng)),
                    title = "$statusPrefix · ${pin.category.labelFor(state.language)}",
                    snippet = "${pin.reportCode}$reviewerNote · Local prototype",
                    onClick = {
                        if (!state.isPinPickerActive) {
                            onSelectPendingReportPin(pin)
                        }
                        true
                    },
                )
            }

            // Draft incident or manual SOS pin during Pin Placement Mode
            if (state.isPinPickerActive || state.isSosPinPickerActive) {
                val activeDraftLoc = if (state.isSosPinPickerActive) {
                    state.activeResidentSos?.exactLocation?.coordinate
                } else {
                    state.reportDraft.incidentLocation
                }
                activeDraftLoc?.let { draftLoc ->
                    Marker(
                        state = MarkerState(LatLng(draftLoc.lat, draftLoc.lng)),
                        title = if (state.isSosPinPickerActive) "SOS location (Manually selected)" else "Incident location (Draft pin)",
                        snippet = state.reportDraft.incidentLocationLabel,
                    )
                }
            }
        }

        Column(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Surface(shape = RoundedCornerShape(12.dp), shadowElevation = 3.dp) {
                IconButton(onClick = onToggleMapType) {
                    Icon(Icons.Default.Layers, contentDescription = "Switch Normal or Satellite map")
                }
            }
            Surface(shape = RoundedCornerShape(12.dp), shadowElevation = 3.dp) {
                IconButton(onClick = {
                    onRecenter()
                    val recenterTarget = state.navigation?.takeIf { it.isActive }?.currentCoordinate?.let {
                        LatLng(it.lat, it.lng)
                    } ?: defaultCenter
                    scope.launch {
                        cameraState.animate(CameraUpdateFactory.newLatLngZoom(recenterTarget, 14.5f))
                    }
                }) {
                    Icon(Icons.Default.MyLocation, contentDescription = "Recenter map")
                }
            }
        }
    }
}

@Composable
private fun SchematicDemoMapPane(
    state: EmergencyMapUiState,
    onSelectPlace: (EmergencyPlace) -> Unit,
    onSelectPendingReportPin: (PublicPendingReportPin) -> Unit,
    onPickIncidentPin: (GeoCoordinate) -> Unit,
    onZoomIn: () -> Unit,
    onZoomOut: () -> Unit,
    onRecenter: () -> Unit,
    onToggleCompass: () -> Unit,
    onToggleMapType: () -> Unit,
) {
    val isSatellite = state.mapDisplayType == MapDisplayType.SATELLITE
    var panOffset by remember { mutableStateOf(Offset.Zero) }
    val nodeLookup = remember { SampleMapRepository.intersections.associateBy { it.id } }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxSize()
            .background(if (isSatellite) Color(0xFF1F3027) else Color(0xFFEEF2F5))
            .pointerInput(state.isPinPickerActive, state.isSosPinPickerActive, state.zoom, panOffset) {
                if (state.isPinPickerActive || state.isSosPinPickerActive) {
                    detectTapGestures { tapOffset ->
                        val w = size.width.toFloat().coerceAtLeast(1f)
                        val h = size.height.toFloat().coerceAtLeast(1f)
                        val normX = ((tapOffset.x - panOffset.x) / (w * state.zoom)).coerceIn(0.08f, 0.92f)
                        val normY = ((tapOffset.y - panOffset.y) / (h * state.zoom)).coerceIn(0.08f, 0.92f)
                        onPickIncidentPin(HazardReportLogic.projectSchematicToCoordinate(normX, normY))
                    }
                }
            }
            .pointerInput(Unit) {
                detectTransformGestures { _, pan, _, _ ->
                    panOffset = Offset(
                        x = (panOffset.x + pan.x).coerceIn(-240f, 240f),
                        y = (panOffset.y + pan.y).coerceIn(-240f, 240f),
                    )
                }
            },
    ) {
        val widthPx = constraints.maxWidth.toFloat()
        val heightPx = constraints.maxHeight.toFloat()

        Canvas(modifier = Modifier.fillMaxSize()) {
            fun toOffset(nodeId: String): Offset? {
                val node = nodeLookup[nodeId] ?: return null
                return Offset(
                    node.coordinate.schematicX * size.width * state.zoom + panOffset.x,
                    node.coordinate.schematicY * size.height * state.zoom + panOffset.y,
                )
            }

            SampleMapRepository.roadSegments.forEach { segment ->
                val start = toOffset(segment.fromNodeId) ?: return@forEach
                val end = toOffset(segment.toNodeId) ?: return@forEach
                drawLine(
                    color = if (isSatellite) Color(0xFF8DA4B5) else Color.White,
                    start = start,
                    end = end,
                    strokeWidth = if (segment.isArterial) 18f else 11f,
                    cap = StrokeCap.Round,
                )
                if (segment.hazardId != null || state.extraBlockedRoadIds.contains(segment.id)) {
                    drawLine(
                        color = DangerRed,
                        start = start,
                        end = end,
                        strokeWidth = 7f,
                        pathEffect = PathEffect.dashPathEffect(floatArrayOf(16f, 10f)),
                    )
                }
            }

            state.secondaryRoute?.let { alt ->
                for (i in 0 until alt.nodeIds.size - 1) {
                    val start = toOffset(alt.nodeIds[i]) ?: continue
                    val end = toOffset(alt.nodeIds[i + 1]) ?: continue
                    drawLine(
                        color = TealSecondary.copy(alpha = 0.5f),
                        start = start,
                        end = end,
                        strokeWidth = 10f,
                        pathEffect = PathEffect.dashPathEffect(floatArrayOf(18f, 12f)),
                        cap = StrokeCap.Round,
                    )
                }
            }

            state.activeRoute?.let { route ->
                for (i in 0 until route.nodeIds.size - 1) {
                    val start = toOffset(route.nodeIds[i]) ?: continue
                    val end = toOffset(route.nodeIds[i + 1]) ?: continue
                    drawLine(
                        color = Color.White,
                        start = start,
                        end = end,
                        strokeWidth = 18f,
                        cap = StrokeCap.Round,
                    )
                    drawLine(
                        color = TealSecondary,
                        start = start,
                        end = end,
                        strokeWidth = 11f,
                        cap = StrokeCap.Round,
                    )
                }
            }

            // Affected-area highlight ring on schematic fallback map
            state.focusedMapAlert?.let { alert ->
                val center = Offset(
                    alert.mapFocusPoint.schematicX * size.width * state.zoom + panOffset.x,
                    alert.mapFocusPoint.schematicY * size.height * state.zoom + panOffset.y,
                )
                val zoneColor = if (alert.severity == AlertSeverity.HIGH) DangerRed else WarningAmberText
                drawCircle(
                    color = zoneColor.copy(alpha = 0.16f),
                    radius = 92f * state.zoom,
                    center = center,
                )
                drawCircle(
                    color = zoneColor,
                    radius = 92f * state.zoom,
                    center = center,
                    style = androidx.compose.ui.graphics.drawscope.Stroke(
                        width = 5f,
                        pathEffect = PathEffect.dashPathEffect(floatArrayOf(16f, 10f)),
                    ),
                )
            }

            // Phase 3 Active Navigation Position Puck
            state.navigation?.takeIf { it.isActive }?.let { nav ->
                val center = Offset(
                    nav.currentCoordinate.schematicX * size.width * state.zoom + panOffset.x,
                    nav.currentCoordinate.schematicY * size.height * state.zoom + panOffset.y,
                )
                val ringColor = if (nav.mode == NavigationGuidanceMode.SIMULATED_DEMO) {
                    Color(0xFFF59E0B).copy(alpha = 0.35f)
                } else {
                    Color(0xFF44D8F1).copy(alpha = 0.45f)
                }
                val dotColor = if (nav.mode == NavigationGuidanceMode.SIMULATED_DEMO) {
                    WarningAmberText
                } else {
                    TealSecondary
                }
                drawCircle(color = ringColor, radius = 34f, center = center)
                drawCircle(color = Color.White, radius = 17f, center = center)
                drawCircle(color = dotColor, radius = 12f, center = center)
            }
        }

        state.filteredPlaces.forEach { place ->
            val x = (place.coordinate.schematicX * widthPx * state.zoom + panOffset.x).roundToInt()
            val y = (place.coordinate.schematicY * heightPx * state.zoom + panOffset.y).roundToInt()

            val bgColor = when (place) {
                is ShelterPlace -> if (place.status == ShelterStatus.OPEN) Color.White else Color(0xFFECEEF0)
                is RoadHazardPlace -> if (place.confirmation == HazardConfirmation.CONFIRMED) DangerContainer else WarningAmberBg
                is SafeAreaPlace -> SafeGreenBg
            }
            val borderColor = when (place) {
                is ShelterPlace -> if (place.status == ShelterStatus.OPEN) TealSecondary else BorderOutline
                is RoadHazardPlace -> if (place.confirmation == HazardConfirmation.CONFIRMED) DangerRed else WarningAmberText
                is SafeAreaPlace -> SafeGreen
            }

            Surface(
                shape = RoundedCornerShape(10.dp),
                color = bgColor,
                shadowElevation = 2.dp,
                modifier = Modifier
                    .offset {
                        IntOffset(
                            (x - 80).coerceIn(12, (widthPx - 180).roundToInt().coerceAtLeast(12)),
                            (y - 24).coerceIn(56, (heightPx - 80).roundToInt().coerceAtLeast(56)),
                        )
                    }
                    .border(1.dp, borderColor, RoundedCornerShape(10.dp))
                    .clickable(enabled = !state.isPinPickerActive) { onSelectPlace(place) },
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        imageVector = when (place) {
                            is ShelterPlace -> Icons.Default.Home
                            is RoadHazardPlace -> if (place.confirmation == HazardConfirmation.CONFIRMED) Icons.Default.Warning else Icons.Default.Schedule
                            is SafeAreaPlace -> Icons.Default.Shield
                        },
                        contentDescription = null,
                        tint = borderColor,
                        modifier = Modifier.size(16.dp),
                    )
                    Text(
                        text = place.name,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = if (place is RoadHazardPlace && place.confirmation == HazardConfirmation.CONFIRMED) DangerOnContainer else NavyPrimary,
                    )
                }
            }
        }

        // Saved resident hazard report pins — Verified (solid crimson) clearly distinct from Unverified (amber), never displaying private media
        state.pendingReportPins.forEach { pin ->
            val isVerified = pin.isVerified || pin.status == HazardReportStatus.VERIFIED
            val isResolved = pin.status == HazardReportStatus.RESOLVED
            val pinBg = when {
                isVerified -> DangerRed
                isResolved -> TealSecondary
                else -> WarningAmberBg
            }
            val pinBorder = when {
                isVerified -> Color.White
                isResolved -> Color.White
                else -> WarningAmberText
            }
            val primaryFg = when {
                isVerified || isResolved -> Color.White
                else -> WarningAmberText
            }
            val secondaryFg = when {
                isVerified || isResolved -> Color.White.copy(alpha = 0.9f)
                else -> NavyPrimary
            }
            val statusText = when {
                isVerified -> if (state.language == AppLanguage.KN) "ದೃಢೀಕರಿಸಲಾಗಿದೆ" else "Verified"
                isResolved -> if (state.language == AppLanguage.KN) "ಪರಿಹರಿಸಲಾಗಿದೆ" else "Resolved"
                else -> if (state.language == AppLanguage.KN) "ದೃಢೀಕರಿಸಿಲ್ಲ · ${pin.statusLabelKn}" else "Unverified · ${pin.statusLabelEn}"
            }
            val px = (pin.incidentLocation.schematicX * widthPx * state.zoom + panOffset.x).roundToInt()
            val py = (pin.incidentLocation.schematicY * heightPx * state.zoom + panOffset.y).roundToInt()
            Surface(
                shape = RoundedCornerShape(10.dp),
                color = pinBg,
                shadowElevation = if (isVerified) 5.dp else 3.dp,
                modifier = Modifier
                    .offset {
                        IntOffset(
                            (px - 86).coerceIn(12, (widthPx - 190).roundToInt().coerceAtLeast(12)),
                            (py - 24).coerceIn(56, (heightPx - 80).roundToInt().coerceAtLeast(56)),
                        )
                    }
                    .border(2.dp, pinBorder, RoundedCornerShape(10.dp))
                    .clickable(enabled = !state.isPinPickerActive) {
                        onSelectPendingReportPin(pin)
                    },
            ) {
                Row(
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 7.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        imageVector = if (isVerified || isResolved) Icons.Default.CheckCircle else Icons.Default.Schedule,
                        contentDescription = null,
                        tint = primaryFg,
                        modifier = Modifier.size(16.dp),
                    )
                    Column {
                        Text(
                            text = statusText,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.ExtraBold,
                            color = primaryFg,
                        )
                        Text(
                            text = pin.reportCode,
                            style = MaterialTheme.typography.labelSmall,
                            color = secondaryFg,
                        )
                    }
                }
            }
        }

        // Draft incident or manual SOS pin during Pin Placement Mode
        if (state.isPinPickerActive || state.isSosPinPickerActive) {
            val activeDraftLoc = if (state.isSosPinPickerActive) {
                state.activeResidentSos?.exactLocation?.coordinate
            } else {
                state.reportDraft.incidentLocation
            }
            activeDraftLoc?.let { draftLoc ->
                val dx = (draftLoc.schematicX * widthPx * state.zoom + panOffset.x).roundToInt()
                val dy = (draftLoc.schematicY * heightPx * state.zoom + panOffset.y).roundToInt()
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = if (state.isSosPinPickerActive) DangerRed else NavyPrimary,
                    shadowElevation = 6.dp,
                    modifier = Modifier
                        .offset {
                            IntOffset(
                                (dx - 76).coerceIn(12, (widthPx - 170).roundToInt().coerceAtLeast(12)),
                                (dy - 36).coerceIn(56, (heightPx - 96).roundToInt().coerceAtLeast(56)),
                            )
                        }
                        .border(2.dp, Color.White, RoundedCornerShape(12.dp)),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Default.LocationOn,
                            contentDescription = null,
                            tint = Color(0xFFFDE68A),
                            modifier = Modifier.size(16.dp),
                        )
                        Text(
                            text = if (state.isSosPinPickerActive) "SOS pin" else "Incident pin",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                        )
                    }
                }
            }
        }

        Surface(
            modifier = Modifier
                .align(Alignment.TopStart)
                .padding(12.dp),
            shape = RoundedCornerShape(10.dp),
            color = Color.White.copy(alpha = 0.95f),
            shadowElevation = 2.dp,
        ) {
            Column(modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)) {
                Text("Schematic demo map", style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.Bold)
                Text("Configure MAPS_API_KEY for live tiles", style = MaterialTheme.typography.labelSmall)
            }
        }

        Column(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Surface(shape = RoundedCornerShape(12.dp), shadowElevation = 3.dp) {
                Column {
                    IconButton(onClick = onZoomIn) { Icon(Icons.Default.Add, contentDescription = "Zoom in") }
                    IconButton(onClick = onZoomOut) { Icon(Icons.Default.Remove, contentDescription = "Zoom out") }
                }
            }
            Surface(shape = RoundedCornerShape(12.dp), shadowElevation = 3.dp) {
                IconButton(onClick = {
                    panOffset = Offset.Zero
                    onRecenter()
                }) {
                    Icon(Icons.Default.MyLocation, contentDescription = "Recenter map")
                }
            }
            Surface(shape = RoundedCornerShape(12.dp), shadowElevation = 3.dp) {
                IconButton(onClick = onToggleCompass) {
                    Icon(Icons.Default.Explore, contentDescription = "Compass heading")
                }
            }
            Surface(shape = RoundedCornerShape(12.dp), shadowElevation = 3.dp) {
                IconButton(onClick = onToggleMapType) {
                    Icon(Icons.Default.Layers, contentDescription = "Toggle Normal or Satellite map")
                }
            }
        }
    }
}

@Composable
private fun ActiveNavigationDemoCard(
    route: ComputedSafeRoute,
    navigation: ActiveNavigationState,
    language: AppLanguage,
    extraBlockedCount: Int,
    onStopNavigation: () -> Unit,
    onToggleMute: () -> Unit,
    onToggleLanguage: () -> Unit,
    onRepeatDirection: () -> Unit,
    onTogglePause: () -> Unit,
    onAdvanceDemoStep: () -> Unit,
    onSimulateOffRoute: () -> Unit,
    onSimulateBlockage: () -> Unit,
    onResetBlockages: () -> Unit,
    onChangeManualStart: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val safeStepIdx = navigation.currentStepIndex.coerceIn(0, route.steps.lastIndex)
    val currentStep = route.steps[safeStepIdx]
    val nextStep = if (safeStepIdx + 1 < route.steps.size) route.steps[safeStepIdx + 1] else null
    val isSimulated = navigation.mode == NavigationGuidanceMode.SIMULATED_DEMO
    val isKn = language == AppLanguage.KN
    val displayInstruction = NavigationEngine.localizedStepInstruction(currentStep, language)

    Card(
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 8.dp),
    ) {
        Column(
            modifier = Modifier.verticalScroll(rememberScrollState()),
        ) {
            // Unmistakable Simulated vs Live GPS Demo Banner
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(if (isSimulated) WarningAmberBg else Color(0xFFD9F8FF))
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = Icons.Default.Warning,
                    contentDescription = null,
                    tint = if (isSimulated) WarningAmberText else TealSecondary,
                    modifier = Modifier.size(16.dp),
                )
                Text(
                    text = if (isSimulated) {
                        "SIMULATED DEMO GUIDANCE — Not real emergency navigation"
                    } else {
                        "LIVE GPS ON DEMO ROUTE — Not live emergency guidance"
                    },
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = if (isSimulated) WarningAmberText else NavyPrimary,
                )
            }

            // Google Maps-style Deep Rescue Emerald Live Turn Countdown Banner
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(TealSecondary)
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = if (navigation.hasArrived) {
                            if (isKn) "ತಲುಪಿದ್ದೀರಿ (ಪ್ರದರ್ಶನ)" else "Arrived (Demo)"
                        } else if (isKn) {
                            NavigationEngine.formatKannadaDistance(navigation.distanceToNextTurnMeters)
                        } else {
                            SafeRouter.formatDistance(navigation.distanceToNextTurnMeters)
                        },
                        style = MaterialTheme.typography.headlineSmall,
                        color = Color.White,
                        fontWeight = FontWeight.ExtraBold,
                    )
                    Text(
                        text = if (navigation.hasArrived) {
                            if (isKn) "0 ಮೀ ಬಾಕಿ" else "0 m left"
                        } else if (isKn) {
                            "${navigation.remainingWalkMinutes} ನಿಮಿಷ · ${NavigationEngine.formatKannadaDistance(navigation.remainingDistanceMeters)}"
                        } else {
                            "${navigation.remainingWalkMinutes} min · ${SafeRouter.formatDistance(navigation.remainingDistanceMeters)}"
                        },
                        style = MaterialTheme.typography.labelLarge,
                        color = Color(0xFFD1FAE5),
                        fontWeight = FontWeight.Bold,
                    )
                }

                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Top,
                ) {
                    val icon = when (currentStep.turn) {
                        TurnInstructionType.START -> Icons.Default.Navigation
                        TurnInstructionType.LEFT -> Icons.Default.TurnLeft
                        TurnInstructionType.RIGHT -> Icons.Default.TurnRight
                        TurnInstructionType.ARRIVE -> Icons.Default.Flag
                        TurnInstructionType.STRAIGHT -> Icons.Default.ArrowUpward
                    }
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = Color.White,
                        modifier = Modifier.size(34.dp),
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = displayInstruction,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                        )
                        if (currentStep.distanceMeters > 0) {
                            Text(
                                text = if (isKn) "${currentStep.roadName} ನಲ್ಲಿ" else "on ${currentStep.roadName}",
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFFD1FAE5),
                            )
                        }
                        currentStep.cautionNote?.let { caution ->
                            Text(
                                text = if (isKn) "ಎಚ್ಚರಿಕೆ: ಮುಂದೆ ಮಧ್ಯಮ ಅಪಾಯವಿದೆ, ನಿಧಾನವಾಗಿ ಸಾಗಿರಿ." else caution,
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFFFEF08A),
                            )
                        }
                    }
                }
            }

            // Attached Google Maps "Then" next-turn sub-banner
            if (nextStep != null && !navigation.hasArrived) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(Color(0xFF065F46))
                        .padding(horizontal = 14.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (isKn) "ನಂತರ" else "Then",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFA7F3D0),
                    )
                    Text(
                        text = nextStep.roadName,
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = Color.White,
                    )
                }
            }

            Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                navigation.rerouteNotice?.let { notice ->
                    Surface(color = Color(0xFFD9F8FF), shape = RoundedCornerShape(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth().padding(8.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(Icons.Default.Refresh, contentDescription = null, tint = TealSecondary, modifier = Modifier.size(16.dp))
                            Text(notice, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold, color = NavyPrimary)
                        }
                    }
                }

                // Voice Mute, Repeat & Kannada/English Voice Language Controls
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OutlinedButton(
                        onClick = onToggleMute,
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(
                            imageVector = if (navigation.isMuted) Icons.Default.VolumeOff else Icons.Default.VolumeUp,
                            contentDescription = null,
                            modifier = Modifier.size(18.dp),
                        )
                        Spacer(Modifier.width(4.dp))
                        Text(
                            if (navigation.isMuted) {
                                if (isKn) "ಧ್ವನಿ ಆನ್" else "Unmute"
                            } else {
                                if (isKn) "ಮೌನ" else "Mute"
                            }
                        )
                    }

                    OutlinedButton(
                        onClick = onRepeatDirection,
                        enabled = !navigation.isMuted,
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(Icons.Default.Replay, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(if (isKn) "ಮತ್ತೆ ಕೇಳಿ" else "Repeat")
                    }

                    OutlinedButton(
                        onClick = onToggleLanguage,
                        modifier = Modifier.weight(1f),
                    ) {
                        Text(
                            text = if (isKn) "EN" else "ಕನ್ನಡ",
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }

                // Prominent Stop Navigation button (visible immediately without scrolling)
                Button(
                    onClick = onStopNavigation,
                    colors = ButtonDefaults.buttonColors(containerColor = DangerRed),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Icon(Icons.Default.Stop, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(if (isKn) "ಮಾರ್ಗದರ್ಶನ ನಿಲ್ಲಿಸಿ" else "Stop Navigation", fontWeight = FontWeight.Bold)
                }

                // Demo Movement & Reroute Test Controls
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    if (isSimulated && !navigation.hasArrived) {
                        Button(
                            onClick = onTogglePause,
                            colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                        ) {
                            Icon(
                                imageVector = if (navigation.isPaused) Icons.Default.PlayArrow else Icons.Default.Pause,
                                contentDescription = null,
                                modifier = Modifier.size(16.dp),
                            )
                            Spacer(Modifier.width(4.dp))
                            Text(if (navigation.isPaused) "Resume" else "Pause")
                        }
                    }
                    if (!navigation.hasArrived) {
                        Button(
                            onClick = onAdvanceDemoStep,
                            colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                        ) {
                            Icon(Icons.Default.SkipNext, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Next turn")
                        }
                    }
                    OutlinedButton(onClick = onSimulateOffRoute) {
                        Text("Simulate off-route")
                    }
                    if (!navigation.hasArrived) {
                        OutlinedButton(onClick = onSimulateBlockage) {
                            Text("Blockage ahead", color = DangerRed)
                        }
                    }
                    if (extraBlockedCount > 0) {
                        OutlinedButton(onClick = onResetBlockages) {
                            Text("Reset ($extraBlockedCount)")
                        }
                    }
                    OutlinedButton(onClick = onChangeManualStart) {
                        Text("Change start")
                    }
                }
            }
        }
    }
}

@Composable
private fun SafeRouteDemoCard(
    plan: SafeRoutePlan,
    language: AppLanguage,
    useAlternate: Boolean,
    extraBlockedCount: Int,
    onSelectAlternate: (Boolean) -> Unit,
    onStartNavigation: () -> Unit,
    onSimulateBlockage: () -> Unit,
    onResetBlockages: () -> Unit,
    onFindBestOpenShelter: () -> Unit,
    onClose: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val isKn = language == AppLanguage.KN
    val activeRoute: ComputedSafeRoute? = if (plan.status == RoutePlanStatus.OK) {
        if (useAlternate && plan.alternateRoute != null) plan.alternateRoute else plan.primaryRoute
    } else {
        null
    }

    Card(
        modifier = modifier,
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = Color.White),
        elevation = CardDefaults.cardElevation(defaultElevation = 6.dp),
    ) {
        Column(
            modifier = Modifier
                .padding(14.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Top,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Default.AltRoute,
                            contentDescription = null,
                            tint = TealSecondary,
                            modifier = Modifier.size(16.dp),
                        )
                        Text(
                            text = "DEMO ROUTING — sample road network",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = WarningAmberText,
                        )
                    }
                    Text(
                        text = activeRoute?.let { "Route to ${it.destinationShelter.name}" }
                            ?: when (plan.status) {
                                RoutePlanStatus.SHELTER_FULL -> "Shelter is full"
                                RoutePlanStatus.NO_OPEN_SHELTERS -> "No open shelters available"
                                else -> "No safe route available"
                            },
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = NavyPrimary,
                    )
                }
                IconButton(onClick = onClose) {
                    Icon(Icons.Default.Close, contentDescription = "Close route directions")
                }
            }

            plan.recalculatedReason?.let { reason ->
                Surface(
                    color = Color(0xFFD9F8FF),
                    shape = RoundedCornerShape(8.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth().padding(8.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = null, tint = TealSecondary, modifier = Modifier.size(16.dp))
                        Text(reason, style = MaterialTheme.typography.labelMedium, fontWeight = FontWeight.SemiBold, color = NavyPrimary)
                    }
                }
            }

            if (activeRoute == null) {
                Surface(
                    color = DangerContainer,
                    shape = RoundedCornerShape(8.dp),
                ) {
                    Text(
                        text = plan.explanation,
                        style = MaterialTheme.typography.bodyMedium,
                        color = DangerOnContainer,
                        modifier = Modifier.padding(10.dp),
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (plan.status == RoutePlanStatus.SHELTER_FULL || plan.status == RoutePlanStatus.NO_SAFE_ROUTE) {
                        Button(onClick = onFindBestOpenShelter) {
                            Text("Find safest open shelter")
                        }
                    }
                    if (extraBlockedCount > 0) {
                        OutlinedButton(onClick = onResetBlockages) {
                            Text("Reset blockages")
                        }
                    }
                }
            } else {
                Surface(color = SurfaceCanvas, shape = RoundedCornerShape(10.dp)) {
                    Column(modifier = Modifier.fillMaxWidth().padding(10.dp)) {
                        Text(
                            text = "${SafeRouter.formatDistance(activeRoute.totalDistanceMeters)} · ${activeRoute.estimatedWalkMinutes} min walk · ${activeRoute.estimatedDriveMinutes} min drive",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )
                        Text(
                            text = "${activeRoute.destinationShelter.availableBeds} beds open · From ${activeRoute.originLabel}",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                }

                // Phase 3 Start Navigation Primary CTA
                Button(
                    onClick = onStartNavigation,
                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Icon(Icons.Default.Navigation, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        if (isKn) "ಮಾರ್ಗದರ್ಶನ ಪ್ರಾರಂಭಿಸಿ (ಕನ್ನಡ ಧ್ವನಿ)" else "Start Navigation",
                        fontWeight = FontWeight.Bold,
                    )
                }

                if (plan.primaryRoute != null && plan.alternateRoute != null) {
                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        SegmentedButton(
                            selected = !useAlternate,
                            onClick = { onSelectAlternate(false) },
                            shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                        ) {
                            Text("Safest (${SafeRouter.formatDistance(plan.primaryRoute.totalDistanceMeters)})")
                        }
                        SegmentedButton(
                            selected = useAlternate,
                            onClick = { onSelectAlternate(true) },
                            shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                        ) {
                            Text("Alternate (${SafeRouter.formatDistance(plan.alternateRoute.totalDistanceMeters)})")
                        }
                    }
                }

                if (activeRoute.avoidedHazardNames.isNotEmpty()) {
                    Surface(color = DangerContainer.copy(alpha = 0.65f), shape = RoundedCornerShape(8.dp)) {
                        Text(
                            text = "Avoiding confirmed blockages: ${activeRoute.avoidedHazardNames.joinToString(", ")}",
                            style = MaterialTheme.typography.labelMedium,
                            color = DangerOnContainer,
                            modifier = Modifier.fillMaxWidth().padding(8.dp),
                        )
                    }
                }

                if (activeRoute.cautionNotes.isNotEmpty()) {
                    Surface(color = WarningAmberBg, shape = RoundedCornerShape(8.dp)) {
                        Text(
                            text = "Route caution: ${activeRoute.cautionNotes.joinToString(" · ")}",
                            style = MaterialTheme.typography.labelMedium,
                            color = WarningAmberText,
                            modifier = Modifier.fillMaxWidth().padding(8.dp),
                        )
                    }
                }

                Text(
                    text = if (isKn) {
                        "ಹಂತ-ಹಂತದ ದಿಕ್ಕುಗಳು (${activeRoute.steps.size})"
                    } else {
                        "Written directions (${activeRoute.steps.size} steps)"
                    },
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                activeRoute.steps.forEach { step ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(SurfaceCanvas, RoundedCornerShape(8.dp))
                            .padding(8.dp),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.Top,
                    ) {
                        val icon = when (step.turn) {
                            TurnInstructionType.START -> Icons.Default.Navigation
                            TurnInstructionType.LEFT -> Icons.Default.TurnLeft
                            TurnInstructionType.RIGHT -> Icons.Default.TurnRight
                            TurnInstructionType.ARRIVE -> Icons.Default.Flag
                            TurnInstructionType.STRAIGHT -> Icons.Default.ArrowUpward
                        }
                        Icon(
                            imageVector = icon,
                            contentDescription = null,
                            tint = if (step.turn == TurnInstructionType.ARRIVE) SafeGreen else TealSecondary,
                            modifier = Modifier.size(18.dp),
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                NavigationEngine.localizedStepInstruction(step, language),
                                style = MaterialTheme.typography.bodySmall,
                            )
                            if (step.distanceMeters > 0) {
                                Text(
                                    text = buildString {
                                        append(
                                            if (isKn) {
                                                NavigationEngine.formatKannadaDistance(step.distanceMeters)
                                            } else {
                                                SafeRouter.formatDistance(step.distanceMeters)
                                            }
                                        )
                                        step.cautionNote?.let { append(" · $it") }
                                    },
                                    style = MaterialTheme.typography.labelSmall,
                                    color = Color(0xFF44474C),
                                )
                            }
                        }
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OutlinedButton(
                        onClick = onSimulateBlockage,
                        enabled = activeRoute.roadSegmentIds.isNotEmpty(),
                    ) {
                        Icon(Icons.Default.Warning, contentDescription = null, tint = DangerRed, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Simulate blockage", color = DangerRed)
                    }
                    if (extraBlockedCount > 0) {
                        OutlinedButton(onClick = onResetBlockages) {
                            Text("Reset ($extraBlockedCount)")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun EmergencyPlaceList(
    places: List<EmergencyPlace>,
    onSelectPlace: (EmergencyPlace) -> Unit,
) {
    if (places.isEmpty()) {
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Text("No sample places match your search or filters.")
        }
        return
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        items(places, key = { it.id }) { place ->
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { onSelectPlace(place) },
                colors = CardDefaults.cardColors(containerColor = Color.White),
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(place.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    val summary = when (place) {
                        is ShelterPlace -> "${place.status.name} · ${place.availableBeds}/${place.totalBeds} beds available"
                        is RoadHazardPlace -> "${place.hazardType} · ${place.severity.name} · ${place.confirmation.name}"
                        is SafeAreaPlace -> "Safe area · ${place.capacityEstimate}"
                    }
                    Text(summary, style = MaterialTheme.typography.bodyMedium)
                    Text("${place.address} · ${place.lastUpdated}", style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}

@Composable
private fun PlaceDetailContent(
    place: EmergencyPlace,
    onRouteToShelter: (ShelterPlace) -> Unit,
    onFindBestOpenShelter: () -> Unit,
    onClose: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Text(place.name, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Text("${place.address} · ${place.lastUpdated}", style = MaterialTheme.typography.bodyMedium)

        when (place) {
            is ShelterPlace -> {
                Text(
                    "Status: ${place.status.name} (${place.availableBeds} of ${place.totalBeds} beds available)",
                    fontWeight = FontWeight.SemiBold,
                )
                Text("Supplies: ${place.supplies.joinToString(", ")}")
                Text(place.accessibilityNote, style = MaterialTheme.typography.bodySmall)

                Spacer(Modifier.height(4.dp))
                if (SafeRouter.isShelterEligible(place)) {
                    Button(
                        onClick = { onRouteToShelter(place) },
                        colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Icon(Icons.Default.Directions, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text("View safe route (Demo)")
                    }
                } else {
                    Surface(color = WarningAmberBg, shape = RoundedCornerShape(8.dp)) {
                        Text(
                            text = "This shelter is full (0 beds available). Safe routing only routes to open shelters with available beds.",
                            style = MaterialTheme.typography.bodySmall,
                            color = WarningAmberText,
                            modifier = Modifier.fillMaxWidth().padding(10.dp),
                        )
                    }
                    Button(
                        onClick = onFindBestOpenShelter,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Find safest open shelter instead")
                    }
                }
            }
            is RoadHazardPlace -> {
                Text(
                    "${place.hazardType} · Severity: ${place.severity.name} · ${place.confirmation.name}",
                    fontWeight = FontWeight.SemiBold,
                    color = DangerRed,
                )
                Text(place.advisory)
                Text("Reported: ${place.reportedAt}", style = MaterialTheme.typography.bodySmall)
            }
            is SafeAreaPlace -> {
                Text(place.elevationNote, fontWeight = FontWeight.SemiBold, color = SafeGreen)
                Text("Facilities: ${place.facilities.joinToString(", ")}")
                Text(place.capacityEstimate, style = MaterialTheme.typography.bodySmall)
            }
        }

        Spacer(Modifier.height(4.dp))
        OutlinedButton(onClick = onClose, modifier = Modifier.fillMaxWidth()) {
            Text("Done")
        }
        Spacer(Modifier.height(16.dp))
    }
}

@Composable
private fun OfflineDirectoryDialog(
    state: EmergencyMapUiState,
    onRefreshShelters: () -> Unit,
    onSaveContact: (EmergencyContact) -> Unit,
    onAddContact: (label: String, role: String, phoneNumber: String, note: String) -> Unit,
    onResetContacts: () -> Unit,
    onToggleOffline: () -> Unit,
    onToggleStale: () -> Unit,
    onToggleAllSheltersFull: () -> Unit,
    onToggleMissingMapKey: () -> Unit,
    onResetDemoStates: () -> Unit,
    onDismiss: () -> Unit,
) {
    var editingContactId by remember { mutableStateOf<String?>(null) }
    var editLabel by remember { mutableStateOf("") }
    var editPhone by remember { mutableStateOf("") }
    var editNote by remember { mutableStateOf("") }

    var showAddForm by remember { mutableStateOf(false) }
    var newLabel by remember { mutableStateOf("") }
    var newRole by remember { mutableStateOf("") }
    var newPhone by remember { mutableStateOf("") }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Column {
                Text("Offline Directory & Contacts", fontWeight = FontWeight.Bold)
                Text(
                    text = "Saved locally on this device · DEMO DATA",
                    style = MaterialTheme.typography.labelSmall,
                    color = TealSecondary,
                )
            }
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 520.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                // Mandatory offline Google basemap disclaimer
                Surface(
                    color = Color(0xFFE0F2FE),
                    shape = RoundedCornerShape(10.dp),
                ) {
                    Column(modifier = Modifier.padding(10.dp)) {
                        Text(
                            text = "Important: Live Google Map vs. Saved Details",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = OfflineCacheLogic.OFFLINE_BASEMAP_DISCLAIMER,
                            style = MaterialTheme.typography.bodySmall,
                            color = NavyPrimary,
                        )
                    }
                }

                // Active plain-language failure/readiness notices
                if (state.activeFailureNotices.isNotEmpty()) {
                    Text(
                        text = "Current Status & Alerts",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                    )
                    state.activeFailureNotices.forEach { notice: FailureStateNotice ->
                        val bg = when (notice.severity) {
                            FailureStateSeverity.DANGER -> DangerContainer
                            FailureStateSeverity.WARNING -> WarningAmberBg
                            FailureStateSeverity.INFO -> SurfaceCanvas
                        }
                        val fg = when (notice.severity) {
                            FailureStateSeverity.DANGER -> DangerOnContainer
                            FailureStateSeverity.WARNING -> WarningAmberText
                            FailureStateSeverity.INFO -> NavyPrimary
                        }
                        Surface(color = bg, shape = RoundedCornerShape(10.dp)) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(10.dp),
                                verticalArrangement = Arrangement.spacedBy(3.dp),
                            ) {
                                Text(notice.title, fontWeight = FontWeight.Bold, color = fg)
                                Text(notice.message, style = MaterialTheme.typography.bodySmall, color = fg)
                                notice.actionHint?.let { hint ->
                                    Text(
                                        text = hint,
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.SemiBold,
                                        color = fg,
                                    )
                                }
                            }
                        }
                    }
                }

                // Saved Shelter Directory section
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Saved Shelter Directory",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "Last saved ${state.shelterFreshness.formattedTimestamp} (${state.shelterFreshness.relativeAgeLabel})",
                            style = MaterialTheme.typography.labelSmall,
                            color = if (state.shelterFreshness.isStale) WarningAmberText else NavyPrimary,
                        )
                    }
                    OutlinedButton(
                        onClick = onRefreshShelters,
                        enabled = state.effectiveOnline,
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 6.dp),
                    ) {
                        Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Refresh")
                    }
                }

                state.shelterFreshness.warningMessage?.let { warning ->
                    Surface(color = WarningAmberBg, shape = RoundedCornerShape(8.dp)) {
                        Text(
                            text = warning,
                            style = MaterialTheme.typography.bodySmall,
                            color = WarningAmberText,
                            modifier = Modifier.fillMaxWidth().padding(8.dp),
                        )
                    }
                }

                state.cachedShelters.shelters.forEach { shelter ->
                    Card(
                        colors = CardDefaults.cardColors(containerColor = SurfaceCanvas),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(modifier = Modifier.padding(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Text(shelter.name, fontWeight = FontWeight.Bold)
                                Text(
                                    text = if (shelter.status == ShelterStatus.OPEN) {
                                        "OPEN · ${shelter.availableBeds} beds"
                                    } else {
                                        "FULL · 0 beds"
                                    },
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = if (shelter.status == ShelterStatus.OPEN) SafeGreen else DangerRed,
                                )
                            }
                            Text(shelter.address, style = MaterialTheme.typography.bodySmall)
                            Text(
                                text = "Supplies: ${shelter.supplies.joinToString(", ")}",
                                style = MaterialTheme.typography.labelSmall,
                            )
                        }
                    }
                }

                // Editable Emergency Contacts section (no invented official numbers)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Local Emergency Contacts",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "Editable placeholders — enter verified local numbers only",
                            style = MaterialTheme.typography.labelSmall,
                        )
                    }
                    TextButton(onClick = { showAddForm = !showAddForm }) {
                        Text(if (showAddForm) "Cancel" else "+ Add")
                    }
                }

                if (showAddForm) {
                    Card(colors = CardDefaults.cardColors(containerColor = SurfaceCanvas)) {
                        Column(
                            modifier = Modifier.padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            OutlinedTextField(
                                value = newLabel,
                                onValueChange = { newLabel = it },
                                label = { Text("Contact name") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            OutlinedTextField(
                                value = newRole,
                                onValueChange = { newRole = it },
                                label = { Text("Role (e.g., Flood helpline)") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            OutlinedTextField(
                                value = newPhone,
                                onValueChange = { newPhone = it },
                                label = { Text("Verified phone number") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            Button(
                                onClick = {
                                    onAddContact(newLabel, newRole, newPhone, "Verified local contact added on device.")
                                    newLabel = ""
                                    newRole = ""
                                    newPhone = ""
                                    showAddForm = false
                                },
                                enabled = newLabel.isNotBlank() && newPhone.isNotBlank(),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text("Save new contact")
                            }
                        }
                    }
                }

                state.cachedContacts.contacts.forEach { contact ->
                    val isEditing = editingContactId == contact.id
                    Card(
                        colors = CardDefaults.cardColors(
                            containerColor = if (contact.isPlaceholder) WarningAmberBg.copy(alpha = 0.45f) else SurfaceCanvas,
                        ),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            if (isEditing) {
                                OutlinedTextField(
                                    value = editLabel,
                                    onValueChange = { editLabel = it },
                                    label = { Text("Contact label") },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth(),
                                )
                                OutlinedTextField(
                                    value = editPhone,
                                    onValueChange = { editPhone = it },
                                    label = { Text("Verified local number") },
                                    singleLine = true,
                                    modifier = Modifier.fillMaxWidth(),
                                )
                                OutlinedTextField(
                                    value = editNote,
                                    onValueChange = { editNote = it },
                                    label = { Text("Note") },
                                    modifier = Modifier.fillMaxWidth(),
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    Button(
                                        onClick = {
                                            onSaveContact(
                                                contact.copy(
                                                    label = editLabel.trim().ifEmpty { contact.label },
                                                    phoneNumber = editPhone.trim(),
                                                    note = editNote.trim(),
                                                )
                                            )
                                            editingContactId = null
                                        },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Icon(Icons.Default.Save, contentDescription = null, modifier = Modifier.size(16.dp))
                                        Spacer(Modifier.width(4.dp))
                                        Text("Save")
                                    }
                                    OutlinedButton(
                                        onClick = { editingContactId = null },
                                        modifier = Modifier.weight(1f),
                                    ) {
                                        Text("Cancel")
                                    }
                                }
                            } else {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(contact.label, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                                    IconButton(
                                        onClick = {
                                            editingContactId = contact.id
                                            editLabel = contact.label
                                            editPhone = contact.phoneNumber
                                            editNote = contact.note
                                        },
                                    ) {
                                        Icon(Icons.Default.Edit, contentDescription = "Edit ${contact.label}", modifier = Modifier.size(18.dp))
                                    }
                                }
                                Text(
                                    text = contact.phoneNumber,
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.SemiBold,
                                    color = if (contact.isPlaceholder) WarningAmberText else TealSecondary,
                                )
                                Text(
                                    text = if (contact.isPlaceholder) {
                                        "Editable placeholder — replace with verified local contact"
                                    } else {
                                        contact.note
                                    },
                                    style = MaterialTheme.typography.labelSmall,
                                )
                            }
                        }
                    }
                }

                OutlinedButton(
                    onClick = onResetContacts,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Reset contacts to placeholders")
                }

                // Demo Failure-State Test Controls (for student evaluation)
                Text(
                    text = "Demo Failure-State Controls",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                )
                DemoFailureToggleRow("Simulate no internet", state.simulateOffline, onToggleOffline)
                DemoFailureToggleRow("Simulate stale saved data (> 3h old)", state.simulateStaleCache, onToggleStale)
                DemoFailureToggleRow("Simulate all shelters full", state.simulateAllSheltersFull, onToggleAllSheltersFull)
                DemoFailureToggleRow("Simulate missing Google Maps key", state.simulateMissingMapKey, onToggleMissingMapKey)
                OutlinedButton(
                    onClick = onResetDemoStates,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Reset demo failure states")
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) {
                Text("Close")
            }
        },
    )
}

@Composable
private fun DemoFailureToggleRow(
    label: String,
    checked: Boolean,
    onToggle: () -> Unit,
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodySmall,
            modifier = Modifier.weight(1f),
        )
        Switch(
            checked = checked,
            onCheckedChange = { onToggle() },
        )
    }
}

