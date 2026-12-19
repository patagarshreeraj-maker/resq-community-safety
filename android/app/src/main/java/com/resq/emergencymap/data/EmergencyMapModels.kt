package com.resq.emergencymap.data

enum class PlaceCategory { SHELTERS, HAZARDS, SAFE_AREAS }
enum class ShelterStatus { OPEN, FULL }
enum class HazardSeverity { HIGH, MEDIUM, LOW }
enum class HazardConfirmation { CONFIRMED, UNCONFIRMED }
enum class MapDisplayType { NORMAL, SATELLITE }
enum class ViewMode { MAP, LIST }

data class GeoCoordinate(
    val lat: Double,
    val lng: Double,
    val schematicX: Float, // 0f..1f
    val schematicY: Float, // 0f..1f
)

sealed interface EmergencyPlace {
    val id: String
    val category: PlaceCategory
    val name: String
    val address: String
    val coordinate: GeoCoordinate
    val nearestNodeId: String
    val lastUpdated: String
}

data class ShelterPlace(
    override val id: String,
    override val name: String,
    override val address: String,
    override val coordinate: GeoCoordinate,
    override val nearestNodeId: String,
    override val lastUpdated: String,
    val status: ShelterStatus,
    val availableBeds: Int,
    val totalBeds: Int,
    val supplies: List<String>,
    val accessibilityNote: String,
) : EmergencyPlace {
    override val category: PlaceCategory = PlaceCategory.SHELTERS
}

data class RoadHazardPlace(
    override val id: String,
    override val name: String,
    override val address: String,
    override val coordinate: GeoCoordinate,
    override val nearestNodeId: String,
    override val lastUpdated: String,
    val hazardType: String,
    val severity: HazardSeverity,
    val confirmation: HazardConfirmation,
    val reportedAt: String,
    val advisory: String,
) : EmergencyPlace {
    override val category: PlaceCategory = PlaceCategory.HAZARDS
}

data class SafeAreaPlace(
    override val id: String,
    override val name: String,
    override val address: String,
    override val coordinate: GeoCoordinate,
    override val nearestNodeId: String,
    override val lastUpdated: String,
    val elevationNote: String,
    val facilities: List<String>,
    val capacityEstimate: String,
) : EmergencyPlace {
    override val category: PlaceCategory = PlaceCategory.SAFE_AREAS
}

data class RoadIntersection(
    val id: String,
    val name: String,
    val coordinate: GeoCoordinate,
    val isManualStartOption: Boolean = false,
    val description: String = "",
)

data class RoadSegment(
    val id: String,
    val name: String,
    val fromNodeId: String,
    val toNodeId: String,
    val distanceMeters: Int,
    val isArterial: Boolean,
    val hazardId: String? = null,
)

data class StartingLocation(
    val label: String,
    val isManual: Boolean,
    val coordinate: GeoCoordinate,
    val nodeId: String? = null,
)

enum class TurnInstructionType { START, STRAIGHT, LEFT, RIGHT, ARRIVE }

data class RouteDirectionStep(
    val id: String,
    val turn: TurnInstructionType,
    val instruction: String,
    val roadName: String,
    val distanceMeters: Int,
    val cautionNote: String? = null,
)

data class ComputedSafeRoute(
    val id: String,
    val label: String,
    val isAlternate: Boolean,
    val originNodeId: String,
    val originLabel: String,
    val destinationShelter: ShelterPlace,
    val nodeIds: List<String>,
    val roadSegmentIds: List<String>,
    val totalDistanceMeters: Int,
    val estimatedWalkMinutes: Int,
    val estimatedDriveMinutes: Int,
    val steps: List<RouteDirectionStep>,
    val avoidedHazardNames: List<String>,
    val cautionNotes: List<String>,
)

enum class RoutePlanStatus { OK, SHELTER_FULL, NO_OPEN_SHELTERS, NO_SAFE_ROUTE }

data class SafeRoutePlan(
    val status: RoutePlanStatus,
    val primaryRoute: ComputedSafeRoute?,
    val alternateRoute: ComputedSafeRoute?,
    val targetShelter: ShelterPlace?,
    val explanation: String,
    val recalculatedReason: String? = null,
)

enum class NavigationGuidanceMode { LIVE_GPS, SIMULATED_DEMO }

data class NavigationProgress(
    val currentStepIndex: Int,
    val distanceFromRouteUnits: Float,
    val isOffRoute: Boolean,
    val nearestNodeId: String,
    val remainingDistanceMeters: Int,
    val remainingWalkMinutes: Int,
    val remainingDriveMinutes: Int,
    val hasArrived: Boolean,
)

data class ActiveNavigationState(
    val isActive: Boolean = true,
    val mode: NavigationGuidanceMode,
    val currentStepIndex: Int = 0,
    val currentCoordinate: GeoCoordinate,
    val headingDegrees: Float = 0f,
    val distanceTraveledMeters: Int = 0,
    val distanceToNextTurnMeters: Int = 0,
    val remainingDistanceMeters: Int,
    val remainingWalkMinutes: Int,
    val remainingDriveMinutes: Int,
    val isPaused: Boolean = false,
    val isMuted: Boolean = false,
    val hasArrived: Boolean = false,
    val rerouteNotice: String? = null,
    val lastSpokenText: String = "",
    val speakSequence: Int = 0,
)

// --- Phase 4: Offline Cache, Editable Emergency Contacts & Failure States ---

data class EmergencyContact(
    val id: String,
    val label: String,
    val role: String,
    val phoneNumber: String,
    val note: String,
    val isPlaceholder: Boolean,
    val isTrustedSosContact: Boolean = false,
    val shareExactLocationOnSos: Boolean = false,
    val relationship: String = "",
)

data class CachedShelterDirectory(
    val savedAtEpochMs: Long,
    val sourceLabel: String,
    val shelters: List<ShelterPlace>,
)

data class CachedContactsDirectory(
    val savedAtEpochMs: Long,
    val contacts: List<EmergencyContact>,
)

data class CacheFreshness(
    val savedAtEpochMs: Long,
    val ageMinutes: Long,
    val isStale: Boolean,
    val formattedTimestamp: String,
    val relativeAgeLabel: String,
    val warningMessage: String?,
)

enum class FailureStateKind {
    NO_INTERNET,
    NO_MAP_KEY,
    DENIED_LOCATION,
    STALE_DATA,
    NO_SAFE_ROUTE,
    NO_OPEN_SHELTERS,
    MISSING_BACKEND,
    NO_TRUSTED_CONTACTS,
    FAILED_REPORT_UPLOAD,
}

enum class FailureStateSeverity { INFO, WARNING, DANGER }

data class FailureStateNotice(
    val kind: FailureStateKind,
    val severity: FailureStateSeverity,
    val title: String,
    val message: String,
    val actionHint: String? = null,
)
