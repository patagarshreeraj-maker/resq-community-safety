package com.resq.emergencymap.data

import android.content.Context
import com.resq.emergencymap.routing.SafeRouter
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.hypot
import kotlin.math.roundToInt
import kotlin.random.Random

/**
 * Exact 6 resident hazard report categories for ResQ.
 */
enum class HazardReportCategory(
    val labelEn: String,
    val labelKn: String,
    val helperEn: String,
    val helperKn: String,
) {
    FLOODING_RISING_WATER(
        labelEn = "Flooding or rising water",
        labelKn = "ಪ್ರವಾಹ ಅಥವಾ ಏರುತ್ತಿರುವ ನೀರು",
        helperEn = "Deep water on roads, overflowing drains, or rising river water",
        helperKn = "ರಸ್ತೆಯಲ್ಲಿ ನಿಂತ ನೀರು, ತುಂಬಿದ ಚರಂಡಿ ಅಥವಾ ಏರುತ್ತಿರುವ ನೀರು",
    ),
    BLOCKED_DAMAGED_ROAD_BRIDGE(
        labelEn = "Blocked or damaged road/bridge",
        labelKn = "ಮುಚ್ಚಿದ ಅಥವಾ ಹಾನಿಗೊಳಗಾದ ರಸ್ತೆ/ಸೇತುವೆ",
        helperEn = "Fallen tree, downed wires, broken culvert, or washed-out bridge",
        helperKn = "ಬಿದ್ದ ಮರ, ವಿದ್ಯುತ್ ತಂತಿ, ಮುರಿದ ಸೇತುವೆ ಅಥವಾ ರಸ್ತೆ ತಡೆ",
    ),
    LANDSLIDE_DEBRIS(
        labelEn = "Landslide or debris",
        labelKn = "ಭೂಕುಸಿತ ಅಥವಾ ಅವಶೇಷಗಳು",
        helperEn = "Mudslide, fallen rocks, or heavy debris blocking access",
        helperKn = "ಮಣ್ಣು ಕುಸಿತ, ಬಂಡೆಗಳು ಅಥವಾ ರಸ್ತೆಯಲ್ಲಿ ಬಿದ್ದ ಅವಶೇಷಗಳು",
    ),
    EARTHQUAKE_DAMAGE(
        labelEn = "Earthquake damage to a building or road",
        labelKn = "ಭೂಕಂಪದಿಂದ ಕಟ್ಟಡ ಅಥವಾ ರಸ್ತೆಗೆ ಹಾನಿ",
        helperEn = "Cracked walls, collapsed structure, or buckled pavement",
        helperKn = "ಬಿರುಕು ಬಿಟ್ಟ ಗೋಡೆ, ಕುಸಿದ ಕಟ್ಟಡ ಅಥವಾ ಹಾನಿಗೊಳಗಾದ ರಸ್ತೆ",
    ),
    SHELTER_FULL_SUPPLIES_UNAVAILABLE(
        labelEn = "Shelter full/closed or supplies unavailable",
        labelKn = "ಆಶ್ರಯ ತುಂಬಿದೆ/ಮುಚ್ಚಿದೆ ಅಥವಾ ಸಾಮಗ್ರಿ ಇಲ್ಲ",
        helperEn = "No space left, locked shelter gate, or missing water/medicine",
        helperKn = "ಸ್ಥಳವಿಲ್ಲ, ಬಾಗಿಲು ಮುಚ್ಚಿದೆ ಅಥವಾ ನೀರು/ಔಷಧಿ ಲಭ್ಯವಿಲ್ಲ",
    ),
    OTHER(
        labelEn = "Other",
        labelKn = "ಇತರೆ",
        helperEn = "Any other local safety issue residents should know about",
        helperKn = "ಇತರ ಯಾವುದೇ ಸ್ಥಳೀಯ ಸುರಕ್ಷತಾ ಸಮಸ್ಯೆ",
    );

    fun labelFor(language: AppLanguage): String =
        if (language == AppLanguage.KN) labelKn else labelEn

    fun helperFor(language: AppLanguage): String =
        if (language == AppLanguage.KN) helperKn else helperEn
}

/**
 * Clear resident-facing hazard report statuses for "My Reports".
 */
