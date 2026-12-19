package com.resq.emergencymap.data

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.random.Random

enum class SosHelpType(
    val labelEn: String,
    val labelKn: String,
    val helperEn: String,
) {
    MEDICAL("Medical help", "ವೈದ್ಯಕೀಯ ಸಹಾಯ", "Injury, illness, or urgent medicine"),
    TRAPPED("Trapped", "ಸಿಲುಕಿಕೊಂಡಿದ್ದೇನೆ", "Stuck by floodwater, debris, or blocked exit"),
    EVACUATION("Evacuation", "ಸ್ಥಳಾಂತರ ಸಹಾಯ", "Need help reaching a safe shelter"),
    OTHER("Other", "ಇತರೆ", "Any other urgent emergency help"),
}

enum class SosLifecycleStatus {
    ACTIVE,
    ACKNOWLEDGED,
    HELP_ON_THE_WAY,
    RESOLVED,
    CANCELLED,
}

enum class SosDeliveryStatus {
    SAVED,
    SENDING,
    SENT,
    RECEIVED,
    UNABLE_TO_SEND,
    NOT_SELECTED,
}

enum class SosLocationSource {
    GPS,
    MANUAL_PIN,
}

enum class SosRequestSource {
    RESIDENT_DEVICE,
    SAMPLE_INCOMING_DEMO,
}

enum class SosResponderRole {
    AUTHORIZED_RESPONDER,
    VERIFIED_VOLUNTEER,
}

enum class SosSubTab {
    STATUS,
    CONTACTS,
    RESPONDER,
}

data class SosLocationCapture(
    val coordinate: GeoCoordinate,
    val accuracyMeters: Int?,
    val capturedAtEpochMs: Long,
    val capturedAtLabel: String,
    val source: SosLocationSource,
    val areaLabel: String,
)

data class ResidentSosProfile(
    val fullName: String = "",
    val callbackNumber: String = "",
    val medicalOrAccessibilityNote: String = "",
    val shareNameInSos: Boolean = true,
    val shareCallbackNumberInSos: Boolean = true,
    val shareMedicalNoteInSos: Boolean = false,
)

data class SharedSosProfileSnapshot(
    val name: String? = null,
    val callbackNumber: String? = null,
    val medicalOrAccessibilityNote: String? = null,
)

data class SosContactDeliveryRecord(
    val contactId: String,
    val contactLabel: String,
    val relationship: String,
    val phoneNumber: String,
    val isPlaceholderPhone: Boolean,
    val receivesExactLocation: Boolean,
    val deliveryStatus: SosDeliveryStatus,
    val statusDetail: String,
)

data class SosResponderEvent(
    val id: String,
    val action: String,
    val responderName: String,
    val responderRoleLabel: String,
    val responderKind: SosResponderRole,
    val timestampEpochMs: Long,
    val timestampLabel: String,
    val note: String,
)

data class SosRequest(
    val id: String,
    val sosCode: String,
    val source: SosRequestSource,
    val message: String,
    val helpType: SosHelpType?,
    val note: String,
    val status: SosLifecycleStatus,
    val createdAtEpochMs: Long,
    val createdAtLabel: String,
    val createdDateLabel: String,
    val updatedAtEpochMs: Long,
    val isSharingLocation: Boolean,
    val exactLocation: SosLocationCapture?,
    val approximateAreaLabel: String,
    val approximateDistanceLabel: String,
    val sharedProfile: SharedSosProfileSnapshot,
    val contactDeliveries: List<SosContactDeliveryRecord>,
    val helpIsOnTheWay: Boolean,
    val assignedResponderName: String?,
    val assignedResponderRole: String?,
    val acceptedByVolunteerId: String?,
    val responderEvents: List<SosResponderEvent>,
    val isDemoLocalOnly: Boolean = true,
    val backendConfigured: Boolean = false,
    val governmentConnectionConfigured: Boolean = false,
)

data class ResponderViewableSosItem(
    val request: SosRequest,
    val canViewExactLocation: Boolean,
    val canViewPersonalDetails: Boolean,
    val requiresVolunteerAcceptanceFirst: Boolean,
)

data class PersistedSosState(
    val profile: ResidentSosProfile = ResidentSosProfile(),
    val requests: List<SosRequest> = emptyList(),
    val isVolunteerOptedIn: Boolean = false,
)

/**
 * Helper for safe 112 calling:
 * - On real physical Android phones, opens the phone dialer with 112 via ACTION_DIAL (NEVER auto-calls).
 * - On emulators or demo mode, reports demo/emulator so the UI displays a simulated 112 call screen instead.
 */
object SosDialerHelper {
    const val EMERGENCY_NUMBER_URI = "tel:112"
    const val DIAL_ACTION = Intent.ACTION_DIAL

