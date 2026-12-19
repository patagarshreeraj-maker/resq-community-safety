package com.resq.emergencymap.data

import com.resq.emergencymap.routing.SafeRouter

enum class HomeAlertKind { NO_AREA, ACTIVE_ALERT, NO_ACTIVE_ALERTS }

data class HomeAlertSummary(
    val kind: HomeAlertKind,
    val primaryArea: VillagePanchayatArea?,
    val topAlert: EmergencyAlert?,
    val activeCountInArea: Int,
    val activeCountAllAreas: Int,
    val isFromWatchedArea: Boolean,
)

data class HomeDemoMapCounts(
    val openShelters: Int,
    val totalShelters: Int,
    val confirmedHazards: Int,
    val unconfirmedHazards: Int,
    val safeGrounds: Int,
)

object HomeScreenLogic {
    fun selectMostRelevantAlert(
        alerts: List<EmergencyAlert>,
        areas: List<VillagePanchayatArea>,
        areaSelection: AlertAreaSelection,
    ): HomeAlertSummary {
        val activeAll = AlertLogic.sortAlerts(
            alerts.filter { it.lifecycleStatus != AlertLifecycleStatus.EXPIRED },
        )
        val primaryArea = areaSelection.primaryAreaId
            .takeIf { it.isNotBlank() }
            ?.let { id -> areas.firstOrNull { it.id == id } }

        if (primaryArea == null) {
            return HomeAlertSummary(
                kind = HomeAlertKind.NO_AREA,
                primaryArea = null,
                topAlert = null,
                activeCountInArea = 0,
                activeCountAllAreas = activeAll.size,
                isFromWatchedArea = false,
            )
        }

        val primaryActive = activeAll.filter { it.areaId == primaryArea.id }
        if (primaryActive.isNotEmpty()) {
            return HomeAlertSummary(
                kind = HomeAlertKind.ACTIVE_ALERT,
                primaryArea = primaryArea,
                topAlert = primaryActive.first(),
                activeCountInArea = primaryActive.size,
                activeCountAllAreas = activeAll.size,
                isFromWatchedArea = false,
            )
        }

        val watchedSet = areaSelection.watchedAreaIds.toSet()
        val watchedActive = if (watchedSet.isNotEmpty()) {
            activeAll.filter { it.areaId in watchedSet }
        } else {
            emptyList()
        }

        if (watchedActive.isNotEmpty()) {
            return HomeAlertSummary(
                kind = HomeAlertKind.ACTIVE_ALERT,
                primaryArea = primaryArea,
                topAlert = watchedActive.first(),
                activeCountInArea = 0,
                activeCountAllAreas = activeAll.size,
                isFromWatchedArea = true,
            )
        }

        return HomeAlertSummary(
            kind = HomeAlertKind.NO_ACTIVE_ALERTS,
            primaryArea = primaryArea,
            topAlert = null,
            activeCountInArea = 0,
            activeCountAllAreas = activeAll.size,
            isFromWatchedArea = false,
        )
    }

    fun summarizeMapPlaces(places: List<EmergencyPlace>): HomeDemoMapCounts {
        var openShelters = 0
        var totalShelters = 0
        var confirmedHazards = 0
        var unconfirmedHazards = 0
        var safeGrounds = 0

        for (place in places) {
            when (place) {
                is ShelterPlace -> {
                    totalShelters += 1
                    if (SafeRouter.isShelterEligible(place)) openShelters += 1
                }
                is RoadHazardPlace -> {
                    if (place.confirmation == HazardConfirmation.CONFIRMED) {
                        confirmedHazards += 1
                    } else {
                        unconfirmedHazards += 1
                    }
                }
                is SafeAreaPlace -> safeGrounds += 1
            }
        }

        return HomeDemoMapCounts(
            openShelters = openShelters,
            totalShelters = totalShelters,
            confirmedHazards = confirmedHazards,
            unconfirmedHazards = unconfirmedHazards,
            safeGrounds = safeGrounds,
        )
    }
}