enum class HazardReportStatus(
    val labelEn: String,
    val labelKn: String,
    val explanationEn: String,
    val explanationKn: String,
) {
    DRAFT(
        labelEn = "Draft",
        labelKn = "ಕರಡು",
        explanationEn = "Saved unfinished on this device. You can reopen and edit it anytime, even offline.",
        explanationKn = "ಈ ಸಾಧನದಲ್ಲಿ ಅಪೂರ್ಣವಾಗಿ ಉಳಿಸಲಾಗಿದೆ. ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆಯೂ ಯಾವಾಗ ಬೇಕಾದರೂ ತಿದ್ದುಪಡಿ ಮಾಡಬಹುದು.",
    ),
    WAITING_TO_SEND(
        labelEn = "Waiting to send",
        labelKn = "ಕಳುಹಿಸಲು ಕಾಯುತ್ತಿದೆ",
        explanationEn = "Saved on this device while offline or without a server connection. Not yet received by any server.",
        explanationKn = "ಆಫ್‌ಲೈನ್ ಅಥವಾ ಸರ್ವರ್ ಸಂಪರ್ಕವಿಲ್ಲದ ಕಾರಣ ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗಿದೆ. ಯಾವುದೇ ಸರ್ವರ್‌ಗೆ ತಲುಪಿಲ್ಲ.",
    ),
    PENDING_REVIEW(
        labelEn = "Pending review",
        labelKn = "ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ",
        explanationEn = "Saved as a local demo report awaiting review. Does not automatically trigger alerts or block roads.",
        explanationKn = "ಪರಿಶೀಲನೆಗೆ ಬಾಕಿ ಇರುವ ಸ್ಥಳೀಯ ಪ್ರದರ್ಶನ ವರದಿ. ಇದು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಎಚ್ಚರಿಕೆ ಅಥವಾ ರಸ್ತೆ ತಡೆ ಮಾಡುವುದಿಲ್ಲ.",
    ),
    VERIFIED(
        labelEn = "Verified",
        labelKn = "ದೃಢೀಕರಿಸಲಾಗಿದೆ",
        explanationEn = "Demo status example showing a report confirmed by a reviewer. No real server or authority was contacted.",
        explanationKn = "ಪರಿಶೀಲಕರಿಂದ ದೃಢೀಕರಿಸಲ್ಪಟ್ಟ ಸ್ಥಿತಿಯ ಪ್ರದರ್ಶನ. ಯಾವುದೇ ನಿಜವಾದ ಅಧಿಕಾರಿಗೆ ಕಳುಹಿಸಿಲ್ಲ.",
    ),
    NOT_CONFIRMED(
        labelEn = "Not confirmed",
        labelKn = "ದೃಢೀಕರಿಸಲಾಗಿಲ್ಲ",
        explanationEn = "Demo status example showing reviewers could not verify the hazard at the marked location.",
        explanationKn = "ಗುರುತಿಸಿದ ಸ್ಥಳದಲ್ಲಿ ಅಪಾಯವನ್ನು ದೃಢೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ ಎಂಬ ಸ್ಥಿತಿಯ ಪ್ರದರ್ಶನ.",
    ),
    DUPLICATE(
        labelEn = "Duplicate",
        labelKn = "ನಕಲು ವರದಿ",
        explanationEn = "Demo status example showing another report already covers the same incident location.",
        explanationKn = "ಇದೇ ಘಟನೆಯ ಬಗ್ಗೆ ಈಗಾಗಲೇ ಇನ್ನೊಂದು ವರದಿ ಇದೆ ಎಂಬ ಸ್ಥಿತಿಯ ಪ್ರದರ್ಶನ.",
    ),
    RESOLVED(
        labelEn = "Resolved",
        labelKn = "ಪರಿಹರಿಸಲಾಗಿದೆ",
        explanationEn = "Demo status example showing the reported issue has been cleared or closed.",
        explanationKn = "ವರದಿ ಮಾಡಿದ ಸಮಸ್ಯೆ ಪರಿಹಾರವಾಗಿದೆ ಅಥವಾ ಮುಕ್ತಾಯವಾಗಿದೆ ಎಂಬ ಸ್ಥಿತಿಯ ಪ್ರದರ್ಶನ.",
    );

    fun labelFor(language: AppLanguage): String =
        if (language == AppLanguage.KN) labelKn else labelEn

    fun explanationFor(language: AppLanguage): String =
        if (language == AppLanguage.KN) explanationKn else explanationEn
}

/**
 * Explicit delivery truth: "Submitted" is NEVER shown unless a server confirms receipt.
 */
enum class ReportDeliveryState {
    SAVED_ON_DEVICE_ONLY,
    RECEIVED_BY_SERVER,
}

enum class HazardReportFlowStep { FORM, REVIEW, CONFIRMED }

data class PrivateReportMedia(
    val isVideoClip: Boolean,
    val displayName: String,
    val localUriString: String,
    val durationLimitNote: String? = null,
    val isPrivateToReport: Boolean = true,
)

data class HazardReportDraft(
    val editingReportId: String? = null,
    val category: HazardReportCategory? = null,
    val incidentLocation: GeoCoordinate? = null,
    val incidentLocationLabel: String = "",
    val startedFromGps: Boolean = false,
    val description: String = "",
    val privatePhoto: PrivateReportMedia? = null,
    val privateVideoClip: PrivateReportMedia? = null,
)

data class HazardReportValidationErrors(
    val categoryError: String? = null,
    val locationError: String? = null,
    val descriptionError: String? = null,
) {
    val hasErrors: Boolean
        get() = categoryError != null || locationError != null || descriptionError != null
}

enum class CoordinatorReviewDecision(
    val status: HazardReportStatus,
    val actionLabelEn: String,
    val actionLabelKn: String,
) {
    VERIFIED(HazardReportStatus.VERIFIED, "Mark Verified", "ದೃಢೀಕರಿಸಿ"),
    NOT_CONFIRMED(HazardReportStatus.NOT_CONFIRMED, "Not confirmed", "ದೃಢೀಕರಿಸಲಾಗಿಲ್ಲ"),
    DUPLICATE(HazardReportStatus.DUPLICATE, "Duplicate", "ನಕಲು"),
    RESOLVED(HazardReportStatus.RESOLVED, "Resolved", "ಪರಿಹರಿಸಲಾಗಿದೆ"),
}