    fun isDemoOrEmulatorDevice(): Boolean {
        val fingerprint = Build.FINGERPRINT ?: ""
        val model = Build.MODEL ?: ""
        val manufacturer = Build.MANUFACTURER ?: ""
        val brand = Build.BRAND ?: ""
        val device = Build.DEVICE ?: ""
        val product = Build.PRODUCT ?: ""
        val hardware = Build.HARDWARE ?: ""

        return fingerprint.startsWith("generic") ||
            fingerprint.startsWith("unknown") ||
            model.contains("google_sdk", ignoreCase = true) ||
            model.contains("Emulator", ignoreCase = true) ||
            model.contains("Android SDK built for x86", ignoreCase = true) ||
            manufacturer.contains("Genymotion", ignoreCase = true) ||
            (brand.startsWith("generic") && device.startsWith("generic")) ||
            product.contains("sdk", ignoreCase = true) ||
            product.contains("emulator", ignoreCase = true) ||
            hardware.contains("goldfish", ignoreCase = true) ||
            hardware.contains("ranchu", ignoreCase = true)
    }

    /**
     * Strictly uses Intent.ACTION_DIAL so the user always sees the dialer and presses Call themselves.
     * Never uses ACTION_CALL or auto-places calls.
     */
    fun createActionDial112Intent(): Intent {
        return Intent(Intent.ACTION_DIAL, Uri.parse(EMERGENCY_NUMBER_URI))
    }
}

/**
 * Pure JVM-testable business logic for Resident SOS, Trusted Contacts delivery honesty,
 * active-only exact location privacy, and Authorized Responder / Opt-in Volunteer gating.
 */
object SosLogic {
    const val DEFAULT_SOS_MESSAGE_EN = "I need emergency help."
    const val DEFAULT_SOS_MESSAGE_KN = "ನನಗೆ ತುರ್ತು ಸಹಾಯ ಬೇಕು."
    const val DEMO_NO_BACKEND_BANNER_EN = "Demo — no real contacts or authorities were notified."
    const val DEMO_NO_BACKEND_BANNER_KN = "ಪ್ರದರ್ಶನ — ಯಾವುದೇ ನಿಜವಾದ ಸಂಪರ್ಕಗಳು ಅಥವಾ ಅಧಿಕಾರಿಗಳಿಗೆ ತಿಳಿಸಲಾಗಿಲ್ಲ."
    const val GOVERNMENT_NOT_CONFIGURED_EN = "Government connection not configured"
    const val GOVERNMENT_NOT_CONFIGURED_KN = "ಸರ್ಕಾರಿ ಸಂಪರ್ಕವನ್ನು ಕಾನ್ಫಿಗರ್ ಮಾಡಲಾಗಿಲ್ಲ"
    const val MAX_SOS_NOTE_LENGTH = 240

    const val DEFAULT_VOLUNTEER_ID = "volunteer-demo-ward4"
    const val DEFAULT_RESPONDER_NAME = "Meera Rao"
    const val DEFAULT_RESPONDER_ROLE = "Gram Panchayat ResQ Responder"
    const val DEFAULT_VOLUNTEER_NAME = "Suresh Naik"
    const val DEFAULT_VOLUNTEER_ROLE = "Verified Nearby Volunteer (Ward 4)"

    fun isSosActiveStatus(status: SosLifecycleStatus): Boolean {
        return status == SosLifecycleStatus.ACTIVE ||
            status == SosLifecycleStatus.ACKNOWLEDGED ||
            status == SosLifecycleStatus.HELP_ON_THE_WAY
    }

    fun formatTimeLabel(epochMs: Long): String {
        val formatter = SimpleDateFormat("h:mm a", Locale.US)
        return formatter.format(Date(epochMs))
    }

    fun formatDateLabel(epochMs: Long): String {
        val formatter = SimpleDateFormat("MMM d, yyyy", Locale.US)
        return formatter.format(Date(epochMs))
    }

    fun getDeliveryStatusLabel(
        status: SosDeliveryStatus,
        backendConfigured: Boolean,
        language: AppLanguage = AppLanguage.EN,
    ): String {
        if (!backendConfigured && (status == SosDeliveryStatus.SENT || status == SosDeliveryStatus.RECEIVED)) {
            return if (language == AppLanguage.KN) {
                "ಉಳಿಸಲಾಗಿದೆ (ಪ್ರದರ್ಶನ — ಕಳುಹಿಸಿಲ್ಲ)"
            } else {
                "Saved (Demo — not sent)"
            }
        }
        return when (status) {
            SosDeliveryStatus.SAVED -> if (language == AppLanguage.KN) {
                "ಉಳಿಸಲಾಗಿದೆ (ಪ್ರದರ್ಶನ)"
            } else if (backendConfigured) {
                "Saved"
            } else {
                "Saved (Demo — not sent)"
            }
            SosDeliveryStatus.SENDING -> if (language == AppLanguage.KN) "ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ" else "Sending"
            SosDeliveryStatus.SENT -> if (language == AppLanguage.KN) "ಕಳುಹಿಸಲಾಗಿದೆ" else "Sent"
            SosDeliveryStatus.RECEIVED -> if (language == AppLanguage.KN) "ತಲುಪಿದೆ" else "Received"
            SosDeliveryStatus.UNABLE_TO_SEND -> if (language == AppLanguage.KN) "ಕಳುಹಿಸಲು ಸಾಧ್ಯವಾಗಿಲ್ಲ" else "Unable to send"
            SosDeliveryStatus.NOT_SELECTED -> if (language == AppLanguage.KN) "ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ" else "Not selected"
        }
    }

