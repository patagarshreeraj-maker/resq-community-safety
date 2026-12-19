package com.resq.emergencymap

import android.content.Intent
import com.resq.emergencymap.data.EmergencyContact
import com.resq.emergencymap.data.GeoCoordinate
import com.resq.emergencymap.data.ResidentSosProfile
import com.resq.emergencymap.data.SampleMapRepository
import com.resq.emergencymap.data.SosDeliveryStatus
import com.resq.emergencymap.data.SosDialerHelper
import com.resq.emergencymap.data.SosHelpType
import com.resq.emergencymap.data.SosLifecycleStatus
import com.resq.emergencymap.data.SosLocationSource
import com.resq.emergencymap.data.SosLogic
import com.resq.emergencymap.data.SosResponderRole
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SosLogicTest {

    @Test
    fun oneTapSosCreatesDefaultMessageAndRespectsOptInProfileSharing() {
        val profile = ResidentSosProfile(
            fullName = "Ramesh Gowda",
            callbackNumber = "+91 98450 00112",
            medicalOrAccessibilityNote = "Needs asthma inhaler",
            shareNameInSos = true,
            shareCallbackNumberInSos = false,
            shareMedicalNoteInSos = false,
        )
        val contacts = listOf(
            EmergencyContact(
                id = "c1",
                label = "Kavita Gowda",
                role = "Family",
                phoneNumber = "+91 98450 11223",
                note = "Sister",
                isPlaceholder = false,
                isTrustedSosContact = true,
                shareExactLocationOnSos = true,
                relationship = "Sister",
            ),
        )

        val sos = SosLogic.createOneTapSosRequest(
            existingRequests = emptyList(),
            profile = profile,
            contacts = contacts,
            locationCapture = null,
            isOffline = false,
        )

        assertEquals(SosLogic.DEFAULT_SOS_MESSAGE_EN, sos.message)
        assertNull(sos.helpType)
        assertEquals("Ramesh Gowda", sos.sharedProfile.name)
        assertNull(sos.sharedProfile.callbackNumber)
        assertNull(sos.sharedProfile.medicalOrAccessibilityNote)
        assertFalse(sos.helpIsOnTheWay)
        assertFalse(sos.governmentConnectionConfigured)
        assertEquals(1, sos.contactDeliveries.size)
        assertEquals(SosDeliveryStatus.SAVED, sos.contactDeliveries.first().deliveryStatus)
        assertEquals(
            "Saved (Demo — not sent)",
            SosLogic.getDeliveryStatusLabel(SosDeliveryStatus.SENT, backendConfigured = false),
        )
    }

    @Test
    fun cancelAndResolveStopLocationSharingAndScrubExactLocation() {
        val capture = SosLogic.buildLocationCapture(
            coordinate = GeoCoordinate(15.3612, 75.1310, 0.50f, 0.55f),
            accuracyMeters = null,
            source = SosLocationSource.MANUAL_PIN,
            intersections = SampleMapRepository.intersections,
        )
        val activeSos = SosLogic.createOneTapSosRequest(
            existingRequests = emptyList(),
            profile = ResidentSosProfile(),
            contacts = emptyList(),
            locationCapture = capture,
        )
        assertTrue(activeSos.isSharingLocation)
        assertNotNull(activeSos.exactLocation)
        assertEquals(SosLocationSource.MANUAL_PIN, activeSos.exactLocation?.source)

        val resolved = SosLogic.finishSosRequest(
            requests = listOf(activeSos),
            sosId = activeSos.id,
            nextStatus = SosLifecycleStatus.RESOLVED,
        ).first()

        assertEquals(SosLifecycleStatus.RESOLVED, resolved.status)
        assertFalse(resolved.isSharingLocation)
        assertNull(resolved.exactLocation)
    }

    @Test
    fun volunteerPrivacyGatingAndHelpIsOnTheWayOnlyAfterConfirmation() {
        val capture = SosLogic.buildLocationCapture(
            coordinate = GeoCoordinate(15.3629, 75.1348, 0.76f, 0.69f),
            accuracyMeters = 14,
            source = SosLocationSource.GPS,
            intersections = SampleMapRepository.intersections,
        )
        val sos = SosLogic.createOneTapSosRequest(
            existingRequests = emptyList(),
            profile = ResidentSosProfile(fullName = "Meenakshi", shareNameInSos = true),
            contacts = emptyList(),
            locationCapture = capture,
            helpType = SosHelpType.MEDICAL,
        )

        // Opted-out volunteer sees zero requests
        val optedOut = SosLogic.getVisibleSosForViewer(
            requests = listOf(sos),
            viewerRole = SosResponderRole.VERIFIED_VOLUNTEER,
            isVolunteerOptedIn = false,
        )
        assertTrue(optedOut.isEmpty())

        // Opted-in volunteer sees request WITHOUT exact pin or name before accepting
        val optedInBeforeAccept = SosLogic.getVisibleSosForViewer(
            requests = listOf(sos),
            viewerRole = SosResponderRole.VERIFIED_VOLUNTEER,
            isVolunteerOptedIn = true,
        ).first()
        assertFalse(optedInBeforeAccept.canViewExactLocation)
        assertFalse(optedInBeforeAccept.canViewPersonalDetails)
        assertNull(optedInBeforeAccept.request.exactLocation)
        assertNull(optedInBeforeAccept.request.sharedProfile.name)

        // Acknowledge does NOT set helpIsOnTheWay
        val acknowledged = SosLogic.acknowledgeSosRequest(
            requests = listOf(sos),
            sosId = sos.id,
            responderName = "Meera Rao",
            responderRoleLabel = "Panchayat Responder",
        )
        assertFalse(acknowledged.first().helpIsOnTheWay)

        // Volunteer accepts -> unlocks exact pin, name, and sets Help is on the way
        val accepted = SosLogic.acceptSosRequest(
            requests = acknowledged,
            sosId = sos.id,
            responderName = "Suresh Naik",
            responderRoleLabel = "Verified Nearby Volunteer",
            responderKind = SosResponderRole.VERIFIED_VOLUNTEER,
        )
        assertTrue(accepted.first().helpIsOnTheWay)
        assertEquals(SosLifecycleStatus.HELP_ON_THE_WAY, accepted.first().status)

        val optedInAfterAccept = SosLogic.getVisibleSosForViewer(
            requests = accepted,
            viewerRole = SosResponderRole.VERIFIED_VOLUNTEER,
            isVolunteerOptedIn = true,
        ).first()
        assertTrue(optedInAfterAccept.canViewExactLocation)
        assertTrue(optedInAfterAccept.canViewPersonalDetails)
        assertNotNull(optedInAfterAccept.request.exactLocation)
        assertEquals("Meenakshi", optedInAfterAccept.request.sharedProfile.name)
    }

    @Test
    fun call112UsesActionDialAndNeverActionCall() {
        assertEquals(Intent.ACTION_DIAL, SosDialerHelper.DIAL_ACTION)
        assertEquals("tel:112", SosDialerHelper.EMERGENCY_NUMBER_URI)
    }
}