enum class ReportSourceKind {
    RESIDENT_DEVICE,
    SAMPLE_INCOMING_DEMO,
}

data class ReportReviewAuditEntry(
    val id: String,
    val previousStatus: HazardReportStatus,
    val newStatus: HazardReportStatus,
    val reviewerName: String,
    val reviewerRole: String,
    val reason: String,
    val reviewedAtEpochMs: Long,
    val reviewedDateLabel: String,
    val reviewedAtLabel: String,
    val isPrototypeLocalOnly: Boolean = true,
)

data class ResidentHazardReport(
    val id: String,
    val reportCode: String,
    val category: HazardReportCategory,
    val incidentLocation: GeoCoordinate?,
    val incidentLocationLabel: String,
    val startedFromGps: Boolean,
    val description: String,
    /** Kept strictly private to this report & coordinator review; never displayed publicly on the map. */
    val privatePhoto: PrivateReportMedia? = null,
    /** Short recorded video clip (NOT live streaming); kept strictly private to this report & coordinator review. */
    val privateVideoClip: PrivateReportMedia? = null,
    val status: HazardReportStatus = HazardReportStatus.PENDING_REVIEW,
    val sourceKind: ReportSourceKind = ReportSourceKind.RESIDENT_DEVICE,
    val latestReview: ReportReviewAuditEntry? = null,
    val reviewHistory: List<ReportReviewAuditEntry> = emptyList(),
    val deliveryState: ReportDeliveryState = ReportDeliveryState.SAVED_ON_DEVICE_ONLY,
    val serverReceiptId: String? = null,
    val serverReceivedAtEpochMs: Long? = null,
    val isDemoLocalOnly: Boolean = true,
    val sentToAuthorities: Boolean = false,
    val createdAtEpochMs: Long,
    val createdDateLabel: String,
    val createdAtLabel: String,
    val updatedAtEpochMs: Long = createdAtEpochMs,
) {
    val statusLabel: String
        get() = status.labelEn
}

/**
 * Privacy-safe public map pin view model for a saved resident report.
 * Intentionally excludes privatePhoto and privateVideoClip URIs so public map overlays
 * can never display resident media, while clearly distinguishing Verified vs Unverified reports.
 */
data class PublicPendingReportPin(
    val id: String,
    val reportCode: String,
    val category: HazardReportCategory,
    val incidentLocation: GeoCoordinate,
    val incidentLocationLabel: String,
    val description: String,
    val status: HazardReportStatus = HazardReportStatus.PENDING_REVIEW,
    val isVerified: Boolean = status == HazardReportStatus.VERIFIED,
    val statusLabelEn: String = "Pending review",
    val statusLabelKn: String = "ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ",
    val createdAtLabel: String,
    val reviewedByLabel: String? = null,
    val reviewedAtLabel: String? = null,
    val reviewReason: String? = null,
    val hasPrivatePhoto: Boolean,
    val hasPrivateVideoClip: Boolean,
    val isDemoLocalOnly: Boolean = true,
    val sentToAuthorities: Boolean = false,
)

/**
 * Pure JVM-testable validation, report-code generation, coordinate projection,
 * delivery-state guardrails, and privacy-safe map pin logic for Resident Hazard Reports.
 */
object HazardReportLogic {

    const val MAX_DESCRIPTION_LENGTH = 240
    const val MAX_REVIEW_REASON_LENGTH = 240
    const val MAX_VIDEO_CLIP_SECONDS = 30
    const val DEFAULT_PROTOTYPE_REVIEWER_NAME = "A. Kulkarni (Prototype Staff)"
    const val DEFAULT_PROTOTYPE_REVIEWER_ROLE = "Gram Panchayat Response Desk"

    private const val MIN_LAT = 15.354
    private const val MAX_LAT = 15.381
    private const val MIN_LNG = 75.110
    private const val MAX_LNG = 75.144

    /**
     * Enforces the rule: NEVER show "Submitted" unless a server actually confirms receipt.
     */
    fun canShowSubmittedLabel(report: ResidentHazardReport): Boolean =
        report.deliveryState == ReportDeliveryState.RECEIVED_BY_SERVER &&
            !report.serverReceiptId.isNullOrBlank() &&
            !report.isDemoLocalOnly

    fun deliveryBadgeLabel(report: ResidentHazardReport, language: AppLanguage): String =
        if (canShowSubmittedLabel(report)) {
            if (language == AppLanguage.KN) "ಸರ್ವರ್ ಸ್ವೀಕರಿಸಿದೆ (ಸಲ್ಲಿಸಲಾಗಿದೆ)" else "Received by server (Submitted)"
        } else {
            if (language == AppLanguage.KN) "ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗಿದೆ (ಪ್ರದರ್ಶನ)" else "Saved on this device only (Demo)"
        }