    fun getLifecycleLabel(
        status: SosLifecycleStatus,
        language: AppLanguage = AppLanguage.EN,
    ): String {
        return when (status) {
            SosLifecycleStatus.ACTIVE -> if (language == AppLanguage.KN) "ಸಕ್ರಿಯ SOS · ಕಾಯಲಾಗುತ್ತಿದೆ" else "Active SOS · Waiting for responder"
            SosLifecycleStatus.ACKNOWLEDGED -> if (language == AppLanguage.KN) "ಪ್ರತಿಕ್ರಿಯೆದಾರರು ನೋಡಿದ್ದಾರೆ" else "Acknowledged by responder"
            SosLifecycleStatus.HELP_ON_THE_WAY -> if (language == AppLanguage.KN) "ಸಹಾಯ ಬರುತ್ತಿದೆ" else "Help is on the way"
            SosLifecycleStatus.RESOLVED -> if (language == AppLanguage.KN) "ಪರಿಹರಿಸಲಾಗಿದೆ" else "Resolved"
            SosLifecycleStatus.CANCELLED -> if (language == AppLanguage.KN) "ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ" else "Cancelled"
        }
    }

    fun generateSosCode(
        existingCodes: Set<String>,
        random: Random = Random.Default,
    ): String {
        repeat(40) {
            val code = "RESQ-SOS-${random.nextInt(1000, 10000)}"
            if (code !in existingCodes) return code
        }
        return "RESQ-SOS-${System.currentTimeMillis() % 10000}"
    }

    fun extractSharedProfile(profile: ResidentSosProfile): SharedSosProfileSnapshot {
        val name = profile.fullName.trim()
        val phone = profile.callbackNumber.trim()
        val medical = profile.medicalOrAccessibilityNote.trim()
        return SharedSosProfileSnapshot(
            name = if (profile.shareNameInSos && name.isNotEmpty()) name else null,
            callbackNumber = if (profile.shareCallbackNumberInSos && phone.isNotEmpty()) phone else null,
            medicalOrAccessibilityNote = if (profile.shareMedicalNoteInSos && medical.isNotEmpty()) medical else null,
        )
    }

    fun buildTrustedContactDeliveries(
        contacts: List<EmergencyContact>,
        isOffline: Boolean,
        backendConfigured: Boolean = false,
    ): List<SosContactDeliveryRecord> {
        return contacts
            .filter { it.isTrustedSosContact }
            .map { contact ->
                val isPlaceholder = contact.isPlaceholder ||
                    OfflineCacheLogic.isPlaceholderPhoneNumber(contact.phoneNumber)
                val (status, detail) = when {
                    isPlaceholder -> SosDeliveryStatus.UNABLE_TO_SEND to
                        "No valid phone number saved yet — edit this trusted contact to add a real number."
                    isOffline -> SosDeliveryStatus.UNABLE_TO_SEND to
                        "Offline right now. Saved on this device only (demo — no notification server connected)."
                    !backendConfigured -> SosDeliveryStatus.SAVED to
                        "Demo — saved locally only. No SMS or push notification backend is connected."
                    else -> SosDeliveryStatus.SENDING to
                        "Queued for configured SOS notification service."
                }
                SosContactDeliveryRecord(
                    contactId = contact.id,
                    contactLabel = contact.label,
                    relationship = contact.relationship.trim().ifEmpty { "Trusted contact" },
                    phoneNumber = contact.phoneNumber,
                    isPlaceholderPhone = isPlaceholder,
                    receivesExactLocation = contact.shareExactLocationOnSos,
                    deliveryStatus = status,
                    statusDetail = detail,
                )
            }
    }

    fun buildLocationCapture(
        coordinate: GeoCoordinate,
        accuracyMeters: Int?,
        source: SosLocationSource,
        intersections: List<RoadIntersection>,
        nowEpochMs: Long = System.currentTimeMillis(),
    ): SosLocationCapture {
        val areaLabel = HazardReportLogic.describeIncidentLocation(coordinate, intersections)
        return SosLocationCapture(
            coordinate = coordinate,
            accuracyMeters = if (source == SosLocationSource.GPS && accuracyMeters != null) {
                accuracyMeters.coerceAtLeast(1)
            } else {
                null
            },
            capturedAtEpochMs = nowEpochMs,
            capturedAtLabel = formatTimeLabel(nowEpochMs),
            source = source,
            areaLabel = areaLabel,
        )
    }

