package com.resq.emergencymap

import com.resq.emergencymap.data.AlertFilterMode
import com.resq.emergencymap.data.AlertLifecycleStatus
import com.resq.emergencymap.data.AlertSeverity
import com.resq.emergencymap.data.AlertTrustTier
import com.resq.emergencymap.data.AlertLogic
import com.resq.emergencymap.data.SampleAlertRepository
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AlertLogicTest {

    private val fixedNowMs = 1_735_000_000_000L

    @Test
    fun sortAlertsPlacesActiveHighRiskFirstAndExpiredLast() {
        val alerts = SampleAlertRepository.buildInitialDemoAlerts(fixedNowMs)
        val sorted = AlertLogic.sortAlerts(alerts.reversed())

        assertEquals(AlertSeverity.HIGH, sorted.first().severity)
        assertTrue(sorted.first().lifecycleStatus != AlertLifecycleStatus.EXPIRED)
        assertEquals(AlertLifecycleStatus.EXPIRED, sorted.last().lifecycleStatus)
    }

    @Test
    fun filterAlertsSupportsMyAreaHighRiskAndActiveOnly() {
        val alerts = SampleAlertRepository.buildInitialDemoAlerts(fixedNowMs)

        val myArea = AlertLogic.filterAlerts(
            alerts = alerts,
            filterMode = AlertFilterMode.MY_AREA,
            monitoredAreaIds = setOf("area-market-canal"),
        )
        assertTrue(myArea.isNotEmpty())
        assertTrue(myArea.all { it.areaId == "area-market-canal" })

        val highRisk = AlertLogic.filterAlerts(
            alerts = alerts,
            filterMode = AlertFilterMode.HIGH_RISK,
            monitoredAreaIds = emptySet(),
        )
        assertTrue(highRisk.isNotEmpty())
        assertTrue(
            highRisk.all {
                it.severity == AlertSeverity.HIGH &&
                    it.lifecycleStatus != AlertLifecycleStatus.EXPIRED
            }
        )

        val activeOnly = AlertLogic.filterAlerts(
            alerts = alerts,
            filterMode = AlertFilterMode.ACTIVE_ONLY,
            monitoredAreaIds = emptySet(),
        )
        assertTrue(activeOnly.none { it.lifecycleStatus == AlertLifecycleStatus.EXPIRED })
    }

    @Test
    fun countUnreadActiveAlertsExcludesExpiredAndReadAlerts() {
        val alerts = SampleAlertRepository.buildInitialDemoAlerts(fixedNowMs)
        val totalActive = alerts.count { it.lifecycleStatus != AlertLifecycleStatus.EXPIRED }
        assertEquals(totalActive, AlertLogic.countUnreadActiveAlerts(alerts, emptySet()))

        val firstActiveId = alerts.first { it.lifecycleStatus != AlertLifecycleStatus.EXPIRED }.id
        assertEquals(
            totalActive - 1,
            AlertLogic.countUnreadActiveAlerts(alerts, setOf(firstActiveId)),
        )
    }

    @Test
    fun findNearestVillageAreaMatchesClosestPanchayatByGps() {
        val northTarget = SampleAlertRepository.villageAreas.first { it.id == "area-high-ground-north" }
        val matched = AlertLogic.findNearestVillageArea(
            lat = northTarget.center.lat + 0.0005,
            lng = northTarget.center.lng - 0.0004,
            areas = SampleAlertRepository.villageAreas,
        )
        assertNotNull(matched)
        assertEquals("area-high-ground-north", matched?.id)
    }

    @Test
    fun evaluateAlertFreshnessFlagsStaleAtThirtyMinutes() {
        val fresh = AlertLogic.evaluateAlertFreshness(
            lastCheckedEpochMs = fixedNowMs - 12L * 60_000L,
            nowEpochMs = fixedNowMs,
        )
        assertFalse(fresh.isStale)
        assertNull(fresh.warningMessageEn)
        assertNull(fresh.warningMessageKn)

        val stale = AlertLogic.evaluateAlertFreshness(
            lastCheckedEpochMs = fixedNowMs - 35L * 60_000L,
            nowEpochMs = fixedNowMs,
        )
        assertTrue(stale.isStale)
        assertEquals(35L, stale.ageMinutes)
        assertNotNull(stale.warningMessageEn)
        assertNotNull(stale.warningMessageKn)
    }

    @Test
    fun demoAlertsNeverClaimOfficialPartnerTier() {
        val alerts = SampleAlertRepository.buildInitialDemoAlerts(fixedNowMs)
        assertTrue(alerts.none { it.trustTier == AlertTrustTier.OFFICIAL_PARTNER_ONLY })
    }
}