    fun deliveryExplanation(report: ResidentHazardReport, language: AppLanguage): String =
        if (canShowSubmittedLabel(report)) {
            if (language == AppLanguage.KN) {
                "ಸರ್ವರ್ ರಸೀದಿ ಸಂಖ್ಯೆ: ${report.serverReceiptId}"
            } else {
                "Server confirmed receipt (Receipt ID: ${report.serverReceiptId})."
            }
        } else {
            if (language == AppLanguage.KN) {
                "ಯಾವುದೇ ಸರ್ವರ್, ಪಂಚಾಯತ್ ಅಥವಾ ತುರ್ತು ಸೇವೆಗೆ ಕಳುಹಿಸಲಾಗಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆಯೂ ಈ ಸಾಧನದಲ್ಲಿ ಲಭ್ಯವಿದೆ."
            } else {
                "Not received by a server and not sent to local authorities, Panchayat, or emergency services. Available offline on this device."
            }
        }

    fun projectSchematicToCoordinate(schematicX: Float, schematicY: Float): GeoCoordinate {
        val clampedX = schematicX.coerceIn(0.08f, 0.92f)
        val clampedY = schematicY.coerceIn(0.08f, 0.92f)
        val lat = MAX_LAT - clampedY * (MAX_LAT - MIN_LAT)
        val lng = MIN_LNG + clampedX * (MAX_LNG - MIN_LNG)
        return GeoCoordinate(
            lat = lat,
            lng = lng,
            schematicX = clampedX,
            schematicY = clampedY,
        )
    }