    fun createOneTapSosRequest(
        existingRequests: List<SosRequest>,
        profile: ResidentSosProfile,
        contacts: List<EmergencyContact>,
        locationCapture: SosLocationCapture?,
        helpType: SosHelpType? = null,
        note: String = "",
        isOffline: Boolean = false,
        nowEpochMs: Long = System.currentTimeMillis(),
        random: Random = Random.Default,
    ): SosRequest {
        val code = generateSosCode(existingRequests.map { it.sosCode }.toSet(), random)
        val cleanNote = note.trim().take(MAX_SOS_NOTE_LENGTH)
        val approxArea = locationCapture?.areaLabel
            ?: "Location not captured yet — tap to enable GPS or place a manual pin"
        return SosRequest(
            id = "sos-$nowEpochMs-${code.takeLast(4)}",
            sosCode = code,
            source = SosRequestSource.RESIDENT_DEVICE,
            message = DEFAULT_SOS_MESSAGE_EN,
            helpType = helpType,
            note = cleanNote,
            status = SosLifecycleStatus.ACTIVE,
            createdAtEpochMs = nowEpochMs,
            createdAtLabel = formatTimeLabel(nowEpochMs),
            createdDateLabel = formatDateLabel(nowEpochMs),
            updatedAtEpochMs = nowEpochMs,
            isSharingLocation = true,
            exactLocation = locationCapture,
            approximateAreaLabel = approxArea,
            approximateDistanceLabel = "Nearby ward area (~400 m)",
            sharedProfile = extractSharedProfile(profile),
            contactDeliveries = buildTrustedContactDeliveries(
                contacts = contacts,
                isOffline = isOffline,
                backendConfigured = false,
            ),
            helpIsOnTheWay = false,
            assignedResponderName = null,
            assignedResponderRole = null,
            acceptedByVolunteerId = null,
            responderEvents = emptyList(),
            isDemoLocalOnly = true,
            backendConfigured = false,
            governmentConnectionConfigured = false,
        )
    }

