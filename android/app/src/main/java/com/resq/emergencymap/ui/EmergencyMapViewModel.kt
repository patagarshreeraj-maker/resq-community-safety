package com.resq.emergencymap.ui

import androidx.lifecycle.ViewModel
import com.resq.emergencymap.BuildConfig
import com.resq.emergencymap.data.ActiveNavigationState
import com.resq.emergencymap.data.AlertAreaSelection
import com.resq.emergencymap.data.AlertFilterMode
import com.resq.emergencymap.data.AlertFreshness
import com.resq.emergencymap.data.AlertLogic
import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.CacheFreshness
import com.resq.emergencymap.data.CachedContactsDirectory
import com.resq.emergencymap.data.CachedShelterDirectory
import com.resq.emergencymap.data.ComputedSafeRoute
import com.resq.emergencymap.data.CoordinatorReviewDecision
import com.resq.emergencymap.data.EmergencyAlert
import com.resq.emergencymap.data.EmergencyContact
import com.resq.emergencymap.data.EmergencyPlace
import com.resq.emergencymap.data.FailureStateNotice
import com.resq.emergencymap.data.GeoCoordinate
import com.resq.emergencymap.data.HazardReportCategory
import com.resq.emergencymap.data.HazardReportDraft
import com.resq.emergencymap.data.HazardReportFlowStep
import com.resq.emergencymap.data.HazardReportLogic
import com.resq.emergencymap.data.HazardReportStatus
import com.resq.emergencymap.data.LocalHazardReportStore
import com.resq.emergencymap.data.MainAppTab
import com.resq.emergencymap.data.MapDisplayType
import com.resq.emergencymap.data.NavigationGuidanceMode
import com.resq.emergencymap.data.OfflineAlertCache
import com.resq.emergencymap.data.OfflineCacheLogic
import com.resq.emergencymap.data.OfflineEmergencyCache
import com.resq.emergencymap.data.PlaceCategory
import com.resq.emergencymap.data.PrivateReportMedia
import com.resq.emergencymap.data.PublicPendingReportPin
import com.resq.emergencymap.data.ResidentHazardReport
import com.resq.emergencymap.data.RoadHazardPlace
import com.resq.emergencymap.data.RoadIntersection
import com.resq.emergencymap.data.RoutePlanStatus
import com.resq.emergencymap.data.SafeAreaPlace
import com.resq.emergencymap.data.SafeRoutePlan
import com.resq.emergencymap.data.SampleAlertRepository
import com.resq.emergencymap.data.SampleMapRepository
import com.resq.emergencymap.data.LocalDemoResqBackend
import com.resq.emergencymap.data.LocalSosStore
import com.resq.emergencymap.data.PersistedSosState
import com.resq.emergencymap.data.ResidentSosProfile
import com.resq.emergencymap.data.ResqResidentBackend
import com.resq.emergencymap.data.ShelterPlace
import com.resq.emergencymap.data.ShelterStatus
import com.resq.emergencymap.data.SosHelpType
import com.resq.emergencymap.data.SosLifecycleStatus
import com.resq.emergencymap.data.SosLocationSource
import com.resq.emergencymap.data.SosLogic
import com.resq.emergencymap.data.SosRequest
import com.resq.emergencymap.data.SosResponderRole
import com.resq.emergencymap.data.SosSubTab
import com.resq.emergencymap.data.StartingLocation
import com.resq.emergencymap.data.ViewMode
import com.resq.emergencymap.routing.NavigationEngine
import com.resq.emergencymap.routing.SafeRouter
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

private sealed interface RoutingTarget {
    data object BestOpenShelter : RoutingTarget
    data class SpecificShelter(val shelterId: String) : RoutingTarget
}

data class EmergencyMapUiState(
    val searchQuery: String = "",
    val showShelters: Boolean = true,
    val showHazards: Boolean = true,
    val showSafeAreas: Boolean = true,
    val viewMode: ViewMode = ViewMode.MAP,
    val mapDisplayType: MapDisplayType = MapDisplayType.NORMAL,
    val selectedPlace: EmergencyPlace? = null,
    val startingLocation: StartingLocation? = null,
    val showManualLocationDialog: Boolean = false,
    val manualLocationMessage: String = "",
    val zoom: Float = 1f,
    val bearingDegrees: Float = 0f,
    // Phase 2 — Demo Safe Routing state
    val routePlan: SafeRoutePlan? = null,
    val useAlternateRoute: Boolean = false,
    val extraBlockedRoadIds: Set<String> = emptySet(),
    // Phase 3 — Active Navigation & Voice Guidance state
    val navigation: ActiveNavigationState? = null,
    val pendingStartNavigation: Boolean = false,
    val isVoiceMuted: Boolean = false,
    // Phase 4 — Offline Cache, Editable Contacts & Failure States
    val deviceOnline: Boolean = true,
    val simulateOffline: Boolean = false,
    val simulateStaleCache: Boolean = false,
    val simulateAllSheltersFull: Boolean = false,
    val simulateMissingMapKey: Boolean = false,
    val locationPermissionDenied: Boolean = false,
    val showOfflineDirectoryDialog: Boolean = false,
    val cachedShelters: CachedShelterDirectory = CachedShelterDirectory(
        savedAtEpochMs = System.currentTimeMillis(),
        sourceLabel = "DEMO DATA — sample shelter directory",
        shelters = SampleMapRepository.places.filterIsInstance<ShelterPlace>(),
    ),
    val cachedContacts: CachedContactsDirectory = CachedContactsDirectory(
        savedAtEpochMs = System.currentTimeMillis(),
        contacts = OfflineCacheLogic.defaultPlaceholderContacts,
    ),
    // Emergency Alerts (v1 In-App Demo Edition) state
    val activeTab: MainAppTab = MainAppTab.HOME,
    val language: AppLanguage = AppLanguage.EN,
    val alerts: List<EmergencyAlert> = SampleAlertRepository.buildInitialDemoAlerts(),
    val readAlertIds: Set<String> = emptySet(),
    val alertsLastCheckedEpochMs: Long = System.currentTimeMillis(),
    val alertFilterMode: AlertFilterMode = AlertFilterMode.MY_AREA,
    val selectedAlertId: String? = null,
    val focusedMapAlertId: String? = null,
    val areaSelection: AlertAreaSelection = AlertAreaSelection(
        primaryAreaId = SampleAlertRepository.DEFAULT_PRIMARY_AREA_ID,
    ),
    val showVillagePickerDialog: Boolean = false,
    val showResidentProfileDialog: Boolean = false,
    val lastReportUploadError: String? = null,
    // Resident "Report a hazard" (Stage 1 local demo only) — strictly isolated from routing & alerts
    val residentReports: List<ResidentHazardReport> = HazardReportLogic.ensureSampleIncomingReports(emptyList()),
    val showReportHazardDialog: Boolean = false,
    val reportHazardStep: HazardReportFlowStep = HazardReportFlowStep.FORM,
    val reportDraft: HazardReportDraft = HazardReportDraft(),
    val lastSavedReport: ResidentHazardReport? = null,
    val isPinPickerActive: Boolean = false,
    val pendingGpsForReport: Boolean = false,
    val reportGpsMessage: String? = null,
    val selectedPendingReportId: String? = null,
    // My Reports screen state
    val selectedMyReportId: String? = null,
    val myReportsStatusFilter: HazardReportStatus? = null,
    // Prototype Coordinator Review screen state (no real staff auth or server)
    val selectedCoordinatorReportId: String? = null,
    // Resident SOS, Trusted Contacts & Responder SOS state (local demo only; exact coords scrubbed when inactive)
    val sosState: PersistedSosState = PersistedSosState(
        requests = SosLogic.buildSampleIncomingSosRequests(),
    ),
    val sosSubTab: SosSubTab = SosSubTab.STATUS,
    val isSosPinPickerActive: Boolean = false,
    val pendingGpsForSos: Boolean = false,
    val sosGpsMessage: String? = null,
    val showSimulatedCall112Dialog: Boolean = false,
) {
    val effectiveOnline: Boolean
        get() = deviceOnline && !simulateOffline

    val effectiveHasMapKey: Boolean
        get() = BuildConfig.HAS_MAPS_API_KEY && !simulateMissingMapKey

    val effectivePlaces: List<EmergencyPlace>
        get() = if (!simulateAllSheltersFull) {
            SampleMapRepository.places
        } else {
            SampleMapRepository.places.map { place ->
                if (place is ShelterPlace) {
                    place.copy(
                        status = ShelterStatus.FULL,
                        availableBeds = 0,
                        accessibilityNote = "Demo failure state: all shelters currently marked full.",
                    )
                } else {
                    place
                }
            }
        }

    val openShelterCount: Int
        get() = effectivePlaces
            .filterIsInstance<ShelterPlace>()
            .count { SafeRouter.isShelterEligible(it) }

    val shelterFreshness: CacheFreshness
        get() {
            val now = System.currentTimeMillis()
            val effectiveSavedAt = if (simulateStaleCache) {
                now - 210L * 60_000L
            } else {
                cachedShelters.savedAtEpochMs
            }
            return OfflineCacheLogic.evaluateCacheFreshness(effectiveSavedAt, now)
        }

    val contactsFreshness: CacheFreshness
        get() = OfflineCacheLogic.evaluateCacheFreshness(cachedContacts.savedAtEpochMs)

    val filteredAlerts: List<EmergencyAlert>
        get() = AlertLogic.filterAlerts(
            alerts = alerts,
            filterMode = alertFilterMode,
            monitoredAreaIds = areaSelection.monitoredAreaIds,
        )

    val unreadAlertsCount: Int
        get() = AlertLogic.countUnreadActiveAlerts(alerts, readAlertIds)

    val selectedAlert: EmergencyAlert?
        get() = selectedAlertId?.let { id -> alerts.firstOrNull { it.id == id } }

    val focusedMapAlert: EmergencyAlert?
        get() = focusedMapAlertId?.let { id -> alerts.firstOrNull { it.id == id } }

    /** Resident's own reports (excludes sample incoming coordinator demo reports). */
    val residentOwnReports: List<ResidentHazardReport>
        get() = HazardReportLogic.getResidentOwnReports(residentReports)

    /** Incoming non-draft reports visible to prototype Coordinator Review staff. */
    val coordinatorIncomingReports: List<ResidentHazardReport>
        get() = HazardReportLogic.getCoordinatorIncomingReports(residentReports)

    val coordinatorPendingCount: Int
        get() = coordinatorIncomingReports.count {
            it.status == HazardReportStatus.PENDING_REVIEW || it.status == HazardReportStatus.WAITING_TO_SEND
        }

    /** Privacy-safe map pins — excludes Draft/Not confirmed/Duplicate and strips all private photo/video URIs. */
    val pendingReportPins: List<PublicPendingReportPin>
        get() = residentReports.mapNotNull { HazardReportLogic.toPublicPendingPin(it) }

    val selectedPendingReportPin: PublicPendingReportPin?
        get() = selectedPendingReportId?.let { id -> pendingReportPins.firstOrNull { it.id == id } }

    val filteredMyReports: List<ResidentHazardReport>
        get() = HazardReportLogic.filterReportsByStatus(residentOwnReports, myReportsStatusFilter)

    val selectedMyReport: ResidentHazardReport?
        get() = selectedMyReportId?.let { id -> residentOwnReports.firstOrNull { it.id == id } }

    val activeResidentSos: SosRequest?
        get() = SosLogic.getActiveResidentSos(sosState.requests)

    val residentSosHistory: List<SosRequest>
        get() = SosLogic.getResidentSosHistory(sosState.requests)

    val alertFreshness: AlertFreshness
        get() {
            val now = System.currentTimeMillis()
            val effectiveChecked = if (simulateStaleCache) {
                now - 48L * 60_000L
            } else {
                alertsLastCheckedEpochMs
            }
            return AlertLogic.evaluateAlertFreshness(effectiveChecked, now)
        }

    val activeFailureNotices: List<FailureStateNotice>
        get() = OfflineCacheLogic.buildActiveFailureNotices(
            isOnline = effectiveOnline,
            hasMapsApiKey = effectiveHasMapKey,
            locationDenied = locationPermissionDenied,
            shelterFreshness = shelterFreshness,
            routePlanStatus = routePlan?.status,
            openShelterCount = openShelterCount,
            isBackendConfigured = false,
            trustedSosContactsCount = cachedContacts.contacts.count { it.isTrustedSosContact },
            failedReportUploadMessage = lastReportUploadError,
        )

    val activeRoute: ComputedSafeRoute?
        get() {
            val plan = routePlan ?: return null
            if (plan.status != RoutePlanStatus.OK) return null
            return if (useAlternateRoute && plan.alternateRoute != null) {
                plan.alternateRoute
            } else {
                plan.primaryRoute
            }
        }

    val secondaryRoute: ComputedSafeRoute?
        get() {
            if (navigation?.isActive == true) return null
            val plan = routePlan ?: return null
            if (plan.status != RoutePlanStatus.OK || plan.primaryRoute == null || plan.alternateRoute == null) {
                return null
            }
            return if (useAlternateRoute) plan.primaryRoute else plan.alternateRoute
        }

    val filteredPlaces: List<EmergencyPlace>
        get() {
            val q = searchQuery.trim().lowercase()
            return effectivePlaces.filter { place ->
                val categoryEnabled = when (place.category) {
                    PlaceCategory.SHELTERS -> showShelters
                    PlaceCategory.HAZARDS -> showHazards
                    PlaceCategory.SAFE_AREAS -> showSafeAreas
                }
                if (!categoryEnabled) return@filter false
                if (q.isEmpty()) return@filter true

                val fields = buildList {
                    add(place.name)
                    add(place.address)
                    when (place) {
                        is ShelterPlace -> {
                            add("shelter")
                            add(place.status.name)
                            addAll(place.supplies)
                        }
                        is RoadHazardPlace -> {
                            add("hazard")
                            add(place.hazardType)
                            add(place.severity.name)
                            add(place.confirmation.name)
                        }
                        is SafeAreaPlace -> {
                            add("safe area")
                            add(place.elevationNote)
                            addAll(place.facilities)
                        }
                    }
                }
                fields.any { it.lowercase().contains(q) }
            }
        }
}

class EmergencyMapViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(EmergencyMapUiState())
    val uiState: StateFlow<EmergencyMapUiState> = _uiState.asStateFlow()

    private var activeRoutingTarget: RoutingTarget? = null
    private var speakCounter = 0
    private var offlineCache: OfflineEmergencyCache? = null
    private var offlineAlertCache: OfflineAlertCache? = null
    private var hazardReportStore: LocalHazardReportStore? = null
    private var localSosStore: LocalSosStore? = null
    private val resqBackend: ResqResidentBackend = LocalDemoResqBackend()

    private val defaultOriginCoordinate = GeoCoordinate(15.3585, 75.1305, 0.52f, 0.72f)
    private val defaultOriginLabel = "Central Bus Stand (sample center)"

    // --- Phase 4: Offline Cache, Editable Contacts & Failure State Actions ---

    fun attachCache(cache: OfflineEmergencyCache) {
        if (offlineCache != null) return
        offlineCache = cache
        val savedShelters = cache.loadShelterDirectory() ?: cache.saveShelterDirectory(
            shelters = SampleMapRepository.places.filterIsInstance<ShelterPlace>(),
        )
        val savedContacts = cache.loadEmergencyContacts() ?: cache.saveEmergencyContacts(
            contacts = OfflineCacheLogic.defaultPlaceholderContacts,
        )
        val savedLanguage = cache.loadPreferredLanguage()
        _uiState.update {
            it.copy(
                cachedShelters = savedShelters,
                cachedContacts = savedContacts,
                language = savedLanguage,
            )
        }
    }

    fun setDeviceOnline(isOnline: Boolean) {
        _uiState.update { it.copy(deviceOnline = isOnline) }
    }

    fun openOfflineDirectory() {
        _uiState.update { it.copy(showOfflineDirectoryDialog = true) }
    }

    fun dismissOfflineDirectory() {
        _uiState.update { it.copy(showOfflineDirectoryDialog = false) }
    }

    fun refreshSavedShelters() {
        _uiState.update { state ->
            if (!state.effectiveOnline) return@update state
            val shelters = state.effectivePlaces.filterIsInstance<ShelterPlace>()
            val updated = offlineCache?.saveShelterDirectory(shelters)
                ?: CachedShelterDirectory(
                    savedAtEpochMs = System.currentTimeMillis(),
                    sourceLabel = "DEMO DATA — sample shelter directory",
                    shelters = shelters,
                )
            state.copy(
                cachedShelters = updated,
                simulateStaleCache = false,
            )
        }
    }

    fun saveEmergencyContact(updatedContact: EmergencyContact) {
        _uiState.update { state ->
            val nextList = state.cachedContacts.contacts.map { existing ->
                if (existing.id == updatedContact.id) {
                    updatedContact.copy(
                        isPlaceholder = OfflineCacheLogic.isPlaceholderPhoneNumber(updatedContact.phoneNumber),
                    )
                } else {
                    existing
                }
            }
            val saved = offlineCache?.saveEmergencyContacts(nextList)
                ?: CachedContactsDirectory(System.currentTimeMillis(), nextList)
            val syncedSos = syncActiveSosContacts(state.sosState, nextList, !state.effectiveOnline)
            state.copy(cachedContacts = saved, sosState = syncedSos)
        }
    }

    fun addEmergencyContact(
        label: String,
        role: String,
        phoneNumber: String,
        note: String,
        isTrustedSosContact: Boolean = false,
        shareExactLocationOnSos: Boolean = false,
        relationship: String = "",
    ) {
        val cleanLabel = label.trim()
        val cleanPhone = phoneNumber.trim()
        if (cleanLabel.isEmpty() || cleanPhone.isEmpty()) return
        _uiState.update { state ->
            val newContact = EmergencyContact(
                id = "contact-custom-${System.currentTimeMillis()}",
                label = cleanLabel,
                role = role.trim().ifEmpty { "Local verified contact" },
                phoneNumber = cleanPhone,
                note = note.trim().ifEmpty { "Added locally on this device." },
                isPlaceholder = OfflineCacheLogic.isPlaceholderPhoneNumber(cleanPhone),
                isTrustedSosContact = isTrustedSosContact,
                shareExactLocationOnSos = if (isTrustedSosContact) shareExactLocationOnSos else false,
                relationship = relationship.trim(),
            )
            val nextList = state.cachedContacts.contacts + newContact
            val saved = offlineCache?.saveEmergencyContacts(nextList)
                ?: CachedContactsDirectory(System.currentTimeMillis(), nextList)
            val syncedSos = syncActiveSosContacts(state.sosState, nextList, !state.effectiveOnline)
            state.copy(cachedContacts = saved, sosState = syncedSos)
        }
    }

    fun deleteEmergencyContact(contactId: String) {
        _uiState.update { state ->
            val nextList = state.cachedContacts.contacts.filterNot { it.id == contactId }
            val saved = offlineCache?.saveEmergencyContacts(nextList)
                ?: CachedContactsDirectory(System.currentTimeMillis(), nextList)
            val syncedSos = syncActiveSosContacts(state.sosState, nextList, !state.effectiveOnline)
            state.copy(cachedContacts = saved, sosState = syncedSos)
        }
    }

    fun resetEmergencyContacts() {
        _uiState.update { state ->
            val saved = offlineCache?.saveEmergencyContacts(OfflineCacheLogic.defaultPlaceholderContacts)
                ?: CachedContactsDirectory(System.currentTimeMillis(), OfflineCacheLogic.defaultPlaceholderContacts)
            val syncedSos = syncActiveSosContacts(state.sosState, saved.contacts, !state.effectiveOnline)
            state.copy(cachedContacts = saved, sosState = syncedSos)
        }
    }

    fun toggleSimulateOffline() {
        _uiState.update { it.copy(simulateOffline = !it.simulateOffline) }
    }

    fun toggleSimulateStaleCache() {
        _uiState.update { it.copy(simulateStaleCache = !it.simulateStaleCache) }
    }

    fun toggleSimulateAllSheltersFull() {
        _uiState.update { state ->
            val nextFull = !state.simulateAllSheltersFull
            val nextState = state.copy(simulateAllSheltersFull = nextFull)
            val updatedPlan = computePlan(
                target = activeRoutingTarget,
                start = nextState.startingLocation,
                blockedIds = nextState.extraBlockedRoadIds,
                places = nextState.effectivePlaces,
                recalculatedReason = if (nextFull) {
                    "All shelters are currently marked full in this demo failure state."
                } else {
                    "Shelter availability restored in sample data."
                },
            )
            nextState.copy(
                routePlan = updatedPlan ?: nextState.routePlan,
                navigation = if (nextFull) null else nextState.navigation,
            )
        }
    }

    fun toggleSimulateMissingMapKey() {
        _uiState.update { it.copy(simulateMissingMapKey = !it.simulateMissingMapKey) }
    }

    fun resetDemoFailureStates() {
        _uiState.update { state ->
            val resetState = state.copy(
                simulateOffline = false,
                simulateStaleCache = false,
                simulateAllSheltersFull = false,
                simulateMissingMapKey = false,
            )
            val updatedPlan = computePlan(
                target = activeRoutingTarget,
                start = resetState.startingLocation,
                blockedIds = resetState.extraBlockedRoadIds,
                places = resetState.effectivePlaces,
                recalculatedReason = "Demo failure states reset.",
            )
            resetState.copy(routePlan = updatedPlan ?: resetState.routePlan)
        }
    }

    fun updateSearch(query: String) {
        _uiState.update { it.copy(searchQuery = query) }
    }

    fun toggleCategory(category: PlaceCategory) {
        _uiState.update { state ->
            when (category) {
                PlaceCategory.SHELTERS -> state.copy(showShelters = !state.showShelters)
                PlaceCategory.HAZARDS -> state.copy(showHazards = !state.showHazards)
                PlaceCategory.SAFE_AREAS -> state.copy(showSafeAreas = !state.showSafeAreas)
            }
        }
    }

    fun setViewMode(mode: ViewMode) {
        _uiState.update { it.copy(viewMode = mode) }
    }

    fun toggleMapDisplayType() {
        _uiState.update { state ->
            state.copy(
                mapDisplayType = if (state.mapDisplayType == MapDisplayType.NORMAL) {
                    MapDisplayType.SATELLITE
                } else {
                    MapDisplayType.NORMAL
                }
            )
        }
    }

    fun selectPlace(place: EmergencyPlace?) {
        _uiState.update { it.copy(selectedPlace = place) }
    }

    fun adjustZoom(delta: Float) {
        _uiState.update { it.copy(zoom = (it.zoom + delta).coerceIn(0.85f, 2.0f)) }
    }

    fun toggleCompassNorth() {
        _uiState.update { state ->
            state.copy(bearingDegrees = if (state.bearingDegrees == 0f) 25f else 0f)
        }
    }

    fun recenter() {
        _uiState.update { it.copy(zoom = 1f, bearingDegrees = 0f) }
    }

    fun onGpsLocationResolved(lat: Double, lng: Double, accuracyMeters: Int? = null) {
        if (_uiState.value.pendingGpsForSos) {
            val sosCoord = HazardReportLogic.projectLatLngToCoordinate(lat, lng)
            val capture = SosLogic.buildLocationCapture(
                coordinate = sosCoord,
                accuracyMeters = accuracyMeters ?: 18,
                source = SosLocationSource.GPS,
                intersections = SampleMapRepository.intersections,
            )
            _uiState.update { state ->
                val activeId = state.activeResidentSos?.id
                val nextSosState = if (activeId != null) {
                    val updated = state.sosState.copy(
                        requests = SosLogic.updateSosLocation(state.sosState.requests, activeId, capture),
                    )
                    localSosStore?.saveState(updated) ?: updated
                } else {
                    state.sosState
                }
                state.copy(
                    locationPermissionDenied = false,
                    pendingGpsForSos = false,
                    sosState = nextSosState,
                    sosGpsMessage = "GPS location captured (±${capture.accuracyMeters ?: "?"}m at ${capture.capturedAtLabel}).",
                )
            }
            return
        }

        if (_uiState.value.pendingGpsForReport) {
            val incidentCoord = HazardReportLogic.projectLatLngToCoordinate(lat, lng)
            val label = HazardReportLogic.describeIncidentLocation(
                incidentCoord,
                SampleMapRepository.intersections,
            )
            _uiState.update { state ->
                state.copy(
                    locationPermissionDenied = false,
                    pendingGpsForReport = false,
                    reportDraft = state.reportDraft.copy(
                        incidentLocation = incidentCoord,
                        incidentLocationLabel = label,
                        startedFromGps = true,
                    ),
                    reportGpsMessage = "Incident pin placed at your current location ($label). Remember: you can move the pin if the hazard is somewhere else.",
                )
            }
            return
        }

        val projected = NavigationEngine.projectGpsToSchematic(lat, lng)
        val nextStart = StartingLocation(
            label = "Current GPS position",
            isManual = false,
            coordinate = projected,
        )
        _uiState.update { state ->
            val updatedPlan = computePlan(
                target = activeRoutingTarget,
                start = nextStart,
                blockedIds = state.extraBlockedRoadIds,
                places = state.effectivePlaces,
                recalculatedReason = "Route updated from your current GPS position.",
            )
            val routeForNav = updatedPlan?.primaryRoute ?: state.activeRoute
            val nextNav = if (state.pendingStartNavigation && routeForNav != null) {
                createNavigationState(
                    route = routeForNav,
                    mode = NavigationGuidanceMode.LIVE_GPS,
                    startCoord = projected,
                    isMuted = state.isVoiceMuted,
                    language = state.language,
                )
            } else {
                state.navigation
            }
            state.copy(
                startingLocation = nextStart,
                locationPermissionDenied = false,
                showManualLocationDialog = false,
                routePlan = updatedPlan ?: state.routePlan,
                useAlternateRoute = false,
                navigation = nextNav,
                pendingStartNavigation = false,
                selectedPlace = if (nextNav != null) null else state.selectedPlace,
                viewMode = ViewMode.MAP,
            )
        }
        if (_uiState.value.showVillagePickerDialog) {
            matchVillageFromGps(lat, lng)
        }
    }

    fun onLocationPermissionDenied(forNavigation: Boolean = false) {
        if (_uiState.value.pendingGpsForSos) {
            _uiState.update { state ->
                state.copy(
                    locationPermissionDenied = true,
                    pendingGpsForSos = false,
                    sosGpsMessage = "Location permission was denied or unavailable. Tap \"Manual pin\" to place your SOS pin on the map (labeled Manually selected).",
                )
            }
            return
        }

        if (_uiState.value.pendingGpsForReport) {
            _uiState.update { state ->
                state.copy(
                    locationPermissionDenied = true,
                    pendingGpsForReport = false,
                    reportGpsMessage = "Location permission was denied or unavailable. Tap the map or pick a nearby landmark to set the incident location manually.",
                )
            }
            return
        }

        _uiState.update { state ->
            val wantsNav = forNavigation || state.pendingStartNavigation
            state.copy(
                locationPermissionDenied = true,
                pendingStartNavigation = wantsNav,
                showManualLocationDialog = true,
                manualLocationMessage = if (wantsNav) {
                    "Location permission was denied or is unavailable. Choose a manual demo starting point below to preview simulated guidance (not real emergency navigation)."
                } else {
                    "Location permission was denied. Choose a manual starting location on the sample map instead."
                },
            )
        }
    }

    fun openManualLocationPickerForNavigation() {
        _uiState.update { state ->
            state.copy(
                pendingStartNavigation = state.navigation?.isActive == true || state.pendingStartNavigation,
                showManualLocationDialog = true,
                manualLocationMessage = "Choose a manual demo starting point for simulated guidance (not real emergency navigation).",
            )
        }
    }

    fun selectManualIntersection(node: RoadIntersection) {
        val nextStart = StartingLocation(
            label = node.name,
            isManual = true,
            coordinate = node.coordinate,
            nodeId = node.id,
        )
        _uiState.update { state ->
            val updatedPlan = computePlan(
                target = activeRoutingTarget,
                start = nextStart,
                blockedIds = state.extraBlockedRoadIds,
                places = state.effectivePlaces,
                recalculatedReason = "Route updated from ${node.name}.",
            )
            val shouldRunNav = state.pendingStartNavigation || state.navigation?.isActive == true
            val routeForNav = updatedPlan?.primaryRoute ?: state.activeRoute
            val nextNav = if (shouldRunNav && routeForNav != null) {
                createNavigationState(
                    route = routeForNav,
                    mode = NavigationGuidanceMode.SIMULATED_DEMO,
                    startCoord = node.coordinate,
                    isMuted = state.isVoiceMuted,
                    language = state.language,
                    rerouteNotice = "Starting simulated demo guidance from ${node.name}.",
                )
            } else {
                state.navigation
            }
            state.copy(
                startingLocation = nextStart,
                showManualLocationDialog = false,
                viewMode = ViewMode.MAP,
                routePlan = updatedPlan ?: state.routePlan,
                useAlternateRoute = false,
                navigation = nextNav,
                pendingStartNavigation = false,
                selectedPlace = if (nextNav != null) null else state.selectedPlace,
            )
        }
    }

    fun dismissManualLocationDialog() {
        _uiState.update {
            it.copy(
                showManualLocationDialog = false,
                pendingStartNavigation = false,
            )
        }
    }

    // --- Phase 2: Safe Routing Actions ---

    fun findSafestOpenShelter() {
        activeRoutingTarget = RoutingTarget.BestOpenShelter
        _uiState.update { state ->
            val plan = computePlan(
                target = activeRoutingTarget,
                start = state.startingLocation,
                blockedIds = state.extraBlockedRoadIds,
                places = state.effectivePlaces,
            )
            state.copy(
                activeTab = MainAppTab.MAP,
                routePlan = plan,
                useAlternateRoute = false,
                navigation = null,
                pendingStartNavigation = false,
                selectedPlace = null,
                viewMode = ViewMode.MAP,
                zoom = 1f,
                bearingDegrees = 0f,
            )
        }
    }

    fun routeToShelter(shelter: ShelterPlace) {
        activeRoutingTarget = RoutingTarget.SpecificShelter(shelter.id)
        _uiState.update { state ->
            val plan = computePlan(
                target = activeRoutingTarget,
                start = state.startingLocation,
                blockedIds = state.extraBlockedRoadIds,
                places = state.effectivePlaces,
            )
            state.copy(
                routePlan = plan,
                useAlternateRoute = false,
                navigation = null,
                pendingStartNavigation = false,
                selectedPlace = null,
                viewMode = ViewMode.MAP,
                zoom = 1f,
                bearingDegrees = 0f,
            )
        }
    }

    fun selectAlternateRoute(useAlternate: Boolean) {
        _uiState.update { it.copy(useAlternateRoute = useAlternate) }
    }

    fun simulateBlockageOnActiveRoute() {
        _uiState.update { state ->
            val currentRoute = state.activeRoute ?: return@update state
            if (currentRoute.roadSegmentIds.isEmpty()) return@update state

            val nav = state.navigation
            val segIdx = if (nav?.isActive == true) {
                nav.currentStepIndex.coerceIn(0, currentRoute.roadSegmentIds.lastIndex)
            } else {
                currentRoute.roadSegmentIds.size / 2
            }
            val blockedSegmentId = currentRoute.roadSegmentIds[segIdx]
            val roadName = SampleMapRepository.roadSegments
                .firstOrNull { it.id == blockedSegmentId }
                ?.name
                ?: "selected road"

            val nextBlocked = state.extraBlockedRoadIds + blockedSegmentId
            val target = activeRoutingTarget ?: RoutingTarget.BestOpenShelter
            val originStart = if (nav?.isActive == true) {
                StartingLocation(
                    label = "current position",
                    isManual = nav.mode == NavigationGuidanceMode.SIMULATED_DEMO,
                    coordinate = nav.currentCoordinate,
                    nodeId = null,
                )
            } else {
                state.startingLocation
            }
            val reason = "Route recalculated — avoiding newly confirmed blockage on $roadName."
            var nextPlan = computePlan(
                target = target,
                start = originStart,
                blockedIds = nextBlocked,
                places = state.effectivePlaces,
                recalculatedReason = reason,
            )

            if (nav?.isActive == true &&
                nextPlan != null &&
                nextPlan.status != RoutePlanStatus.OK &&
                target is RoutingTarget.SpecificShelter
            ) {
                val fallback = SafeRouter.findBestSafeShelterRoute(
                    originCoordinate = nav.currentCoordinate,
                    originLabel = "current position",
                    originNodeId = null,
                    intersections = SampleMapRepository.intersections,
                    roads = SampleMapRepository.roadSegments,
                    places = state.effectivePlaces,
                    extraBlockedRoadIds = nextBlocked,
                    recalculatedReason = "Confirmed blockage on $roadName closed the previous route. Rerouted to the safest reachable open shelter.",
                )
                if (fallback.status == RoutePlanStatus.OK && fallback.primaryRoute != null) {
                    nextPlan = fallback
                    activeRoutingTarget = RoutingTarget.SpecificShelter(fallback.primaryRoute.destinationShelter.id)
                }
            }

            val nextNav = if (nav?.isActive == true) {
                val rerouted = nextPlan?.primaryRoute
                if (nextPlan?.status == RoutePlanStatus.OK && rerouted != null) {
                    createNavigationState(
                        route = rerouted,
                        mode = nav.mode,
                        startCoord = nav.currentCoordinate,
                        isMuted = state.isVoiceMuted,
                        language = state.language,
                        rerouteNotice = nextPlan.recalculatedReason ?: reason,
                    )
                } else {
                    null
                }
            } else {
                null
            }

            state.copy(
                extraBlockedRoadIds = nextBlocked,
                routePlan = nextPlan,
                useAlternateRoute = false,
                navigation = nextNav,
            )
        }
    }

    fun resetDemoBlockages() {
        _uiState.update { state ->
            val nextBlocked = emptySet<String>()
            val nav = state.navigation
            val originStart = if (nav?.isActive == true) {
                StartingLocation(
                    label = "current position",
                    isManual = nav.mode == NavigationGuidanceMode.SIMULATED_DEMO,
                    coordinate = nav.currentCoordinate,
                    nodeId = null,
                )
            } else {
                state.startingLocation
            }
            val nextPlan = computePlan(
                target = activeRoutingTarget,
                start = originStart,
                blockedIds = nextBlocked,
                places = state.effectivePlaces,
                recalculatedReason = "Demo blockages cleared — showing standard safe route.",
            )
            val nextNav = if (nav?.isActive == true && nextPlan?.status == RoutePlanStatus.OK && nextPlan.primaryRoute != null) {
                createNavigationState(
                    route = nextPlan.primaryRoute,
                    mode = nav.mode,
                    startCoord = nav.currentCoordinate,
                    isMuted = state.isVoiceMuted,
                    language = state.language,
                    rerouteNotice = "Demo blockages cleared — showing standard safe route.",
                )
            } else {
                nav
            }
            state.copy(
                extraBlockedRoadIds = nextBlocked,
                routePlan = nextPlan ?: state.routePlan,
                useAlternateRoute = false,
                navigation = nextNav,
            )
        }
    }

    fun clearRoute() {
        activeRoutingTarget = null
        _uiState.update {
            it.copy(
                routePlan = null,
                useAlternateRoute = false,
                navigation = null,
                pendingStartNavigation = false,
            )
        }
    }

    // --- Phase 3: Active Navigation & Voice Guidance Actions ---

    fun startNavigationFromKnownLocation() {
        _uiState.update { state ->
            val route = state.activeRoute ?: return@update state
            val start = state.startingLocation ?: return@update state
            val mode = if (start.isManual) {
                NavigationGuidanceMode.SIMULATED_DEMO
            } else {
                NavigationGuidanceMode.LIVE_GPS
            }
            val startPos = NavigationEngine.getStepCoordinateOnRoute(
                route = route,
                stepIndex = 0,
                intersections = SampleMapRepository.intersections,
            ) ?: start.coordinate

            state.copy(
                navigation = createNavigationState(
                    route = route,
                    mode = mode,
                    startCoord = startPos,
                    isMuted = state.isVoiceMuted,
                    language = state.language,
                ),
                pendingStartNavigation = false,
                selectedPlace = null,
                viewMode = ViewMode.MAP,
            )
        }
    }

    fun markPendingNavigationStart() {
        _uiState.update { it.copy(pendingStartNavigation = true) }
    }

    fun stopNavigation() {
        _uiState.update {
            it.copy(
                navigation = null,
                pendingStartNavigation = false,
            )
        }
    }

    fun toggleMute() {
        _uiState.update { state ->
            val nextMuted = !state.isVoiceMuted
            state.copy(
                isVoiceMuted = nextMuted,
                navigation = state.navigation?.copy(isMuted = nextMuted),
            )
        }
    }

    fun repeatCurrentDirection() {
        _uiState.update { state ->
            val nav = state.navigation ?: return@update state
            val route = state.activeRoute ?: return@update state
            if (state.isVoiceMuted) return@update state
            val step = route.steps[nav.currentStepIndex.coerceIn(0, route.steps.lastIndex)]
            val spoken = NavigationEngine.buildSpokenDirectionText(step, language = state.language)
            speakCounter += 1
            state.copy(
                navigation = nav.copy(
                    lastSpokenText = spoken,
                    speakSequence = speakCounter,
                ),
            )
        }
    }

    fun onLiveLocationUpdate(lat: Double, lng: Double) {
        val projected = NavigationEngine.projectGpsToSchematic(lat, lng)
        applyNavigationMovement(projected, isLiveGps = true)
    }

    fun onLiveLocationUnavailableDuringNavigation() {
        _uiState.update { state ->
            val nav = state.navigation ?: return@update state
            state.copy(
                navigation = nav.copy(
                    mode = NavigationGuidanceMode.SIMULATED_DEMO,
                    rerouteNotice = "Live GPS signal became unavailable. Switched to simulated demo guidance — not real emergency navigation.",
                ),
            )
        }
    }

    fun advanceDemoStep() {
        val state = _uiState.value
        val nav = state.navigation ?: return
        val route = state.activeRoute ?: return
        if (nav.hasArrived) return

        val nextNodeIndex = (nav.currentStepIndex + 1).coerceAtMost(route.nodeIds.lastIndex)
        val nextCoord = NavigationEngine.getStepCoordinateOnRoute(
            route = route,
            stepIndex = nextNodeIndex,
            intersections = SampleMapRepository.intersections,
        ) ?: return
        applyNavigationMovement(nextCoord, isLiveGps = false)
    }

    fun simulateOffRouteMovement() {
        val state = _uiState.value
        val nav = state.navigation ?: return
        val route = state.activeRoute ?: return
        val offRouteNode = NavigationEngine.findDemoOffRouteIntersection(
            route = route,
            intersections = SampleMapRepository.intersections,
            currentStepIndex = nav.currentStepIndex,
        ) ?: return
        applyNavigationMovement(offRouteNode.coordinate, isLiveGps = false)
    }

    private fun applyNavigationMovement(nextCoord: GeoCoordinate, isLiveGps: Boolean) {
        _uiState.update { state ->
            val nav = state.navigation ?: return@update state
            val route = state.activeRoute ?: return@update state
            if (!nav.isActive) return@update state

            val progress = NavigationEngine.evaluatePositionOnRoute(
                position = nextCoord,
                route = route,
                intersections = SampleMapRepository.intersections,
                roads = SampleMapRepository.roadSegments,
            )

            if (progress.isOffRoute) {
                val nearestNode = SampleMapRepository.intersections
                    .firstOrNull { it.id == progress.nearestNodeId }
                    ?: SampleMapRepository.intersections.first()
                val reason = "Off-route movement detected near ${nearestNode.name}. Rerouted onto a safe sample road."

                var nextPlan = SafeRouter.calculateSafeRouteToShelter(
                    originCoordinate = nextCoord,
                    originLabel = nearestNode.name,
                    originNodeId = nearestNode.id,
                    shelter = route.destinationShelter,
                    intersections = SampleMapRepository.intersections,
                    roads = SampleMapRepository.roadSegments,
                    places = state.effectivePlaces,
                    extraBlockedRoadIds = state.extraBlockedRoadIds,
                    recalculatedReason = reason,
                )
                if (nextPlan.status != RoutePlanStatus.OK) {
                    nextPlan = SafeRouter.findBestSafeShelterRoute(
                        originCoordinate = nextCoord,
                        originLabel = nearestNode.name,
                        originNodeId = nearestNode.id,
                        intersections = SampleMapRepository.intersections,
                        roads = SampleMapRepository.roadSegments,
                        places = state.effectivePlaces,
                        extraBlockedRoadIds = state.extraBlockedRoadIds,
                        recalculatedReason = reason,
                    )
                }

                val rerouted = nextPlan.primaryRoute
                if (nextPlan.status == RoutePlanStatus.OK && rerouted != null) {
                    activeRoutingTarget = RoutingTarget.SpecificShelter(rerouted.destinationShelter.id)
                    return@update state.copy(
                        routePlan = nextPlan,
                        useAlternateRoute = false,
                        navigation = createNavigationState(
                            route = rerouted,
                            mode = nav.mode,
                            startCoord = nextCoord,
                            isMuted = state.isVoiceMuted,
                            language = state.language,
                            rerouteNotice = reason,
                        ),
                    )
                } else {
                    return@update state.copy(
                        routePlan = nextPlan,
                        useAlternateRoute = false,
                        navigation = null,
                    )
                }
            }

            val stepChanged = progress.currentStepIndex != nav.currentStepIndex ||
                (progress.hasArrived && !nav.hasArrived)
            val nextStep = route.steps[progress.currentStepIndex.coerceIn(0, route.steps.lastIndex)]
            val nextSpoken = if (stepChanged) {
                speakCounter += 1
                NavigationEngine.buildSpokenDirectionText(nextStep, language = state.language)
            } else {
                nav.lastSpokenText
            }
            val nextSeq = if (stepChanged) speakCounter else nav.speakSequence

            state.copy(
                startingLocation = if (isLiveGps) {
                    StartingLocation("Current GPS position", false, nextCoord)
                } else {
                    state.startingLocation
                },
                navigation = nav.copy(
                    currentStepIndex = progress.currentStepIndex,
                    currentCoordinate = nextCoord,
                    remainingDistanceMeters = progress.remainingDistanceMeters,
                    remainingWalkMinutes = progress.remainingWalkMinutes,
                    remainingDriveMinutes = progress.remainingDriveMinutes,
                    hasArrived = progress.hasArrived,
                    rerouteNotice = if (stepChanged) null else nav.rerouteNotice,
                    lastSpokenText = nextSpoken,
                    speakSequence = nextSeq,
                ),
            )
        }
    }

    fun toggleNavigationPause() {
        _uiState.update { state ->
            val nav = state.navigation ?: return@update state
            state.copy(navigation = nav.copy(isPaused = !nav.isPaused))
        }
    }

    fun tickDemoNavigation(stepMeters: Int = 18) {
        _uiState.update { state ->
            val nav = state.navigation ?: return@update state
            val route = state.activeRoute ?: return@update state
            if (!nav.isActive || nav.mode != NavigationGuidanceMode.SIMULATED_DEMO || nav.isPaused || nav.hasArrived) {
                return@update state
            }
            val sample = NavigationEngine.interpolateAlongRoute(
                route = route,
                distanceTraveledMeters = nav.distanceTraveledMeters + stepMeters,
                intersections = SampleMapRepository.intersections,
                roads = SampleMapRepository.roadSegments,
            )
            val stepChanged = sample.currentStepIndex != nav.currentStepIndex ||
                (sample.hasArrived && !nav.hasArrived)
            val nextStep = route.steps[sample.currentStepIndex.coerceIn(0, route.steps.lastIndex)]
            val nextSpoken = if (stepChanged) {
                speakCounter += 1
                NavigationEngine.buildSpokenDirectionText(nextStep, language = state.language)
            } else {
                nav.lastSpokenText
            }
            val nextSeq = if (stepChanged) speakCounter else nav.speakSequence

            state.copy(
                navigation = nav.copy(
                    currentStepIndex = sample.currentStepIndex,
                    currentCoordinate = sample.coordinate,
                    headingDegrees = sample.headingDegrees,
                    distanceTraveledMeters = sample.distanceTraveledMeters,
                    distanceToNextTurnMeters = sample.distanceToNextTurnMeters,
                    remainingDistanceMeters = sample.remainingDistanceMeters,
                    remainingWalkMinutes = sample.remainingWalkMinutes,
                    remainingDriveMinutes = sample.remainingDriveMinutes,
                    hasArrived = sample.hasArrived,
                    rerouteNotice = if (stepChanged) null else nav.rerouteNotice,
                    lastSpokenText = nextSpoken,
                    speakSequence = nextSeq,
                ),
            )
        }
    }

    private fun createNavigationState(
        route: ComputedSafeRoute,
        mode: NavigationGuidanceMode,
        startCoord: GeoCoordinate,
        isMuted: Boolean,
        language: AppLanguage = AppLanguage.EN,
        rerouteNotice: String? = null,
    ): ActiveNavigationState {
        val sample = NavigationEngine.interpolateAlongRoute(
            route = route,
            distanceTraveledMeters = 0,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
        )
        val firstStep = route.steps.firstOrNull()
        val spoken = if (firstStep != null) {
            NavigationEngine.buildSpokenDirectionText(firstStep, rerouteNotice, language)
        } else {
            rerouteNotice.orEmpty()
        }
        speakCounter += 1
        return ActiveNavigationState(
            isActive = true,
            mode = mode,
            currentStepIndex = 0,
            currentCoordinate = if (mode == NavigationGuidanceMode.LIVE_GPS) startCoord else sample.coordinate,
            headingDegrees = sample.headingDegrees,
            distanceTraveledMeters = 0,
            distanceToNextTurnMeters = sample.distanceToNextTurnMeters,
            remainingDistanceMeters = route.totalDistanceMeters,
            remainingWalkMinutes = route.estimatedWalkMinutes,
            remainingDriveMinutes = route.estimatedDriveMinutes,
            isPaused = false,
            isMuted = isMuted,
            hasArrived = route.roadSegmentIds.isEmpty(),
            rerouteNotice = rerouteNotice,
            lastSpokenText = spoken,
            speakSequence = speakCounter,
        )
    }

    private fun computePlan(
        target: RoutingTarget?,
        start: StartingLocation?,
        blockedIds: Set<String>,
        places: List<EmergencyPlace> = SampleMapRepository.places,
        recalculatedReason: String? = null,
    ): SafeRoutePlan? {
        if (target == null) return null
        val originCoord = start?.coordinate ?: defaultOriginCoordinate
        val originLabel = start?.label ?: defaultOriginLabel
        val originNodeId = start?.nodeId ?: if (start == null) "n-central-bus" else null

        return when (target) {
            RoutingTarget.BestOpenShelter -> SafeRouter.findBestSafeShelterRoute(
                originCoordinate = originCoord,
                originLabel = originLabel,
                originNodeId = originNodeId,
                intersections = SampleMapRepository.intersections,
                roads = SampleMapRepository.roadSegments,
                places = places,
                extraBlockedRoadIds = blockedIds,
                recalculatedReason = recalculatedReason,
            )
            is RoutingTarget.SpecificShelter -> {
                val shelter = places
                    .filterIsInstance<ShelterPlace>()
                    .firstOrNull { it.id == target.shelterId }
                    ?: return null
                SafeRouter.calculateSafeRouteToShelter(
                    originCoordinate = originCoord,
                    originLabel = originLabel,
                    originNodeId = originNodeId,
                    shelter = shelter,
                    intersections = SampleMapRepository.intersections,
                    roads = SampleMapRepository.roadSegments,
                    places = places,
                    extraBlockedRoadIds = blockedIds,
                    recalculatedReason = recalculatedReason,
                )
            }
        }
    }

    // --- Emergency Alerts (v1 In-App Demo) ViewModel actions ---

    fun attachAlertCache(cache: OfflineAlertCache) {
        if (offlineAlertCache != null) return
        offlineAlertCache = cache
        val savedArea = cache.loadAreaSelection(SampleAlertRepository.DEFAULT_PRIMARY_AREA_ID)
        val savedMeta = cache.loadAlertMeta()
        _uiState.update { state ->
            state.copy(
                areaSelection = savedArea,
                readAlertIds = savedMeta?.first ?: state.readAlertIds,
                alertsLastCheckedEpochMs = savedMeta?.second ?: state.alertsLastCheckedEpochMs,
            )
        }
    }

    fun selectMainTab(tab: MainAppTab) {
        _uiState.update { it.copy(activeTab = tab) }
    }

    fun toggleLanguage() {
        val nextLang = if (_uiState.value.language == AppLanguage.EN) AppLanguage.KN else AppLanguage.EN
        selectLanguage(nextLang)
    }

    fun selectLanguage(nextLang: AppLanguage) {
        offlineCache?.savePreferredLanguage(nextLang)
        _uiState.update { state ->
            val nav = state.navigation
            val route = state.activeRoute
            val updatedNav = if (nav?.isActive == true && route != null && route.steps.isNotEmpty()) {
                val step = route.steps[nav.currentStepIndex.coerceIn(0, route.steps.lastIndex)]
                val localizedSpoken = NavigationEngine.buildSpokenDirectionText(step, language = nextLang)
                speakCounter += 1
                nav.copy(
                    lastSpokenText = localizedSpoken,
                    speakSequence = speakCounter,
                )
            } else {
                nav
            }
            state.copy(
                language = nextLang,
                navigation = updatedNav,
            )
        }
    }

    fun openResidentProfile() {
        _uiState.update { it.copy(showResidentProfileDialog = true) }
    }

    fun dismissResidentProfile() {
        _uiState.update { it.copy(showResidentProfileDialog = false) }
    }

    fun tryUploadHazardReport(report: ResidentHazardReport) {
        _uiState.update { state ->
            val result = resqBackend.submitHazardReport(
                report = report,
                isOnline = state.effectiveOnline,
            )
            state.copy(
                lastReportUploadError = if (!result.receivedByServer) {
                    result.messageFor(state.language)
                } else {
                    null
                },
            )
        }
    }

    fun selectAlertFilter(mode: AlertFilterMode) {
        _uiState.update { it.copy(alertFilterMode = mode) }
    }

    fun openAlertDetail(alert: EmergencyAlert) {
        val nextRead = _uiState.value.readAlertIds + alert.id
        offlineAlertCache?.saveReadAlertIds(nextRead, _uiState.value.alertsLastCheckedEpochMs)
        _uiState.update {
            it.copy(
                selectedAlertId = alert.id,
                readAlertIds = nextRead,
            )
        }
    }

    fun openAlertDetailFromHome(alert: EmergencyAlert) {
        val nextRead = _uiState.value.readAlertIds + alert.id
        offlineAlertCache?.saveReadAlertIds(nextRead, _uiState.value.alertsLastCheckedEpochMs)
        _uiState.update {
            it.copy(
                activeTab = MainAppTab.ALERTS,
                selectedAlertId = alert.id,
                readAlertIds = nextRead,
            )
        }
    }

    fun closeAlertDetail() {
        _uiState.update { it.copy(selectedAlertId = null) }
    }

    fun openVillagePicker() {
        _uiState.update { it.copy(showVillagePickerDialog = true) }
    }

    fun dismissVillagePicker() {
        _uiState.update { it.copy(showVillagePickerDialog = false) }
    }

    fun selectPrimaryVillageArea(areaId: String) {
        val current = _uiState.value.areaSelection
        val next = AlertAreaSelection(
            primaryAreaId = areaId,
            watchedAreaIds = current.watchedAreaIds.filterNot { it == areaId },
            isGpsSelected = false,
            savedAtEpochMs = System.currentTimeMillis(),
        )
        offlineAlertCache?.saveAreaSelection(next)
        _uiState.update { it.copy(areaSelection = next) }
    }

    fun clearPrimaryVillageArea() {
        val next = AlertAreaSelection(
            primaryAreaId = "",
            watchedAreaIds = emptyList(),
            isGpsSelected = false,
            savedAtEpochMs = System.currentTimeMillis(),
        )
        offlineAlertCache?.saveAreaSelection(next)
        _uiState.update { it.copy(areaSelection = next) }
    }

    fun toggleWatchedVillageArea(areaId: String) {
        val current = _uiState.value.areaSelection
        if (areaId == current.primaryAreaId) return
        val nextWatched = if (areaId in current.watchedAreaIds) {
            current.watchedAreaIds.filterNot { it == areaId }
        } else {
            (current.watchedAreaIds + areaId).take(2)
        }
        val next = current.copy(
            watchedAreaIds = nextWatched,
            savedAtEpochMs = System.currentTimeMillis(),
        )
        offlineAlertCache?.saveAreaSelection(next)
        _uiState.update { it.copy(areaSelection = next) }
    }

    fun matchVillageFromGps(lat: Double, lng: Double) {
        val nearest = AlertLogic.findNearestVillageArea(lat, lng, SampleAlertRepository.villageAreas) ?: return
        val current = _uiState.value.areaSelection
        val next = AlertAreaSelection(
            primaryAreaId = nearest.id,
            watchedAreaIds = current.watchedAreaIds.filterNot { it == nearest.id },
            isGpsSelected = true,
            savedAtEpochMs = System.currentTimeMillis(),
        )
        offlineAlertCache?.saveAreaSelection(next)
        _uiState.update { it.copy(areaSelection = next, locationPermissionDenied = false) }
    }

    fun refreshSavedAlerts() {
        if (!_uiState.value.effectiveOnline) return
        val now = System.currentTimeMillis()
        offlineAlertCache?.saveReadAlertIds(_uiState.value.readAlertIds, now)
        _uiState.update {
            it.copy(
                alertsLastCheckedEpochMs = now,
                simulateStaleCache = false,
            )
        }
    }

    fun simulateIncomingDemoAlert() {
        val state = _uiState.value
        val primaryArea = SampleAlertRepository.villageAreas.firstOrNull {
            it.id == state.areaSelection.primaryAreaId
        } ?: SampleAlertRepository.villageAreas.first()
        val now = System.currentTimeMillis()
        val newAlert = SampleAlertRepository.createSimulatedIncomingDemoAlert(primaryArea, now)
        offlineAlertCache?.saveReadAlertIds(state.readAlertIds, now)
        _uiState.update {
            it.copy(
                alerts = listOf(newAlert) + it.alerts,
                alertsLastCheckedEpochMs = now,
                selectedAlertId = newAlert.id,
            )
        }
    }

    fun openAlertAffectedAreaOnMap(alert: EmergencyAlert) {
        val linkedPlace = alert.linkedPlaceId?.let { id ->
            _uiState.value.effectivePlaces.firstOrNull { it.id == id }
        }
        _uiState.update {
            it.copy(
                activeTab = MainAppTab.MAP,
                viewMode = ViewMode.MAP,
                showHazards = true,
                showShelters = true,
                focusedMapAlertId = alert.id,
                selectedPlace = linkedPlace,
                zoom = 1.35f,
            )
        }
    }

    fun clearFocusedMapAlert() {
        _uiState.update { it.copy(focusedMapAlertId = null) }
    }

    fun simulateExpireTopAlert() {
        val state = _uiState.value
        val activeTarget = state.filteredAlerts.firstOrNull {
            it.lifecycleStatus != com.resq.emergencymap.data.AlertLifecycleStatus.EXPIRED
        } ?: return
        _uiState.update { current ->
            current.copy(
                alerts = current.alerts.map { a ->
                    if (a.id == activeTarget.id) {
                        a.copy(
                            lifecycleStatus = com.resq.emergencymap.data.AlertLifecycleStatus.EXPIRED,
                            expiresLabel = "Ended (Demo)",
                        )
                    } else {
                        a
                    }
                },
            )
        }
    }

    fun resetDemoAlerts() {
        val now = System.currentTimeMillis()
        offlineAlertCache?.saveReadAlertIds(emptySet(), now)
        _uiState.update {
            it.copy(
                alerts = SampleAlertRepository.buildInitialDemoAlerts(now),
                readAlertIds = emptySet(),
                alertsLastCheckedEpochMs = now,
                selectedAlertId = null,
                focusedMapAlertId = null,
                simulateOffline = false,
                simulateStaleCache = false,
            )
        }
    }

    // --- Resident "Report a hazard" (Stage 1 Local Demo) ViewModel actions ---
    // Reports are saved locally only. They NEVER trigger alerts or block roads in SafeRouter.

    fun attachHazardReportStore(store: LocalHazardReportStore) {
        if (hazardReportStore != null) return
        hazardReportStore = store
        val saved = HazardReportLogic.ensureSampleIncomingReports(store.loadReports())
        _uiState.update { it.copy(residentReports = saved) }
    }

    fun openReportHazard() {
        _uiState.update {
            it.copy(
                activeTab = MainAppTab.MAP,
                showReportHazardDialog = true,
                reportHazardStep = HazardReportFlowStep.FORM,
                reportDraft = HazardReportDraft(),
                lastSavedReport = null,
                isPinPickerActive = false,
                pendingGpsForReport = false,
                reportGpsMessage = null,
                selectedPlace = null,
                selectedPendingReportId = null,
            )
        }
    }

    fun dismissReportHazard() {
        _uiState.update {
            it.copy(
                showReportHazardDialog = false,
                isPinPickerActive = false,
                pendingGpsForReport = false,
                reportGpsMessage = null,
            )
        }
    }

    fun selectReportCategory(category: HazardReportCategory) {
        _uiState.update { state ->
            state.copy(reportDraft = state.reportDraft.copy(category = category))
        }
    }

    fun updateReportDescription(text: String) {
        _uiState.update { state ->
            state.copy(reportDraft = state.reportDraft.copy(description = text))
        }
    }

    fun setReportPrivatePhoto(photo: PrivateReportMedia?) {
        _uiState.update { state ->
            state.copy(reportDraft = state.reportDraft.copy(privatePhoto = photo))
        }
    }

    fun setReportPrivateVideoClip(videoClip: PrivateReportMedia?) {
        _uiState.update { state ->
            state.copy(reportDraft = state.reportDraft.copy(privateVideoClip = videoClip))
        }
    }

    fun startReportMapPinPicker() {
        _uiState.update {
            it.copy(
                activeTab = MainAppTab.MAP,
                viewMode = ViewMode.MAP,
                showReportHazardDialog = false,
                isPinPickerActive = true,
                selectedPlace = null,
                selectedPendingReportId = null,
            )
        }
    }

    fun pickIncidentLocationOnMap(coordinate: GeoCoordinate) {
        val label = HazardReportLogic.describeIncidentLocation(
            coordinate,
            SampleMapRepository.intersections,
        )
        _uiState.update { state ->
            state.copy(
                reportDraft = state.reportDraft.copy(
                    incidentLocation = coordinate,
                    incidentLocationLabel = label,
                    startedFromGps = false,
                ),
                reportGpsMessage = null,
            )
        }
    }

    fun selectManualLandmarkForReport(node: RoadIntersection) {
        _uiState.update { state ->
            state.copy(
                reportDraft = state.reportDraft.copy(
                    incidentLocation = node.coordinate,
                    incidentLocationLabel = "At ${node.name}",
                    startedFromGps = false,
                ),
                reportGpsMessage = null,
            )
        }
    }

    fun confirmReportMapPin() {
        _uiState.update {
            it.copy(
                isPinPickerActive = false,
                showReportHazardDialog = true,
                reportHazardStep = HazardReportFlowStep.FORM,
            )
        }
    }

    fun markPendingGpsForReport() {
        _uiState.update {
            it.copy(
                pendingGpsForReport = true,
                reportGpsMessage = null,
            )
        }
    }

    fun proceedToReportReview() {
        val errors = HazardReportLogic.validateDraft(_uiState.value.reportDraft)
        if (errors.hasErrors) return
        _uiState.update { it.copy(reportHazardStep = HazardReportFlowStep.REVIEW) }
    }

    fun backToEditReport() {
        _uiState.update { it.copy(reportHazardStep = HazardReportFlowStep.FORM) }
    }

    fun saveReportDraft() {
        _uiState.update { state ->
            val savedDraft = HazardReportLogic.buildDraftReport(
                draft = state.reportDraft,
                existingReports = state.residentReports,
            )
            val exists = state.residentReports.any { it.id == savedDraft.id }
            val nextReports = if (exists) {
                state.residentReports.map { if (it.id == savedDraft.id) savedDraft else it }
            } else {
                listOf(savedDraft) + state.residentReports
            }
            hazardReportStore?.saveReports(nextReports)
            state.copy(
                residentReports = nextReports,
                showReportHazardDialog = false,
                isPinPickerActive = false,
                pendingGpsForReport = false,
                reportDraft = HazardReportDraft(),
                activeTab = MainAppTab.MY_REPORTS,
                selectedMyReportId = savedDraft.id,
                myReportsStatusFilter = null,
            )
        }
    }

    fun saveDemoHazardReport() {
        _uiState.update { state ->
            val errors = HazardReportLogic.validateDraft(state.reportDraft)
            if (errors.hasErrors) return@update state
            val saved = HazardReportLogic.buildSavedReport(
                draft = state.reportDraft,
                existingReports = state.residentReports,
                isOffline = !state.effectiveOnline,
            )
            val exists = state.residentReports.any { it.id == saved.id }
            val nextReports = if (exists) {
                state.residentReports.map { if (it.id == saved.id) saved else it }
            } else {
                listOf(saved) + state.residentReports
            }
            hazardReportStore?.saveReports(nextReports)
            state.copy(
                residentReports = nextReports,
                lastSavedReport = saved,
                reportHazardStep = HazardReportFlowStep.CONFIRMED,
                isPinPickerActive = false,
                pendingGpsForReport = false,
            )
        }
    }

    fun viewSavedReportPinOnMap(report: ResidentHazardReport) {
        _uiState.update {
            it.copy(
                activeTab = MainAppTab.MAP,
                viewMode = ViewMode.MAP,
                showReportHazardDialog = false,
                isPinPickerActive = false,
                selectedPlace = null,
                selectedPendingReportId = if (report.incidentLocation != null && report.status != HazardReportStatus.DRAFT) {
                    report.id
                } else {
                    null
                },
            )
        }
    }

    fun openSavedReportInMyReports(report: ResidentHazardReport) {
        _uiState.update {
            it.copy(
                activeTab = MainAppTab.MY_REPORTS,
                showReportHazardDialog = false,
                isPinPickerActive = false,
                reportDraft = HazardReportDraft(),
                selectedMyReportId = report.id,
                myReportsStatusFilter = null,
            )
        }
    }

    fun selectMyReportsFilter(status: HazardReportStatus?) {
        _uiState.update { it.copy(myReportsStatusFilter = status) }
    }

    fun openMyReportDetail(report: ResidentHazardReport) {
        _uiState.update { it.copy(selectedMyReportId = report.id) }
    }

    fun closeMyReportDetail() {
        _uiState.update { it.copy(selectedMyReportId = null) }
    }

    fun resumeDraftReport(report: ResidentHazardReport) {
        _uiState.update {
            it.copy(
                showReportHazardDialog = true,
                reportHazardStep = HazardReportFlowStep.FORM,
                reportDraft = HazardReportDraft(
                    editingReportId = report.id,
                    category = report.category,
                    incidentLocation = report.incidentLocation,
                    incidentLocationLabel = if (report.incidentLocation != null) report.incidentLocationLabel else "",
                    startedFromGps = report.startedFromGps,
                    description = report.description,
                    privatePhoto = report.privatePhoto,
                    privateVideoClip = report.privateVideoClip,
                ),
                lastSavedReport = null,
                reportGpsMessage = null,
            )
        }
    }

    fun updateDemoReportStatus(reportId: String, nextStatus: HazardReportStatus) {
        _uiState.update { state ->
            val nextReports = HazardReportLogic.updateDemoReportStatus(
                reports = state.residentReports,
                reportId = reportId,
                nextStatus = nextStatus,
            )
            hazardReportStore?.saveReports(nextReports)
            state.copy(residentReports = nextReports)
        }
    }

    fun deleteLocalReport(report: ResidentHazardReport) {
        _uiState.update { state ->
            val nextReports = state.residentReports.filterNot { it.id == report.id }
            hazardReportStore?.saveReports(nextReports)
            state.copy(
                residentReports = nextReports,
                selectedMyReportId = if (state.selectedMyReportId == report.id) null else state.selectedMyReportId,
                selectedPendingReportId = if (state.selectedPendingReportId == report.id) null else state.selectedPendingReportId,
            )
        }
    }

    fun startAnotherReport() {
        _uiState.update {
            it.copy(
                showReportHazardDialog = true,
                reportHazardStep = HazardReportFlowStep.FORM,
                reportDraft = HazardReportDraft(),
                lastSavedReport = null,
                reportGpsMessage = null,
            )
        }
    }

    fun selectPendingReportPin(pin: PublicPendingReportPin?) {
        _uiState.update {
            it.copy(
                selectedPendingReportId = pin?.id,
                selectedPlace = if (pin != null) null else it.selectedPlace,
            )
        }
    }

    // --- Prototype Coordinator Review Actions (no real staff sign-in, server, or auto public alerts) ---

    fun selectCoordinatorReport(reportId: String) {
        _uiState.update { it.copy(selectedCoordinatorReportId = reportId) }
    }

    fun submitCoordinatorReviewDecision(
        reportId: String,
        decision: CoordinatorReviewDecision,
        reviewerName: String,
        reviewerRole: String,
        reason: String,
    ) {
        _uiState.update { state ->
            val nextReports = HazardReportLogic.applyCoordinatorReviewDecision(
                reports = state.residentReports,
                reportId = reportId,
                decision = decision,
                reviewerName = reviewerName,
                reviewerRole = reviewerRole,
                reason = reason,
            )
            hazardReportStore?.saveReports(nextReports)
            val clearedPinId = if (
                state.selectedPendingReportId == reportId &&
                (decision == CoordinatorReviewDecision.NOT_CONFIRMED || decision == CoordinatorReviewDecision.DUPLICATE)
            ) {
                null
            } else {
                state.selectedPendingReportId
            }
            state.copy(
                residentReports = nextReports,
                selectedCoordinatorReportId = reportId,
                selectedPendingReportId = clearedPinId,
            )
        }
    }

    // --- Resident SOS, Trusted Contacts & Responder SOS Actions ---

    fun attachSosStore(store: LocalSosStore) {
        if (localSosStore != null) return
        localSosStore = store
        val loaded = store.loadState()
        _uiState.update { it.copy(sosState = loaded) }
    }

    private fun syncActiveSosContacts(
        currentSosState: PersistedSosState,
        contacts: List<EmergencyContact>,
        isOffline: Boolean,
    ): PersistedSosState {
        val activeId = SosLogic.getActiveResidentSos(currentSosState.requests)?.id ?: return currentSosState
        val updated = currentSosState.copy(
            requests = SosLogic.updateSosOptionalDetails(
                requests = currentSosState.requests,
                sosId = activeId,
                contacts = contacts,
                isOffline = isOffline,
            ),
        )
        return localSosStore?.saveState(updated) ?: updated
    }

    fun selectSosSubTab(tab: SosSubTab) {
        _uiState.update { it.copy(sosSubTab = tab) }
    }

    fun triggerOneTapSos(): Boolean {
        var shouldRequestGps = false
        _uiState.update { state ->
            if (state.activeResidentSos != null) {
                return@update state.copy(
                    activeTab = MainAppTab.SOS,
                    sosSubTab = SosSubTab.STATUS,
                    isPinPickerActive = false,
                    isSosPinPickerActive = false,
                )
            }
            val initialCapture = state.startingLocation?.let { start ->
                SosLogic.buildLocationCapture(
                    coordinate = start.coordinate,
                    accuracyMeters = if (start.isManual) null else 20,
                    source = if (start.isManual) SosLocationSource.MANUAL_PIN else SosLocationSource.GPS,
                    intersections = SampleMapRepository.intersections,
                )
            }
            if (initialCapture == null && !state.locationPermissionDenied) {
                shouldRequestGps = true
            }
            val created = SosLogic.createOneTapSosRequest(
                existingRequests = state.sosState.requests,
                profile = state.sosState.profile,
                contacts = state.cachedContacts.contacts,
                locationCapture = initialCapture,
                isOffline = !state.effectiveOnline,
            )
            val nextSos = state.sosState.copy(
                requests = listOf(created) + state.sosState.requests,
            )
            val savedSos = localSosStore?.saveState(nextSos) ?: nextSos
            state.copy(
                activeTab = MainAppTab.SOS,
                sosSubTab = SosSubTab.STATUS,
                sosState = savedSos,
                isPinPickerActive = false,
                isSosPinPickerActive = false,
                pendingGpsForSos = shouldRequestGps,
                sosGpsMessage = null,
            )
        }
        return shouldRequestGps
    }

    fun markPendingGpsForSos() {
        _uiState.update { it.copy(pendingGpsForSos = true, sosGpsMessage = null) }
    }

    fun updateActiveSosHelpType(helpType: SosHelpType?) {
        _uiState.update { state ->
            val activeId = state.activeResidentSos?.id ?: return@update state
            val nextSos = state.sosState.copy(
                requests = SosLogic.updateSosOptionalDetails(
                    requests = state.sosState.requests,
                    sosId = activeId,
                    helpType = helpType,
                    updateHelpType = true,
                ),
            )
            state.copy(sosState = localSosStore?.saveState(nextSos) ?: nextSos)
        }
    }

    fun updateActiveSosNote(note: String) {
        _uiState.update { state ->
            val activeId = state.activeResidentSos?.id ?: return@update state
            val nextSos = state.sosState.copy(
                requests = SosLogic.updateSosOptionalDetails(
                    requests = state.sosState.requests,
                    sosId = activeId,
                    note = note,
                ),
            )
            state.copy(sosState = localSosStore?.saveState(nextSos) ?: nextSos)
        }
    }

    fun startSosManualPinPicker() {
        _uiState.update { state ->
            if (state.activeResidentSos == null) return@update state
            state.copy(
                activeTab = MainAppTab.MAP,
                viewMode = ViewMode.MAP,
                isPinPickerActive = false,
                isSosPinPickerActive = true,
                selectedPlace = null,
                selectedPendingReportId = null,
            )
        }
    }

    fun pickSosManualLocationOnMap(coordinate: GeoCoordinate) {
        _uiState.update { state ->
            val activeId = state.activeResidentSos?.id ?: return@update state
            val capture = SosLogic.buildLocationCapture(
                coordinate = coordinate,
                accuracyMeters = null,
                source = SosLocationSource.MANUAL_PIN,
                intersections = SampleMapRepository.intersections,
            )
            val nextSos = state.sosState.copy(
                requests = SosLogic.updateSosLocation(state.sosState.requests, activeId, capture),
            )
            state.copy(
                sosState = localSosStore?.saveState(nextSos) ?: nextSos,
                sosGpsMessage = null,
            )
        }
    }

    fun confirmSosManualPin() {
        _uiState.update {
            it.copy(
                isSosPinPickerActive = false,
                activeTab = MainAppTab.SOS,
                sosSubTab = SosSubTab.STATUS,
            )
        }
    }

    fun selectManualLandmarkForSos(node: RoadIntersection) {
        pickSosManualLocationOnMap(node.coordinate)
    }

    fun cancelActiveSos() {
        _uiState.update { state ->
            val activeId = state.activeResidentSos?.id ?: return@update state
            val nextSos = state.sosState.copy(
                requests = SosLogic.finishSosRequest(
                    requests = state.sosState.requests,
                    sosId = activeId,
                    nextStatus = SosLifecycleStatus.CANCELLED,
                ),
            )
            state.copy(
                sosState = localSosStore?.saveState(nextSos) ?: nextSos,
                isSosPinPickerActive = false,
                sosGpsMessage = null,
            )
        }
    }

    fun resolveActiveSos() {
        _uiState.update { state ->
            val activeId = state.activeResidentSos?.id ?: return@update state
            val nextSos = state.sosState.copy(
                requests = SosLogic.finishSosRequest(
                    requests = state.sosState.requests,
                    sosId = activeId,
                    nextStatus = SosLifecycleStatus.RESOLVED,
                ),
            )
            state.copy(
                sosState = localSosStore?.saveState(nextSos) ?: nextSos,
                isSosPinPickerActive = false,
                sosGpsMessage = null,
            )
        }
    }

    fun saveResidentSosProfile(profile: ResidentSosProfile) {
        _uiState.update { state ->
            val activeId = state.activeResidentSos?.id
            val nextRequests = if (activeId != null) {
                SosLogic.updateSosOptionalDetails(
                    requests = state.sosState.requests,
                    sosId = activeId,
                    profile = profile,
                )
            } else {
                state.sosState.requests
            }
            val nextSos = state.sosState.copy(profile = profile, requests = nextRequests)
            state.copy(sosState = localSosStore?.saveState(nextSos) ?: nextSos)
        }
    }

    fun toggleVolunteerOptIn(optedIn: Boolean) {
        _uiState.update { state ->
            val nextSos = state.sosState.copy(isVolunteerOptedIn = optedIn)
            state.copy(sosState = localSosStore?.saveState(nextSos) ?: nextSos)
        }
    }

    fun acknowledgeSosRequest(sosId: String, responderName: String, responderRole: String, note: String) {
        _uiState.update { state ->
            val nextSos = state.sosState.copy(
                requests = SosLogic.acknowledgeSosRequest(
                    requests = state.sosState.requests,
                    sosId = sosId,
                    responderName = responderName,
                    responderRoleLabel = responderRole,
                    note = note,
                ),
            )
            state.copy(sosState = localSosStore?.saveState(nextSos) ?: nextSos)
        }
    }

    fun acceptSosRequest(
        sosId: String,
        responderName: String,
        responderRole: String,
        responderKind: SosResponderRole,
        note: String,
    ) {
        _uiState.update { state ->
            val nextSos = state.sosState.copy(
                requests = SosLogic.acceptSosRequest(
                    requests = state.sosState.requests,
                    sosId = sosId,
                    responderName = responderName,
                    responderRoleLabel = responderRole,
                    responderKind = responderKind,
                    note = note,
                ),
            )
            state.copy(sosState = localSosStore?.saveState(nextSos) ?: nextSos)
        }
    }

    fun resolveAnySosRequest(sosId: String) {
        _uiState.update { state ->
            val nextSos = state.sosState.copy(
                requests = SosLogic.finishSosRequest(
                    requests = state.sosState.requests,
                    sosId = sosId,
                    nextStatus = SosLifecycleStatus.RESOLVED,
                ),
            )
            state.copy(sosState = localSosStore?.saveState(nextSos) ?: nextSos)
        }
    }

    fun openSimulatedCall112Dialog() {
        _uiState.update { it.copy(showSimulatedCall112Dialog = true) }
    }

    fun dismissSimulatedCall112Dialog() {
        _uiState.update { it.copy(showSimulatedCall112Dialog = false) }
    }
}