    fun projectLatLngToCoordinate(lat: Double, lng: Double): GeoCoordinate {
        val rawX = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)).toFloat().coerceIn(0.12f, 0.88f)
        val rawY = (1.0 - (lat - MIN_LAT) / (MAX_LAT - MIN_LAT)).toFloat().coerceIn(0.12f, 0.88f)
        return GeoCoordinate(
            lat = lat,
            lng = lng,
            schematicX = rawX,
            schematicY = rawY,
        )
    }

    fun describeIncidentLocation(
        point: GeoCoordinate,
        intersections: List<RoadIntersection>,
    ): String {
        if (intersections.isEmpty()) {
            return String.format(Locale.US, "%.4f, %.4f", point.lat, point.lng)
        }
        val nearest = intersections.minByOrNull { node ->
            hypot(
                (node.coordinate.schematicX - point.schematicX).toDouble(),
                (node.coordinate.schematicY - point.schematicY).toDouble(),
            )
        } ?: return String.format(Locale.US, "%.4f, %.4f", point.lat, point.lng)

        val distMeters = (
            hypot(
                (nearest.coordinate.lat - point.lat) * 111_000.0,
                (nearest.coordinate.lng - point.lng) * 107_000.0,
            )
            ).roundToInt()

        return if (distMeters < 80) {
            "At ${nearest.name}"
        } else {
            "Near ${nearest.name} (~${SafeRouter.formatDistance(distMeters)})"
        }
    }

    fun generateReportCode(
        existingCodes: Set<String> = emptySet(),
        random: Random = Random.Default,
    ): String {
        repeat(25) {
            val number = random.nextInt(1000, 10000)
            val candidate = "RESQ-RPT-$number"
            if (candidate !in existingCodes) return candidate
        }
        return "RESQ-RPT-${(System.currentTimeMillis() % 9000L + 1000L)}"
    }

    fun formatDateLabel(epochMs: Long): String =
        SimpleDateFormat("MMM d, yyyy", Locale.US).format(Date(epochMs))

    fun formatTimeLabel(epochMs: Long): String =
        SimpleDateFormat("h:mm a", Locale.US).format(Date(epochMs))

    fun validateDraft(draft: HazardReportDraft): HazardReportValidationErrors {
        val categoryError = if (draft.category == null) {
            "Choose what kind of hazard you are reporting."
        } else {
            null
        }
        val locationError = if (draft.incidentLocation == null) {
            "Place a pin on the map to mark where the incident is located."
        } else {
            null
        }
        val descriptionError = if (draft.description.trim().length > MAX_DESCRIPTION_LENGTH) {
            "Keep the description short ($MAX_DESCRIPTION_LENGTH characters or less)."
        } else {
            null
        }
        return HazardReportValidationErrors(
            categoryError = categoryError,
            locationError = locationError,
            descriptionError = descriptionError,
        )
    }

    fun buildDraftReport(
        draft: HazardReportDraft,
        existingReports: List<ResidentHazardReport>,
        nowEpochMs: Long = System.currentTimeMillis(),
        random: Random = Random.Default,
    ): ResidentHazardReport {
        val existing = draft.editingReportId?.let { id -> existingReports.firstOrNull { it.id == id } }
        val code = existing?.reportCode ?: generateReportCode(existingReports.map { it.reportCode }.toSet(), random)
        val locationLabel = draft.incidentLocationLabel.ifBlank {
            draft.incidentLocation?.let {
                String.format(Locale.US, "%.4f, %.4f", it.lat, it.lng)
            } ?: "Incident location not pinned yet"
        }
        return ResidentHazardReport(
            id = existing?.id ?: "resident-report-$nowEpochMs-${code.takeLast(4)}",
            reportCode = code,
            category = draft.category ?: HazardReportCategory.OTHER,
            incidentLocation = draft.incidentLocation,
            incidentLocationLabel = locationLabel,
            startedFromGps = draft.startedFromGps,
            description = draft.description.trim(),
            privatePhoto = draft.privatePhoto?.copy(isPrivateToReport = true),
            privateVideoClip = draft.privateVideoClip?.copy(isPrivateToReport = true),
            status = HazardReportStatus.DRAFT,
            deliveryState = ReportDeliveryState.SAVED_ON_DEVICE_ONLY,
            serverReceiptId = null,
            serverReceivedAtEpochMs = null,
            isDemoLocalOnly = true,
            sentToAuthorities = false,
            createdAtEpochMs = existing?.createdAtEpochMs ?: nowEpochMs,
            createdDateLabel = existing?.createdDateLabel ?: formatDateLabel(nowEpochMs),
            createdAtLabel = existing?.createdAtLabel ?: formatTimeLabel(nowEpochMs),
            updatedAtEpochMs = nowEpochMs,
        )
    }

    fun buildSavedReport(
        draft: HazardReportDraft,
        existingReports: List<ResidentHazardReport>,
        nowEpochMs: Long = System.currentTimeMillis(),
        random: Random = Random.Default,
        isOffline: Boolean = false,
    ): ResidentHazardReport {
        val category = requireNotNull(draft.category) { "Category is required" }
        val location = requireNotNull(draft.incidentLocation) { "Incident location is required" }
        val existing = draft.editingReportId?.let { id -> existingReports.firstOrNull { it.id == id } }
        val code = existing?.reportCode ?: generateReportCode(existingReports.map { it.reportCode }.toSet(), random)
        val locationLabel = draft.incidentLocationLabel.ifBlank {
            String.format(Locale.US, "%.4f, %.4f", location.lat, location.lng)
        }
        return ResidentHazardReport(
            id = existing?.id ?: "resident-report-$nowEpochMs-${code.takeLast(4)}",
            reportCode = code,
            category = category,
            incidentLocation = location,
            incidentLocationLabel = locationLabel,
            startedFromGps = draft.startedFromGps,
            description = draft.description.trim(),
            privatePhoto = draft.privatePhoto?.copy(isPrivateToReport = true),
            privateVideoClip = draft.privateVideoClip?.copy(isPrivateToReport = true),
            status = if (isOffline) HazardReportStatus.WAITING_TO_SEND else HazardReportStatus.PENDING_REVIEW,
            deliveryState = ReportDeliveryState.SAVED_ON_DEVICE_ONLY,
            serverReceiptId = null,
            serverReceivedAtEpochMs = null,
            isDemoLocalOnly = true,
            sentToAuthorities = false,
            createdAtEpochMs = existing?.createdAtEpochMs ?: nowEpochMs,
            createdDateLabel = existing?.createdDateLabel ?: formatDateLabel(nowEpochMs),
            createdAtLabel = existing?.createdAtLabel ?: formatTimeLabel(nowEpochMs),
            updatedAtEpochMs = nowEpochMs,
        )
    }

    fun buildSampleIncomingReports(
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<ResidentHazardReport> {
        val t1 = nowEpochMs - 12L * 60_000L
        val t2 = nowEpochMs - 28L * 60_000L
        return listOf(
            ResidentHazardReport(
                id = "sample-incoming-report-1042",
                reportCode = "RESQ-RPT-1042",
                category = HazardReportCategory.FLOODING_RISING_WATER,
                incidentLocation = GeoCoordinate(15.3638, 75.1342, 0.712f, 0.637f),
                incidentLocationLabel = "Near Canal Bridge Rd (~120 m east)",
                startedFromGps = false,
                description = "Sample incoming report: Knee-deep runoff pooling across the low approach road east of Canal Bridge after heavy rain.",
                status = HazardReportStatus.PENDING_REVIEW,
                sourceKind = ReportSourceKind.SAMPLE_INCOMING_DEMO,
                createdAtEpochMs = t1,
                createdDateLabel = formatDateLabel(t1),
                createdAtLabel = formatTimeLabel(t1),
                updatedAtEpochMs = t1,
            ),
            ResidentHazardReport(
                id = "sample-incoming-report-1087",
                reportCode = "RESQ-RPT-1087",
                category = HazardReportCategory.LANDSLIDE_DEBRIS,
                incidentLocation = GeoCoordinate(15.3746, 75.1205, 0.309f, 0.237f),
                incidentLocationLabel = "Near North Main Rd & Relief Cross (~210 m west)",
                startedFromGps = false,
                description = "Sample incoming report: Mud and loose branches slipped onto the outer shoulder near the hill culvert; one lane still open.",
                status = HazardReportStatus.PENDING_REVIEW,
                sourceKind = ReportSourceKind.SAMPLE_INCOMING_DEMO,
                createdAtEpochMs = t2,
                createdDateLabel = formatDateLabel(t2),
                createdAtLabel = formatTimeLabel(t2),
                updatedAtEpochMs = t2,
            ),
        )
    }

    fun ensureSampleIncomingReports(
        existingReports: List<ResidentHazardReport>,
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<ResidentHazardReport> {
        val existingIds = existingReports.map { it.id }.toSet()
        val missing = buildSampleIncomingReports(nowEpochMs).filter { it.id !in existingIds }
        if (missing.isEmpty()) return existingReports
        return (existingReports + missing).sortedByDescending { it.updatedAtEpochMs }
    }

    fun getResidentOwnReports(reports: List<ResidentHazardReport>): List<ResidentHazardReport> =
        reports
            .filter { it.sourceKind != ReportSourceKind.SAMPLE_INCOMING_DEMO }
            .sortedByDescending { it.updatedAtEpochMs }

    fun getCoordinatorIncomingReports(reports: List<ResidentHazardReport>): List<ResidentHazardReport> =
        reports
            .filter { it.status != HazardReportStatus.DRAFT && it.incidentLocation != null }
            .sortedByDescending { it.updatedAtEpochMs }

    fun validateReviewInput(reviewerName: String, reason: String): String? {
        if (reviewerName.trim().length < 2) {
            return "Enter the reviewer name so this status change can be traced."
        }
        if (reason.trim().length > MAX_REVIEW_REASON_LENGTH) {
            return "Keep the optional review reason under $MAX_REVIEW_REASON_LENGTH characters."
        }
        return null
    }

    /**
     * Applies a traceable coordinator review decision locally without sending public alerts,
     * SMS, cell broadcasts, or emergency-service requests, and never claiming server receipt.
     */
    fun applyCoordinatorReviewDecision(
        reports: List<ResidentHazardReport>,
        reportId: String,
        decision: CoordinatorReviewDecision,
        reviewerName: String,
        reviewerRole: String = DEFAULT_PROTOTYPE_REVIEWER_ROLE,
        reason: String = "",
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<ResidentHazardReport> {
        val cleanName = reviewerName.trim()
        require(cleanName.length >= 2) { "Reviewer name is required to trace status changes." }
        val cleanRole = reviewerRole.trim().ifBlank { DEFAULT_PROTOTYPE_REVIEWER_ROLE }
        val cleanReason = reason.trim().take(MAX_REVIEW_REASON_LENGTH)

        return reports.map { report ->
            if (report.id != reportId) {
                report
            } else {
                val entry = ReportReviewAuditEntry(
                    id = "review-$nowEpochMs-${report.reviewHistory.size + 1}",
                    previousStatus = report.status,
                    newStatus = decision.status,
                    reviewerName = cleanName,
                    reviewerRole = cleanRole,
                    reason = cleanReason,
                    reviewedAtEpochMs = nowEpochMs,
                    reviewedDateLabel = formatDateLabel(nowEpochMs),
                    reviewedAtLabel = formatTimeLabel(nowEpochMs),
                    isPrototypeLocalOnly = true,
                )
                report.copy(
                    status = decision.status,
                    latestReview = entry,
                    reviewHistory = listOf(entry) + report.reviewHistory,
                    deliveryState = ReportDeliveryState.SAVED_ON_DEVICE_ONLY,
                    serverReceiptId = null,
                    serverReceivedAtEpochMs = null,
                    isDemoLocalOnly = true,
                    sentToAuthorities = false,
                    updatedAtEpochMs = nowEpochMs,
                )
            }
        }
    }

    fun updateDemoReportStatus(
        reports: List<ResidentHazardReport>,
        reportId: String,
        nextStatus: HazardReportStatus,
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<ResidentHazardReport> = reports.map { report ->
        if (report.id != reportId) {
            report
        } else {
            report.copy(
                status = nextStatus,
                deliveryState = ReportDeliveryState.SAVED_ON_DEVICE_ONLY,
                serverReceiptId = null,
                serverReceivedAtEpochMs = null,
                isDemoLocalOnly = true,
                sentToAuthorities = false,
                updatedAtEpochMs = nowEpochMs,
            )
        }
    }

    fun filterReportsByStatus(
        reports: List<ResidentHazardReport>,
        statusFilter: HazardReportStatus?,
    ): List<ResidentHazardReport> {
        val sorted = reports.sortedByDescending { it.updatedAtEpochMs }
        return if (statusFilter == null) sorted else sorted.filter { it.status == statusFilter }
    }

    /**
     * Converts a saved non-draft report into a privacy-safe public map pin.
     * Excludes Drafts, Not confirmed, Duplicate, and reports without a location.
     * Distinguishes Verified vs Unverified reports and strictly omits private photo/video URIs.
     */
    fun toPublicPendingPin(report: ResidentHazardReport): PublicPendingReportPin? {
        val loc = report.incidentLocation ?: return null
        if (
            report.status == HazardReportStatus.DRAFT ||
            report.status == HazardReportStatus.NOT_CONFIRMED ||
            report.status == HazardReportStatus.DUPLICATE
        ) {
            return null
        }
        val review = report.latestReview
        return PublicPendingReportPin(
            id = report.id,
            reportCode = report.reportCode,
            category = report.category,
            incidentLocation = loc,
            incidentLocationLabel = report.incidentLocationLabel,
            description = report.description,
            status = report.status,
            isVerified = report.status == HazardReportStatus.VERIFIED,
            statusLabelEn = report.status.labelEn,
            statusLabelKn = report.status.labelKn,
            createdAtLabel = report.createdAtLabel,
            reviewedByLabel = review?.let { "${it.reviewerName} (${it.reviewerRole})" },
            reviewedAtLabel = review?.let { "${it.reviewedDateLabel} · ${it.reviewedAtLabel}" },
            reviewReason = review?.reason?.ifBlank { null },
            hasPrivatePhoto = report.privatePhoto != null,
            hasPrivateVideoClip = report.privateVideoClip != null,
            isDemoLocalOnly = true,
            sentToAuthorities = false,
        )
    }
}

/**
 * Local-only SharedPreferences persistence for Resident Demo Hazard Reports.
 * Keeps all saved reports available without internet.
 * Reports are NEVER sent to any server, Panchayat, or emergency service in this demo stage.
 */
class LocalHazardReportStore(context: Context) {
    private val prefs =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveReports(reports: List<ResidentHazardReport>) {
        val arr = JSONArray()
        reports.forEach { r ->
            val obj = JSONObject().apply {
                put("id", r.id)
                put("reportCode", r.reportCode)
                put("category", r.category.name)
                put("hasLocation", r.incidentLocation != null)
                r.incidentLocation?.let { loc ->
                    put("lat", loc.lat)
                    put("lng", loc.lng)
                    put("schematicX", loc.schematicX.toDouble())
                    put("schematicY", loc.schematicY.toDouble())
                }
                put("incidentLocationLabel", r.incidentLocationLabel)
                put("startedFromGps", r.startedFromGps)
                put("description", r.description)
                put("status", r.status.name)
                put("sourceKind", r.sourceKind.name)
                put("deliveryState", r.deliveryState.name)
                r.serverReceiptId?.let { put("serverReceiptId", it) }
                r.serverReceivedAtEpochMs?.let { put("serverReceivedAtEpochMs", it) }
                put("createdAtEpochMs", r.createdAtEpochMs)
                put("createdDateLabel", r.createdDateLabel)
                put("createdAtLabel", r.createdAtLabel)
                put("updatedAtEpochMs", r.updatedAtEpochMs)
                if (r.reviewHistory.isNotEmpty()) {
                    val histArr = JSONArray()
                    r.reviewHistory.forEach { entry ->
                        histArr.put(
                            JSONObject().apply {
                                put("id", entry.id)
                                put("previousStatus", entry.previousStatus.name)
                                put("newStatus", entry.newStatus.name)
                                put("reviewerName", entry.reviewerName)
                                put("reviewerRole", entry.reviewerRole)
                                put("reason", entry.reason)
                                put("reviewedAtEpochMs", entry.reviewedAtEpochMs)
                                put("reviewedDateLabel", entry.reviewedDateLabel)
                                put("reviewedAtLabel", entry.reviewedAtLabel)
                            }
                        )
                    }
                    put("reviewHistory", histArr)
                }
                r.privatePhoto?.let { photo ->
                    put(
                        "privatePhoto",
                        JSONObject().apply {
                            put("displayName", photo.displayName)
                            put("localUriString", photo.localUriString)
                        }
                    )
                }
                r.privateVideoClip?.let { video ->
                    put(
                        "privateVideoClip",
                        JSONObject().apply {
                            put("displayName", video.displayName)
                            put("localUriString", video.localUriString)
                            put("durationLimitNote", video.durationLimitNote ?: "")
                        }
                    )
                }
            }
            arr.put(obj)
        }
        prefs.edit().putString(KEY_REPORTS_JSON, arr.toString()).apply()
    }

    fun loadReports(): List<ResidentHazardReport> {
        val raw = prefs.getString(KEY_REPORTS_JSON, null) ?: return emptyList()
        return try {
            val arr = JSONArray(raw)
            buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val category = runCatching {
                        HazardReportCategory.valueOf(obj.optString("category", "OTHER"))
                    }.getOrDefault(HazardReportCategory.OTHER)

                    val status = runCatching {
                        HazardReportStatus.valueOf(obj.optString("status", "PENDING_REVIEW"))
                    }.getOrDefault(HazardReportStatus.PENDING_REVIEW)

                    val serverReceiptId = obj.optString("serverReceiptId").ifBlank { null }
                    val rawDelivery = runCatching {
                        ReportDeliveryState.valueOf(obj.optString("deliveryState", "SAVED_ON_DEVICE_ONLY"))
                    }.getOrDefault(ReportDeliveryState.SAVED_ON_DEVICE_ONLY)
                    val deliveryState = if (rawDelivery == ReportDeliveryState.RECEIVED_BY_SERVER && serverReceiptId != null) {
                        ReportDeliveryState.RECEIVED_BY_SERVER
                    } else {
                        ReportDeliveryState.SAVED_ON_DEVICE_ONLY
                    }

                    val hasLocation = if (obj.has("hasLocation")) {
                        obj.optBoolean("hasLocation", true)
                    } else {
                        obj.has("lat") && obj.has("lng")
                    }
                    val location = if (hasLocation) {
                        GeoCoordinate(
                            lat = obj.optDouble("lat", 15.3675),
                            lng = obj.optDouble("lng", 75.1305),
                            schematicX = obj.optDouble("schematicX", 0.5).toFloat(),
                            schematicY = obj.optDouble("schematicY", 0.5).toFloat(),
                        )
                    } else {
                        null
                    }

                    val createdAtEpochMs = obj.optLong("createdAtEpochMs", System.currentTimeMillis())
                    val createdDateLabel = obj.optString("createdDateLabel")
                        .ifBlank { HazardReportLogic.formatDateLabel(createdAtEpochMs) }
                    val createdAtLabel = obj.optString("createdAtLabel")
                        .ifBlank { HazardReportLogic.formatTimeLabel(createdAtEpochMs) }

                    val photoObj = obj.optJSONObject("privatePhoto")
                    val photo = photoObj?.let {
                        PrivateReportMedia(
                            isVideoClip = false,
                            displayName = it.optString("displayName", "Photo"),
                            localUriString = it.optString("localUriString", ""),
                            isPrivateToReport = true,
                        )
                    }

                    val videoObj = obj.optJSONObject("privateVideoClip")
                    val video = videoObj?.let {
                        PrivateReportMedia(
                            isVideoClip = true,
                            displayName = it.optString("displayName", "Short video clip"),
                            localUriString = it.optString("localUriString", ""),
                            durationLimitNote = it.optString("durationLimitNote").ifBlank { null },
                            isPrivateToReport = true,
                        )
                    }

                    val sourceKind = runCatching {
                        ReportSourceKind.valueOf(obj.optString("sourceKind", "RESIDENT_DEVICE"))
                    }.getOrDefault(ReportSourceKind.RESIDENT_DEVICE)

                    val histArr = obj.optJSONArray("reviewHistory")
                    val reviewHistory = buildList {
                        if (histArr != null) {
                            for (j in 0 until histArr.length()) {
                                val h = histArr.optJSONObject(j) ?: continue
                                val revName = h.optString("reviewerName").trim()
                                if (revName.isEmpty()) continue
                                val prevStatus = runCatching {
                                    HazardReportStatus.valueOf(h.optString("previousStatus", "PENDING_REVIEW"))
                                }.getOrDefault(HazardReportStatus.PENDING_REVIEW)
                                val newStatus = runCatching {
                                    HazardReportStatus.valueOf(h.optString("newStatus", "VERIFIED"))
                                }.getOrDefault(HazardReportStatus.VERIFIED)
                                val revEpoch = h.optLong("reviewedAtEpochMs", createdAtEpochMs)
                                add(
                                    ReportReviewAuditEntry(
                                        id = h.optString("id", "review-$revEpoch-$j"),
                                        previousStatus = prevStatus,
                                        newStatus = newStatus,
                                        reviewerName = revName,
                                        reviewerRole = h.optString("reviewerRole")
                                            .ifBlank { HazardReportLogic.DEFAULT_PROTOTYPE_REVIEWER_ROLE },
                                        reason = h.optString("reason", ""),
                                        reviewedAtEpochMs = revEpoch,
                                        reviewedDateLabel = h.optString("reviewedDateLabel")
                                            .ifBlank { HazardReportLogic.formatDateLabel(revEpoch) },
                                        reviewedAtLabel = h.optString("reviewedAtLabel")
                                            .ifBlank { HazardReportLogic.formatTimeLabel(revEpoch) },
                                        isPrototypeLocalOnly = true,
                                    )
                                )
                            }
                        }
                    }

                    add(
                        ResidentHazardReport(
                            id = obj.optString("id"),
                            reportCode = obj.optString("reportCode"),
                            category = category,
                            incidentLocation = location,
                            incidentLocationLabel = obj.optString("incidentLocationLabel", "Pinned location"),
                            startedFromGps = obj.optBoolean("startedFromGps", false),
                            description = obj.optString("description", ""),
                            privatePhoto = photo,
                            privateVideoClip = video,
                            status = status,
                            sourceKind = sourceKind,
                            latestReview = reviewHistory.firstOrNull(),
                            reviewHistory = reviewHistory,
                            deliveryState = deliveryState,
                            serverReceiptId = serverReceiptId,
                            serverReceivedAtEpochMs = if (deliveryState == ReportDeliveryState.RECEIVED_BY_SERVER) {
                                obj.optLong("serverReceivedAtEpochMs", 0L).takeIf { it > 0L }
                            } else {
                                null
                            },
                            isDemoLocalOnly = deliveryState != ReportDeliveryState.RECEIVED_BY_SERVER,
                            sentToAuthorities = deliveryState == ReportDeliveryState.RECEIVED_BY_SERVER,
                            createdAtEpochMs = createdAtEpochMs,
                            createdDateLabel = createdDateLabel,
                            createdAtLabel = createdAtLabel,
                            updatedAtEpochMs = obj.optLong("updatedAtEpochMs", createdAtEpochMs),
                        )
                    )
                }
            }
        } catch (_: Exception) {
            emptyList()
        }
    }

    companion object {
        private const val PREFS_NAME = "resq_resident_hazard_reports_demo_v1"
        private const val KEY_REPORTS_JSON = "saved_reports_json"
    }
}
