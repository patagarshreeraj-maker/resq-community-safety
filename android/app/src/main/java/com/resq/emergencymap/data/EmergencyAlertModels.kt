package com.resq.emergencymap.data

enum class AppLanguage { EN, KN }

enum class AlertSeverity { HIGH, MEDIUM, LOW }

/**
 * 4 distinct trust & verification tiers.
 * OFFICIAL_PARTNER_ONLY is reserved strictly for authorized government feeds
 * and is never populated with invented official agencies in v1.
 */
enum class AlertTrustTier {
    FICTIONAL_DEMO,
    OFFICIAL_PARTNER_ONLY,
    VERIFIED_LOCAL_DEMO,
    UNVERIFIED_LOCAL_DEMO,
}

enum class AlertLifecycleStatus { ACTIVE, UPDATED, EXPIRED }

enum class AlertHazardType {
    FLOODED_ROAD,
    RISING_WATER,
    FALLEN_TREE_WIRES,
    HEAVY_RAIN_WATCH,
    ALL_CLEAR_UPDATE,
}

enum class AlertFilterMode { ALL, MY_AREA, HIGH_RISK, ACTIVE_ONLY }

enum class MainAppTab { HOME, MAP, ALERTS, MY_REPORTS, COORDINATOR_REVIEW, SOS }

data class LocalizedAlertCopy(
    val title: String,
    val plainSummary: String,
    val spokenScript: String,
    val areaLandmarkNote: String,
    val placeholderSteps: List<String>,
)

data class VillagePanchayatArea(
    val id: String,
    val nameEn: String,
    val nameKn: String,
    val panchayatEn: String,
    val panchayatKn: String,
    val descriptionEn: String,
    val descriptionKn: String,
    val center: GeoCoordinate,
) {
    fun displayName(language: AppLanguage): String =
        if (language == AppLanguage.KN) nameKn else nameEn

    fun displayPanchayat(language: AppLanguage): String =
        if (language == AppLanguage.KN) panchayatKn else panchayatEn

    fun displayDescription(language: AppLanguage): String =
        if (language == AppLanguage.KN) descriptionKn else descriptionEn
}

data class EmergencyAlert(
    val id: String,
    val hazardType: AlertHazardType,
    val severity: AlertSeverity,
    val trustTier: AlertTrustTier,
    val lifecycleStatus: AlertLifecycleStatus,
    val areaId: String,
    val mapFocusPoint: GeoCoordinate,
    val issuedAtEpochMs: Long,
    val updatedAtEpochMs: Long,
    val expiresAtEpochMs: Long,
    val issuedLabel: String,
    val updatedLabel: String,
    val expiresLabel: String,
    val sourceNameEn: String,
    val sourceNameKn: String,
    val verificationNoteEn: String,
    val verificationNoteKn: String,
    val linkedPlaceId: String? = null,
    val linkedRoadSegmentIds: List<String> = emptyList(),
    val linkedShelterId: String? = null,
    val copyEn: LocalizedAlertCopy,
    val copyKn: LocalizedAlertCopy,
) {
    fun copyFor(language: AppLanguage): LocalizedAlertCopy =
        if (language == AppLanguage.KN) copyKn else copyEn

    fun sourceName(language: AppLanguage): String =
        if (language == AppLanguage.KN) sourceNameKn else sourceNameEn

    fun verificationNote(language: AppLanguage): String =
        if (language == AppLanguage.KN) verificationNoteKn else verificationNoteEn
}

data class AlertAreaSelection(
    val primaryAreaId: String,
    val watchedAreaIds: List<String> = emptyList(),
    val isGpsSelected: Boolean = false,
    val savedAtEpochMs: Long = System.currentTimeMillis(),
) {
    val monitoredAreaIds: Set<String>
        get() = buildSet {
            if (primaryAreaId.isNotBlank()) add(primaryAreaId)
            addAll(watchedAreaIds.filter { it.isNotBlank() })
        }
}

data class CachedAlertsDirectory(
    val alerts: List<EmergencyAlert>,
    val readAlertIds: Set<String>,
    val lastCheckedEpochMs: Long,
    val sourceLabel: String = "DEMO DATA — saved locally on this device",
)

data class AlertFreshness(
    val isStale: Boolean,
    val ageMinutes: Long,
    val formattedTimestamp: String,
    val relativeAgeLabel: String,
    val warningMessageEn: String?,
    val warningMessageKn: String?,
)
