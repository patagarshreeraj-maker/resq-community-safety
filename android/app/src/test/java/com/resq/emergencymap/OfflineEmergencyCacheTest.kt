package com.resq.emergencymap

import com.resq.emergencymap.data.FailureStateKind
import com.resq.emergencymap.data.OfflineCacheLogic
import com.resq.emergencymap.data.RoutePlanStatus
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class OfflineEmergencyCacheTest {

    @Test
    fun defaultContactsAreEditablePlaceholdersWithNoInventedNumbers() {
        assertTrue(OfflineCacheLogic.defaultPlaceholderContacts.isNotEmpty())
        OfflineCacheLogic.defaultPlaceholderContacts.forEach { contact ->
            assertTrue("Expected placeholder flag on ${contact.id}", contact.isPlaceholder)
            assertTrue(
                "Expected placeholder text instead of invented emergency digits on ${contact.id}",
                OfflineCacheLogic.isPlaceholderPhoneNumber(contact.phoneNumber),
            )
        }
        assertFalse(OfflineCacheLogic.isPlaceholderPhoneNumber("+91-836-220-0100"))
    }

    @Test
    fun evaluatesFreshVsStaleCacheThresholds() {
        val now = 1_750_000_000_000L
        val fresh = OfflineCacheLogic.evaluateCacheFreshness(
            savedAtEpochMs = now - 15 * 60_000L,
            nowEpochMs = now,
        )
        assertFalse(fresh.isStale)
        assertEquals(15L, fresh.ageMinutes)
        assertNull(fresh.warningMessage)

        val stale = OfflineCacheLogic.evaluateCacheFreshness(
            savedAtEpochMs = now - 125 * 60_000L,
            nowEpochMs = now,
        )
        assertTrue(stale.isStale)
        assertEquals(125L, stale.ageMinutes)
        assertNotNull(stale.warningMessage)
        assertTrue(stale.warningMessage!!.contains("outdated"))
    }

    @Test
    fun buildsAllSixPlainLanguageFailureNotices() {
        val now = 1_750_000_000_000L
        val staleFreshness = OfflineCacheLogic.evaluateCacheFreshness(
            savedAtEpochMs = now - 210 * 60_000L,
            nowEpochMs = now,
        )

        val notices = OfflineCacheLogic.buildActiveFailureNotices(
            isOnline = false,
            hasMapsApiKey = false,
            locationDenied = true,
            shelterFreshness = staleFreshness,
            routePlanStatus = RoutePlanStatus.NO_SAFE_ROUTE,
            openShelterCount = 0,
        )

        val kinds = notices.map { it.kind }.toSet()
        assertTrue(kinds.contains(FailureStateKind.NO_INTERNET))
        assertTrue(kinds.contains(FailureStateKind.NO_MAP_KEY))
        assertTrue(kinds.contains(FailureStateKind.DENIED_LOCATION))
        assertTrue(kinds.contains(FailureStateKind.STALE_DATA))
        assertTrue(kinds.contains(FailureStateKind.NO_OPEN_SHELTERS))
        assertTrue(kinds.contains(FailureStateKind.NO_SAFE_ROUTE))

        val offlineNotice = notices.first { it.kind == FailureStateKind.NO_INTERNET }
        assertTrue(offlineNotice.message.lowercase().contains("google map tiles"))
    }

    @Test
    fun offlineBasemapDisclaimerDoesNotPromiseOfflineTiles() {
        val disclaimer = OfflineCacheLogic.OFFLINE_BASEMAP_DISCLAIMER.lowercase()
        assertTrue(disclaimer.contains("saved shelter details"))
        assertTrue(disclaimer.contains("not guaranteed"))
    }
}
