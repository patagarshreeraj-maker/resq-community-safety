package com.resq.emergencymap

import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.CoordinatorReviewDecision
import com.resq.emergencymap.data.GeoCoordinate
import com.resq.emergencymap.data.HazardReportCategory
import com.resq.emergencymap.data.HazardReportDraft
import com.resq.emergencymap.data.HazardReportLogic
import com.resq.emergencymap.data.HazardReportStatus
import com.resq.emergencymap.data.PrivateReportMedia
import com.resq.emergencymap.data.ReportDeliveryState
import com.resq.emergencymap.data.ReportSourceKind
import com.resq.emergencymap.data.SampleMapRepository
import com.resq.emergencymap.routing.SafeRouter
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class HazardReportLogicTest {

    @Test
    fun hasExactSixRequiredCategories() {
        val labels = HazardReportCategory.entries.map { it.labelEn }
        assertEquals(
            listOf(
                "Flooding or rising water",
                "Blocked or damaged road/bridge",
                "Landslide or debris",
                "Earthquake damage to a building or road",
                "Shelter full/closed or supplies unavailable",
                "Other",
            ),
            labels,
        )
    }

    @Test
    fun hasAllSevenRequiredMyReportsStatuses() {
        val labels = HazardReportStatus.entries.map { it.labelEn }
        assertEquals(
            listOf(
                "Draft",
                "Waiting to send",
                "Pending review",
                "Verified",
                "Not confirmed",
                "Duplicate",
                "Resolved",
            ),
            labels,
        )
    }

    @Test
    fun validateDraftFlagsMissingCategoryLocationAndLongDescription() {
        val errors = HazardReportLogic.validateDraft(
            HazardReportDraft(
                category = null,
                incidentLocation = null,
                description = "x".repeat(250),
            )
        )
        assertTrue(errors.hasErrors)
        assertNotNull(errors.categoryError)
        assertNotNull(errors.locationError)
        assertNotNull(errors.descriptionError)
    }

    @Test
    fun savedReportNeverShowsSubmittedWithoutServerReceiptAndStripsPublicMedia() {
        val saved = HazardReportLogic.buildSavedReport(
            draft = HazardReportDraft(
                category = HazardReportCategory.FLOODING_RISING_WATER,
                incidentLocation = GeoCoordinate(15.3675, 75.1305, 0.52f, 0.50f),
                incidentLocationLabel = "At Civic Square Junction",
                description = "Water rising past the curb.",
                privatePhoto = PrivateReportMedia(
                    isVideoClip = false,
                    displayName = "flood.jpg",
                    localUriString = "content://com.resq.emergencymap.fileprovider/private_reports/flood.jpg",
                ),
                privateVideoClip = PrivateReportMedia(
                    isVideoClip = true,
                    displayName = "clip.mp4",
                    localUriString = "content://com.resq.emergencymap.fileprovider/private_reports/clip.mp4",
                ),
            ),
            existingReports = emptyList(),
            nowEpochMs = 1_700_000_000_000L,
            random = Random(42),
        )

        assertTrue(saved.reportCode.startsWith("RESQ-RPT-"))
        assertEquals(HazardReportStatus.PENDING_REVIEW, saved.status)
        assertEquals(ReportDeliveryState.SAVED_ON_DEVICE_ONLY, saved.deliveryState)
        assertNull(saved.serverReceiptId)
        assertTrue(saved.isDemoLocalOnly)
        assertFalse(saved.sentToAuthorities)
        assertFalse(HazardReportLogic.canShowSubmittedLabel(saved))
        assertFalse(
            HazardReportLogic.deliveryBadgeLabel(saved, AppLanguage.EN)
                .lowercase()
                .contains("submitted")
        )

        val publicPin = HazardReportLogic.toPublicPendingPin(saved)
        assertNotNull(publicPin)
        assertEquals("Pending review", publicPin!!.statusLabelEn)
        assertTrue(publicPin.hasPrivatePhoto)
        assertTrue(publicPin.hasPrivateVideoClip)
        assertFalse(publicPin.toString().contains("fileprovider"))
    }

    @Test
    fun offlineSaveSetsWaitingToSendAndDraftStaysOffPublicMap() {
        val draft = HazardReportLogic.buildDraftReport(
            draft = HazardReportDraft(
                category = HazardReportCategory.LANDSLIDE_DEBRIS,
                incidentLocation = null,
                description = "Unfinished local draft",
            ),
            existingReports = emptyList(),
        )
        assertEquals(HazardReportStatus.DRAFT, draft.status)
        assertEquals(ReportDeliveryState.SAVED_ON_DEVICE_ONLY, draft.deliveryState)
        assertNull(HazardReportLogic.toPublicPendingPin(draft))

        val offlineReport = HazardReportLogic.buildSavedReport(
            draft = HazardReportDraft(
                category = HazardReportCategory.BLOCKED_DAMAGED_ROAD_BRIDGE,
                incidentLocation = GeoCoordinate(15.365, 75.128, 0.48f, 0.55f),
                incidentLocationLabel = "Near Main Circle",
            ),
            existingReports = listOf(draft),
            isOffline = true,
        )
        assertEquals(HazardReportStatus.WAITING_TO_SEND, offlineReport.status)
        assertEquals(ReportDeliveryState.SAVED_ON_DEVICE_ONLY, offlineReport.deliveryState)
        assertFalse(HazardReportLogic.canShowSubmittedLabel(offlineReport))
    }

    @Test
    fun demoStatusUpdatePreservesDeviceOnlyDeliveryAndAvoidsCodeCollisions() {
        val generated = HazardReportLogic.generateReportCode(
            existingCodes = setOf("RESQ-RPT-1234"),
            random = Random(7),
        )
        assertNotEquals("RESQ-RPT-1234", generated)

        val saved = HazardReportLogic.buildSavedReport(
            draft = HazardReportDraft(
                category = HazardReportCategory.OTHER,
                incidentLocation = SampleMapRepository.intersections.first().coordinate,
                incidentLocationLabel = SampleMapRepository.intersections.first().name,
            ),
            existingReports = emptyList(),
        )
        val updated = HazardReportLogic.updateDemoReportStatus(
            reports = listOf(saved),
            reportId = saved.id,
            nextStatus = HazardReportStatus.VERIFIED,
        )
        assertEquals(HazardReportStatus.VERIFIED, updated.first().status)
        assertEquals(ReportDeliveryState.SAVED_ON_DEVICE_ONLY, updated.first().deliveryState)
        assertFalse(HazardReportLogic.canShowSubmittedLabel(updated.first()))

        val routePlan = SafeRouter.findBestSafeShelterRoute(
            originCoordinate = SampleMapRepository.intersections.first().coordinate,
            originLabel = SampleMapRepository.intersections.first().name,
            originNodeId = SampleMapRepository.intersections.first().id,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = SampleMapRepository.places,
            extraBlockedRoadIds = emptySet(),
        )
        assertNotNull(routePlan.primaryRoute)
    }

    @Test
    fun coordinatorReviewValidatesInputAndRecordsTraceableAuditTrail() {
        assertNotNull(HazardReportLogic.validateReviewInput(reviewerName = "   ", reason = ""))
        assertNotNull(HazardReportLogic.validateReviewInput(reviewerName = "Meera Rao", reason = "r".repeat(260)))
        assertNull(HazardReportLogic.validateReviewInput(reviewerName = "Meera Rao", reason = "Field team verified"))

        val saved = HazardReportLogic.buildSavedReport(
            draft = HazardReportDraft(
                category = HazardReportCategory.FLOODING_RISING_WATER,
                incidentLocation = GeoCoordinate(15.3675, 75.1305, 0.52f, 0.50f),
                incidentLocationLabel = "At Civic Square Junction",
                description = "Knee-deep water on road.",
                privatePhoto = PrivateReportMedia(
                    isVideoClip = false,
                    displayName = "water.jpg",
                    localUriString = "content://com.resq.emergencymap.fileprovider/private_reports/water.jpg",
                ),
            ),
            existingReports = emptyList(),
            nowEpochMs = 1_700_000_000_000L,
            random = Random(99),
        )

        val verifiedList = HazardReportLogic.applyCoordinatorReviewDecision(
            reports = listOf(saved),
            reportId = saved.id,
            decision = CoordinatorReviewDecision.VERIFIED,
            reviewerName = "Meera Rao",
            reviewerRole = "Panchayat Disaster Desk",
            reason = "Confirmed 0.6m water depth with ward volunteer.",
            nowEpochMs = 1_700_000_600_000L,
        )
        val verified = verifiedList.first()
        assertEquals(HazardReportStatus.VERIFIED, verified.status)
        assertNotNull(verified.latestReview)
        assertEquals("Meera Rao", verified.latestReview!!.reviewerName)
        assertEquals("Panchayat Disaster Desk", verified.latestReview!!.reviewerRole)
        assertEquals(HazardReportStatus.PENDING_REVIEW, verified.latestReview!!.previousStatus)
        assertEquals(HazardReportStatus.VERIFIED, verified.latestReview!!.newStatus)
        assertEquals(1, verified.reviewHistory.size)

        val verifiedPin = HazardReportLogic.toPublicPendingPin(verified)
        assertNotNull(verifiedPin)
        assertTrue(verifiedPin!!.isVerified)
        assertEquals("Meera Rao (Panchayat Disaster Desk)", verifiedPin.reviewedByLabel)
        assertEquals("Confirmed 0.6m water depth with ward volunteer.", verifiedPin.reviewReason)
        assertFalse(verifiedPin.toString().contains("fileprovider"))

        val resolvedList = HazardReportLogic.applyCoordinatorReviewDecision(
            reports = verifiedList,
            reportId = saved.id,
            decision = CoordinatorReviewDecision.RESOLVED,
            reviewerName = "Arun Kulkarni",
            reviewerRole = "Ward Field Coordinator",
            reason = "Drain cleared.",
            nowEpochMs = 1_700_001_200_000L,
        )
        assertEquals(HazardReportStatus.RESOLVED, resolvedList.first().status)
        assertEquals(2, resolvedList.first().reviewHistory.size)
        assertEquals(HazardReportStatus.VERIFIED, resolvedList.first().latestReview!!.previousStatus)
    }

    @Test
    fun notConfirmedAndDuplicateAreExcludedFromPublicMapAndSamplesStayOutOfMyReports() {
        val seeded = HazardReportLogic.ensureSampleIncomingReports(emptyList(), nowEpochMs = 1_700_000_000_000L)
        assertEquals(2, seeded.size)
        assertTrue(seeded.all { it.sourceKind == ReportSourceKind.SAMPLE_INCOMING_DEMO })
        assertTrue(HazardReportLogic.getResidentOwnReports(seeded).isEmpty())
        assertEquals(2, HazardReportLogic.getCoordinatorIncomingReports(seeded).size)

        val unverifiedPin = HazardReportLogic.toPublicPendingPin(seeded.first())
        assertNotNull(unverifiedPin)
        assertFalse(unverifiedPin!!.isVerified)

        val afterNotConfirmed = HazardReportLogic.applyCoordinatorReviewDecision(
            reports = seeded,
            reportId = seeded[0].id,
            decision = CoordinatorReviewDecision.NOT_CONFIRMED,
            reviewerName = "Meera Rao",
            reviewerRole = "Panchayat Desk",
            reason = "Site checked clear.",
        )
        assertNull(HazardReportLogic.toPublicPendingPin(afterNotConfirmed[0]))

        val afterDuplicate = HazardReportLogic.applyCoordinatorReviewDecision(
            reports = afterNotConfirmed,
            reportId = seeded[1].id,
            decision = CoordinatorReviewDecision.DUPLICATE,
            reviewerName = "Meera Rao",
            reviewerRole = "Panchayat Desk",
            reason = "Matches existing report.",
        )
        assertNull(HazardReportLogic.toPublicPendingPin(afterDuplicate[1]))
    }
}