    fun updateSosOptionalDetails(
        requests: List<SosRequest>,
        sosId: String,
        helpType: SosHelpType? = null,
        updateHelpType: Boolean = false,
        note: String? = null,
        profile: ResidentSosProfile? = null,
        contacts: List<EmergencyContact>? = null,
        isOffline: Boolean = false,
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<SosRequest> {
        return requests.map { req ->
            if (req.id != sosId || !isSosActiveStatus(req.status)) {
                req
            } else {
                req.copy(
                    helpType = if (updateHelpType) helpType else req.helpType,
                    note = note?.take(MAX_SOS_NOTE_LENGTH) ?: req.note,
                    sharedProfile = profile?.let { extractSharedProfile(it) } ?: req.sharedProfile,
                    contactDeliveries = contacts?.let {
                        buildTrustedContactDeliveries(
                            contacts = it,
                            isOffline = isOffline,
                            backendConfigured = req.backendConfigured,
                        )
                    } ?: req.contactDeliveries,
                    updatedAtEpochMs = nowEpochMs,
                )
            }
        }
    }

    fun updateSosLocation(
        requests: List<SosRequest>,
        sosId: String,
        capture: SosLocationCapture,
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<SosRequest> {
        return requests.map { req ->
            if (req.id != sosId || !isSosActiveStatus(req.status)) {
                req
            } else {
                req.copy(
                    isSharingLocation = true,
                    exactLocation = capture,
                    approximateAreaLabel = capture.areaLabel,
                    updatedAtEpochMs = nowEpochMs,
                )
            }
        }
    }

    /**
     * Cancels or resolves an active SOS.
     * Immediately stops location sharing AND clears exactLocation so exact coordinates
     * are never stored or shared outside an active SOS flow.
     */
    fun finishSosRequest(
        requests: List<SosRequest>,
        sosId: String,
        nextStatus: SosLifecycleStatus,
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<SosRequest> {
        require(nextStatus == SosLifecycleStatus.CANCELLED || nextStatus == SosLifecycleStatus.RESOLVED)
        return requests.map { req ->
            if (req.id != sosId) {
                req
            } else {
                req.copy(
                    status = nextStatus,
                    isSharingLocation = false,
                    exactLocation = null,
                    helpIsOnTheWay = if (nextStatus == SosLifecycleStatus.RESOLVED) req.helpIsOnTheWay else false,
                    updatedAtEpochMs = nowEpochMs,
                )
            }
        }
    }

    fun acknowledgeSosRequest(
        requests: List<SosRequest>,
        sosId: String,
        responderName: String,
        responderRoleLabel: String,
        note: String = "",
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<SosRequest> {
        val cleanName = responderName.trim().ifEmpty { DEFAULT_RESPONDER_NAME }
        val cleanRole = responderRoleLabel.trim().ifEmpty { DEFAULT_RESPONDER_ROLE }
        return requests.map { req ->
            if (req.id != sosId || !isSosActiveStatus(req.status)) {
                req
            } else {
                val event = SosResponderEvent(
                    id = "sos-evt-$nowEpochMs",
                    action = "acknowledged",
                    responderName = cleanName,
                    responderRoleLabel = cleanRole,
                    responderKind = SosResponderRole.AUTHORIZED_RESPONDER,
                    timestampEpochMs = nowEpochMs,
                    timestampLabel = formatTimeLabel(nowEpochMs),
                    note = note.trim().ifEmpty { "Reviewed incoming SOS at responder desk (demo)." },
                )
                req.copy(
                    status = if (req.status == SosLifecycleStatus.HELP_ON_THE_WAY) {
                        SosLifecycleStatus.HELP_ON_THE_WAY
                    } else {
                        SosLifecycleStatus.ACKNOWLEDGED
                    },
                    assignedResponderName = req.assignedResponderName ?: cleanName,
                    assignedResponderRole = req.assignedResponderRole ?: cleanRole,
                    responderEvents = listOf(event) + req.responderEvents,
                    updatedAtEpochMs = nowEpochMs,
                )
            }
        }
    }

    fun acceptSosRequest(
        requests: List<SosRequest>,
        sosId: String,
        responderName: String,
        responderRoleLabel: String,
        responderKind: SosResponderRole,
        volunteerId: String = DEFAULT_VOLUNTEER_ID,
        note: String = "",
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<SosRequest> {
        val cleanName = responderName.trim().ifEmpty {
            if (responderKind == SosResponderRole.VERIFIED_VOLUNTEER) DEFAULT_VOLUNTEER_NAME else DEFAULT_RESPONDER_NAME
        }
        val cleanRole = responderRoleLabel.trim().ifEmpty {
            if (responderKind == SosResponderRole.VERIFIED_VOLUNTEER) DEFAULT_VOLUNTEER_ROLE else DEFAULT_RESPONDER_ROLE
        }
        return requests.map { req ->
            if (req.id != sosId || !isSosActiveStatus(req.status)) {
                req
            } else {
                val event = SosResponderEvent(
                    id = "sos-evt-$nowEpochMs",
                    action = "accepted_dispatch",
                    responderName = cleanName,
                    responderRoleLabel = cleanRole,
                    responderKind = responderKind,
                    timestampEpochMs = nowEpochMs,
                    timestampLabel = formatTimeLabel(nowEpochMs),
                    note = note.trim().ifEmpty { "Confirmed SOS acceptance — heading to assist (local demo)." },
                )
                req.copy(
                    status = SosLifecycleStatus.HELP_ON_THE_WAY,
                    helpIsOnTheWay = true,
                    assignedResponderName = cleanName,
                    assignedResponderRole = cleanRole,
                    acceptedByVolunteerId = if (responderKind == SosResponderRole.VERIFIED_VOLUNTEER) {
                        volunteerId
                    } else {
                        req.acceptedByVolunteerId
                    },
                    responderEvents = listOf(event) + req.responderEvents,
                    updatedAtEpochMs = nowEpochMs,
                )
            }
        }
    }

    fun getVisibleSosForViewer(
        requests: List<SosRequest>,
        viewerRole: SosResponderRole,
        isVolunteerOptedIn: Boolean,
        volunteerId: String = DEFAULT_VOLUNTEER_ID,
    ): List<ResponderViewableSosItem> {
        if (viewerRole == SosResponderRole.VERIFIED_VOLUNTEER && !isVolunteerOptedIn) {
            return emptyList()
        }
        return requests.map { req ->
            val isActive = isSosActiveStatus(req.status)
            if (viewerRole == SosResponderRole.AUTHORIZED_RESPONDER) {
                ResponderViewableSosItem(
                    request = req,
                    canViewExactLocation = isActive && req.exactLocation != null,
                    canViewPersonalDetails = true,
                    requiresVolunteerAcceptanceFirst = false,
                )
            } else {
                val acceptedByThisVolunteer = req.acceptedByVolunteerId == volunteerId && req.helpIsOnTheWay
                if (!acceptedByThisVolunteer) {
                    ResponderViewableSosItem(
                        request = req.copy(
                            exactLocation = null,
                            sharedProfile = SharedSosProfileSnapshot(),
                        ),
                        canViewExactLocation = false,
                        canViewPersonalDetails = false,
                        requiresVolunteerAcceptanceFirst = isActive,
                    )
                } else {
                    ResponderViewableSosItem(
                        request = req,
                        canViewExactLocation = isActive && req.exactLocation != null,
                        canViewPersonalDetails = true,
                        requiresVolunteerAcceptanceFirst = false,
                    )
                }
            }
        }
    }

    fun sanitizeRequestsForStorage(requests: List<SosRequest>): List<SosRequest> {
        return requests.map { req ->
            if (isSosActiveStatus(req.status)) {
                req
            } else {
                req.copy(
                    isSharingLocation = false,
                    exactLocation = null,
                )
            }
        }
    }

    fun getActiveResidentSos(requests: List<SosRequest>): SosRequest? {
        return requests.firstOrNull {
            it.source == SosRequestSource.RESIDENT_DEVICE && isSosActiveStatus(it.status)
        }
    }

    fun getResidentSosHistory(requests: List<SosRequest>): List<SosRequest> {
        return requests.filter { it.source == SosRequestSource.RESIDENT_DEVICE }
    }

    fun buildSampleIncomingSosRequests(nowEpochMs: Long = System.currentTimeMillis()): List<SosRequest> {
        val t1 = nowEpochMs - 9L * 60_000L
        val t2 = nowEpochMs - 22L * 60_000L
        return listOf(
            SosRequest(
                id = "sos-sample-2041",
                sosCode = "RESQ-SOS-2041",
                source = SosRequestSource.SAMPLE_INCOMING_DEMO,
                message = DEFAULT_SOS_MESSAGE_EN,
                helpType = SosHelpType.TRAPPED,
                note = "Sample demo SOS: Ground floor water rising near East Canal Bridge; two elders waiting on stairs.",
                status = SosLifecycleStatus.ACTIVE,
                createdAtEpochMs = t1,
                createdAtLabel = formatTimeLabel(t1),
                createdDateLabel = formatDateLabel(t1),
                updatedAtEpochMs = t1,
                isSharingLocation = true,
                exactLocation = SosLocationCapture(
                    coordinate = GeoCoordinate(15.3629, 75.1348, 0.76f, 0.69f),
                    accuracyMeters = 18,
                    capturedAtEpochMs = t1,
                    capturedAtLabel = formatTimeLabel(t1),
                    source = SosLocationSource.GPS,
                    areaLabel = "Near East Canal Bridge (Sample Demo)",
                ),
                approximateAreaLabel = "East Canal / Ward 4 area (Sample Demo)",
                approximateDistanceLabel = "~450 m away (demo)",
                sharedProfile = SharedSosProfileSnapshot(
                    name = "Asha Devi (Sample Demo)",
                    callbackNumber = "[Demo callback — not a live number]",
                    medicalOrAccessibilityNote = "Two elderly residents need assistance down wet stairs.",
                ),
                contactDeliveries = emptyList(),
                helpIsOnTheWay = false,
                assignedResponderName = null,
                assignedResponderRole = null,
                acceptedByVolunteerId = null,
                responderEvents = emptyList(),
            ),
            SosRequest(
                id = "sos-sample-2038",
                sosCode = "RESQ-SOS-2038",
                source = SosRequestSource.SAMPLE_INCOMING_DEMO,
                message = DEFAULT_SOS_MESSAGE_EN,
                helpType = SosHelpType.MEDICAL,
                note = "Sample demo SOS: Minor ankle injury near Market Road Cross; needs wheelchair transport to clinic.",
                status = SosLifecycleStatus.ACKNOWLEDGED,
                createdAtEpochMs = t2,
                createdAtLabel = formatTimeLabel(t2),
                createdDateLabel = formatDateLabel(t2),
                updatedAtEpochMs = t2 + 3L * 60_000L,
                isSharingLocation = true,
                exactLocation = SosLocationCapture(
                    coordinate = GeoCoordinate(15.3642, 75.1260, 0.34f, 0.48f),
                    accuracyMeters = null,
                    capturedAtEpochMs = t2,
                    capturedAtLabel = formatTimeLabel(t2),
                    source = SosLocationSource.MANUAL_PIN,
                    areaLabel = "Near Market Road Cross (Sample Demo)",
                ),
                approximateAreaLabel = "Market Road / Ward 2 area (Sample Demo)",
                approximateDistanceLabel = "~600 m away (demo)",
                sharedProfile = SharedSosProfileSnapshot(
                    name = "Basavaraj K. (Sample Demo)",
                    callbackNumber = null,
                    medicalOrAccessibilityNote = "Mobility assistance needed.",
                ),
                contactDeliveries = emptyList(),
                helpIsOnTheWay = false,
                assignedResponderName = DEFAULT_RESPONDER_NAME,
                assignedResponderRole = DEFAULT_RESPONDER_ROLE,
                acceptedByVolunteerId = null,
                responderEvents = listOf(
                    SosResponderEvent(
                        id = "sos-evt-sample-1",
                        action = "acknowledged",
                        responderName = DEFAULT_RESPONDER_NAME,
                        responderRoleLabel = DEFAULT_RESPONDER_ROLE,
                        responderKind = SosResponderRole.AUTHORIZED_RESPONDER,
                        timestampEpochMs = t2 + 3L * 60_000L,
                        timestampLabel = formatTimeLabel(t2 + 3L * 60_000L),
                        note = "Sample demo acknowledgement — checking nearest transport volunteer.",
                    )
                ),
            ),
        )
    }

    fun ensureSampleIncomingSosRequests(
        existing: List<SosRequest>,
        nowEpochMs: Long = System.currentTimeMillis(),
    ): List<SosRequest> {
        val ids = existing.map { it.id }.toSet()
        val missing = buildSampleIncomingSosRequests(nowEpochMs).filter { it.id !in ids }
        return if (missing.isEmpty()) existing else existing + missing
    }
}

/**
 * Device-local persistence for SOS state using SharedPreferences + JSON.
 * Always scrubs exactLocation from cancelled/resolved SOS requests before writing.
 */
class LocalSosStore(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveState(state: PersistedSosState): PersistedSosState {
        val sanitized = state.copy(
            requests = SosLogic.sanitizeRequestsForStorage(state.requests),
        )
        val root = JSONObject().apply {
            put("isVolunteerOptedIn", sanitized.isVolunteerOptedIn)
            put(
                "profile",
                JSONObject().apply {
                    put("fullName", sanitized.profile.fullName)
                    put("callbackNumber", sanitized.profile.callbackNumber)
                    put("medicalOrAccessibilityNote", sanitized.profile.medicalOrAccessibilityNote)
                    put("shareNameInSos", sanitized.profile.shareNameInSos)
                    put("shareCallbackNumberInSos", sanitized.profile.shareCallbackNumberInSos)
                    put("shareMedicalNoteInSos", sanitized.profile.shareMedicalNoteInSos)
                },
            )
            put(
                "requests",
                JSONArray().apply {
                    sanitized.requests.forEach { req ->
                        put(serializeRequest(req))
                    }
                },
            )
        }
        prefs.edit().putString(KEY_SOS_STATE, root.toString()).apply()
        return sanitized
    }

    fun loadState(): PersistedSosState {
        val raw = prefs.getString(KEY_SOS_STATE, null)
            ?: return PersistedSosState(
                profile = ResidentSosProfile(),
                requests = SosLogic.buildSampleIncomingSosRequests(),
                isVolunteerOptedIn = false,
            )
        return try {
            val root = JSONObject(raw)
            val profObj = root.optJSONObject("profile")
            val profile = ResidentSosProfile(
                fullName = profObj?.optString("fullName", "") ?: "",
                callbackNumber = profObj?.optString("callbackNumber", "") ?: "",
                medicalOrAccessibilityNote = profObj?.optString("medicalOrAccessibilityNote", "") ?: "",
                shareNameInSos = profObj?.optBoolean("shareNameInSos", true) ?: true,
                shareCallbackNumberInSos = profObj?.optBoolean("shareCallbackNumberInSos", true) ?: true,
                shareMedicalNoteInSos = profObj?.optBoolean("shareMedicalNoteInSos", false) ?: false,
            )
            val arr = root.optJSONArray("requests")
            val parsedRequests = buildList {
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        deserializeRequest(arr.getJSONObject(i))?.let { add(it) }
                    }
                }
            }
            PersistedSosState(
                profile = profile,
                requests = SosLogic.ensureSampleIncomingSosRequests(
                    SosLogic.sanitizeRequestsForStorage(parsedRequests),
                ),
                isVolunteerOptedIn = root.optBoolean("isVolunteerOptedIn", false),
            )
        } catch (_: Exception) {
            PersistedSosState(
                profile = ResidentSosProfile(),
                requests = SosLogic.buildSampleIncomingSosRequests(),
                isVolunteerOptedIn = false,
            )
        }
    }

    private fun serializeRequest(req: SosRequest): JSONObject = JSONObject().apply {
        put("id", req.id)
        put("sosCode", req.sosCode)
        put("source", req.source.name)
        put("message", req.message)
        put("helpType", req.helpType?.name ?: JSONObject.NULL)
        put("note", req.note)
        put("status", req.status.name)
        put("createdAtEpochMs", req.createdAtEpochMs)
        put("createdAtLabel", req.createdAtLabel)
        put("createdDateLabel", req.createdDateLabel)
        put("updatedAtEpochMs", req.updatedAtEpochMs)
        put("isSharingLocation", req.isSharingLocation)
        if (req.exactLocation != null && SosLogic.isSosActiveStatus(req.status)) {
            put(
                "exactLocation",
                JSONObject().apply {
                    put("lat", req.exactLocation.coordinate.lat)
                    put("lng", req.exactLocation.coordinate.lng)
                    put("schematicX", req.exactLocation.coordinate.schematicX.toDouble())
                    put("schematicY", req.exactLocation.coordinate.schematicY.toDouble())
                    put("accuracyMeters", req.exactLocation.accuracyMeters ?: JSONObject.NULL)
                    put("capturedAtEpochMs", req.exactLocation.capturedAtEpochMs)
                    put("capturedAtLabel", req.exactLocation.capturedAtLabel)
                    put("source", req.exactLocation.source.name)
                    put("areaLabel", req.exactLocation.areaLabel)
                },
            )
        }
        put("approximateAreaLabel", req.approximateAreaLabel)
        put("approximateDistanceLabel", req.approximateDistanceLabel)
        put(
            "sharedProfile",
            JSONObject().apply {
                put("name", req.sharedProfile.name ?: JSONObject.NULL)
                put("callbackNumber", req.sharedProfile.callbackNumber ?: JSONObject.NULL)
                put("medicalOrAccessibilityNote", req.sharedProfile.medicalOrAccessibilityNote ?: JSONObject.NULL)
            },
        )
        put("helpIsOnTheWay", req.helpIsOnTheWay)
        put("assignedResponderName", req.assignedResponderName ?: JSONObject.NULL)
        put("assignedResponderRole", req.assignedResponderRole ?: JSONObject.NULL)
        put("acceptedByVolunteerId", req.acceptedByVolunteerId ?: JSONObject.NULL)
        put(
            "contactDeliveries",
            JSONArray().apply {
                req.contactDeliveries.forEach { d ->
                    put(
                        JSONObject().apply {
                            put("contactId", d.contactId)
                            put("contactLabel", d.contactLabel)
                            put("relationship", d.relationship)
                            put("phoneNumber", d.phoneNumber)
                            put("isPlaceholderPhone", d.isPlaceholderPhone)
                            put("receivesExactLocation", d.receivesExactLocation)
                            put("deliveryStatus", d.deliveryStatus.name)
                            put("statusDetail", d.statusDetail)
                        },
                    )
                }
            },
        )
        put(
            "responderEvents",
            JSONArray().apply {
                req.responderEvents.forEach { e ->
                    put(
                        JSONObject().apply {
                            put("id", e.id)
                            put("action", e.action)
                            put("responderName", e.responderName)
                            put("responderRoleLabel", e.responderRoleLabel)
                            put("responderKind", e.responderKind.name)
                            put("timestampEpochMs", e.timestampEpochMs)
                            put("timestampLabel", e.timestampLabel)
                            put("note", e.note)
                        },
                    )
                }
            },
        )
    }

    private fun deserializeRequest(obj: JSONObject): SosRequest? {
        return try {
            val status = SosLifecycleStatus.valueOf(obj.optString("status", SosLifecycleStatus.ACTIVE.name))
            val isActive = SosLogic.isSosActiveStatus(status)
            val locObj = if (isActive) obj.optJSONObject("exactLocation") else null
            val exactLocation = locObj?.let {
                SosLocationCapture(
                    coordinate = GeoCoordinate(
                        lat = it.getDouble("lat"),
                        lng = it.getDouble("lng"),
                        schematicX = it.getDouble("schematicX").toFloat(),
                        schematicY = it.getDouble("schematicY").toFloat(),
                    ),
                    accuracyMeters = if (it.isNull("accuracyMeters")) null else it.optInt("accuracyMeters"),
                    capturedAtEpochMs = it.optLong("capturedAtEpochMs", 0L),
                    capturedAtLabel = it.optString("capturedAtLabel", ""),
                    source = SosLocationSource.valueOf(it.optString("source", SosLocationSource.MANUAL_PIN.name)),
                    areaLabel = it.optString("areaLabel", ""),
                )
            }
            val spObj = obj.optJSONObject("sharedProfile")
            val sharedProfile = SharedSosProfileSnapshot(
                name = spObj?.takeIf { !it.isNull("name") }?.optString("name")?.ifBlank { null },
                callbackNumber = spObj?.takeIf { !it.isNull("callbackNumber") }?.optString("callbackNumber")?.ifBlank { null },
                medicalOrAccessibilityNote = spObj?.takeIf { !it.isNull("medicalOrAccessibilityNote") }?.optString("medicalOrAccessibilityNote")?.ifBlank { null },
            )
            val deliveriesArr = obj.optJSONArray("contactDeliveries")
            val deliveries = buildList {
                if (deliveriesArr != null) {
                    for (i in 0 until deliveriesArr.length()) {
                        val d = deliveriesArr.getJSONObject(i)
                        add(
                            SosContactDeliveryRecord(
                                contactId = d.getString("contactId"),
                                contactLabel = d.getString("contactLabel"),
                                relationship = d.optString("relationship", "Trusted contact"),
                                phoneNumber = d.optString("phoneNumber", ""),
                                isPlaceholderPhone = d.optBoolean("isPlaceholderPhone", false),
                                receivesExactLocation = d.optBoolean("receivesExactLocation", false),
                                deliveryStatus = SosDeliveryStatus.valueOf(d.optString("deliveryStatus", SosDeliveryStatus.SAVED.name)),
                                statusDetail = d.optString("statusDetail", ""),
                            ),
                        )
                    }
                }
            }
            val eventsArr = obj.optJSONArray("responderEvents")
            val events = buildList {
                if (eventsArr != null) {
                    for (i in 0 until eventsArr.length()) {
                        val e = eventsArr.getJSONObject(i)
                        add(
                            SosResponderEvent(
                                id = e.getString("id"),
                                action = e.optString("action", "acknowledged"),
                                responderName = e.optString("responderName", ""),
                                responderRoleLabel = e.optString("responderRoleLabel", ""),
                                responderKind = SosResponderRole.valueOf(e.optString("responderKind", SosResponderRole.AUTHORIZED_RESPONDER.name)),
                                timestampEpochMs = e.optLong("timestampEpochMs", 0L),
                                timestampLabel = e.optString("timestampLabel", ""),
                                note = e.optString("note", ""),
                            ),
                        )
                    }
                }
            }
            SosRequest(
                id = obj.getString("id"),
                sosCode = obj.getString("sosCode"),
                source = SosRequestSource.valueOf(obj.optString("source", SosRequestSource.RESIDENT_DEVICE.name)),
                message = obj.optString("message", SosLogic.DEFAULT_SOS_MESSAGE_EN),
                helpType = if (obj.isNull("helpType")) null else SosHelpType.valueOf(obj.getString("helpType")),
                note = obj.optString("note", ""),
                status = status,
                createdAtEpochMs = obj.optLong("createdAtEpochMs", 0L),
                createdAtLabel = obj.optString("createdAtLabel", ""),
                createdDateLabel = obj.optString("createdDateLabel", ""),
                updatedAtEpochMs = obj.optLong("updatedAtEpochMs", 0L),
                isSharingLocation = isActive && obj.optBoolean("isSharingLocation", false),
                exactLocation = exactLocation,
                approximateAreaLabel = obj.optString("approximateAreaLabel", ""),
                approximateDistanceLabel = obj.optString("approximateDistanceLabel", ""),
                sharedProfile = sharedProfile,
                contactDeliveries = deliveries,
                helpIsOnTheWay = obj.optBoolean("helpIsOnTheWay", false),
                assignedResponderName = if (obj.isNull("assignedResponderName")) null else obj.optString("assignedResponderName"),
                assignedResponderRole = if (obj.isNull("assignedResponderRole")) null else obj.optString("assignedResponderRole"),
                acceptedByVolunteerId = if (obj.isNull("acceptedByVolunteerId")) null else obj.optString("acceptedByVolunteerId"),
                responderEvents = events,
            )
        } catch (_: Exception) {
            null
        }
    }

    companion object {
        private const val PREFS_NAME = "resq_sos_store_v1"
        private const val KEY_SOS_STATE = "sos_state_json"
    }
}
