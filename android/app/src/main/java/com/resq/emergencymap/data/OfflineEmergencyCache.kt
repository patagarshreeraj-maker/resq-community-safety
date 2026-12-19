package com.resq.emergencymap.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Pure JVM-testable offline freshness, placeholder contact, and plain-language failure-state logic.
 */
object OfflineCacheLogic {

    const val STALE_THRESHOLD_MINUTES: Long = 60L

    const val OFFLINE_BASEMAP_DISCLAIMER: String =
        "Saved shelter details and emergency contacts stay available without internet. Live Google map tiles and live status updates may still need an internet connection — offline map tiles are not guaranteed."

    /**
     * Editable placeholder contacts ONLY — never invent official emergency numbers.
     * The team replaces these with verified local numbers before field use.
     */
    val defaultPlaceholderContacts: List<EmergencyContact> = listOf(
        EmergencyContact(
            id = "contact-local-emergency",
            label = "Local Emergency Services (Placeholder)",
            role = "Primary dispatch — edit with verified local number",
            phoneNumber = "[Add verified local emergency number]",
            note = "Placeholder only. Do not assume this is a live emergency line until your team enters a verified local number.",
            isPlaceholder = true,
        ),
        EmergencyContact(
            id = "contact-district-control",
            label = "District Disaster Control Room (Placeholder)",
            role = "Flood & shelter coordination",
            phoneNumber = "[Add verified local control room number]",
            note = "Replace with the verified city or district disaster management desk number.",
            isPlaceholder = true,
        ),
        EmergencyContact(
            id = "contact-shelter-helpdesk",
            label = "Community Shelter Helpdesk (Placeholder)",
            role = "Shelter beds, medical & family assistance",
            phoneNumber = "[Add verified shelter helpdesk number]",
            note = "Replace with your verified community relief coordinator contact.",
            isPlaceholder = true,
        ),
    )

    fun isPlaceholderPhoneNumber(raw: String): Boolean {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return true
        val lower = trimmed.lowercase(Locale.US)
        if (trimmed.startsWith("[") || lower.contains("add verified") || lower.contains("placeholder")) {
            return true
        }
        val digits = trimmed.count { it.isDigit() }
        return digits < 3
    }

    fun formatSavedTimestamp(savedAtEpochMs: Long): String {
        val formatter = SimpleDateFormat("MMM d, h:mm a", Locale.US)
        return formatter.format(Date(savedAtEpochMs))
    }

    fun evaluateCacheFreshness(
        savedAtEpochMs: Long,
        nowEpochMs: Long = System.currentTimeMillis(),
        thresholdMinutes: Long = STALE_THRESHOLD_MINUTES,
    ): CacheFreshness {
        val safeDiffMs = (nowEpochMs - savedAtEpochMs).coerceAtLeast(0L)
        val ageMinutes = safeDiffMs / 60_000L
        val isStale = ageMinutes >= thresholdMinutes
        val formattedTimestamp = formatSavedTimestamp(savedAtEpochMs)

        val relativeAgeLabel = when {
            ageMinutes < 1L -> "Just saved"
            ageMinutes < 60L -> "$ageMinutes min ago"
            else -> {
                val hours = ageMinutes / 60L
                val remMin = ageMinutes % 60L
                if (remMin == 0L) "${hours}h ago" else "${hours}h ${remMin}m ago"
            }
        }

        val warningMessage = if (isStale) {
            "Saved information is $relativeAgeLabel (last updated $formattedTimestamp) and may be outdated. Shelter bed counts and road hazards can change quickly — refresh when internet is available."
        } else {
            null
        }

        return CacheFreshness(
            savedAtEpochMs = savedAtEpochMs,
            ageMinutes = ageMinutes,
            isStale = isStale,
            formattedTimestamp = formattedTimestamp,
            relativeAgeLabel = relativeAgeLabel,
            warningMessage = warningMessage,
        )
    }

    fun buildActiveFailureNotices(
        isOnline: Boolean,
        hasMapsApiKey: Boolean,
        locationDenied: Boolean,
        shelterFreshness: CacheFreshness,
        routePlanStatus: RoutePlanStatus?,
        openShelterCount: Int,
        isBackendConfigured: Boolean = false,
        trustedSosContactsCount: Int? = null,
        failedReportUploadMessage: String? = null,
    ): List<FailureStateNotice> {
        val notices = mutableListOf<FailureStateNotice>()

        if (!isOnline) {
            notices += FailureStateNotice(
                kind = FailureStateKind.NO_INTERNET,
                severity = FailureStateSeverity.WARNING,
                title = "No internet connection",
                message = "You can still view saved shelter details and emergency contacts on this device. Live Google map tiles and live status updates may need internet.",
                actionHint = "Open the Offline Directory & Contacts panel to read saved shelter details.",
            )
        }

        if (!isBackendConfigured) {
            notices += FailureStateNotice(
                kind = FailureStateKind.MISSING_BACKEND,
                severity = FailureStateSeverity.INFO,
                title = "Local demo mode — no ResQ server connected",
                message = "Reports, SOS requests, and alerts currently stay on this phone only. No government service, Panchayat, or live contact is notified until a real backend is connected.",
                actionHint = "Use Call 112 in a real emergency.",
            )
        }

        if (!failedReportUploadMessage.isNullOrBlank()) {
            notices += FailureStateNotice(
                kind = FailureStateKind.FAILED_REPORT_UPLOAD,
                severity = FailureStateSeverity.WARNING,
                title = "Hazard report could not be uploaded",
                message = failedReportUploadMessage,
                actionHint = "Your report remains safely saved locally as Waiting to send.",
            )
        }

        if (trustedSosContactsCount != null && trustedSosContactsCount == 0) {
            notices += FailureStateNotice(
                kind = FailureStateKind.NO_TRUSTED_CONTACTS,
                severity = FailureStateSeverity.INFO,
                title = "No trusted SOS contacts chosen yet",
                message = "You have not selected any family members or friends to receive an SOS. You can still use SOS and Call 112, or add trusted contacts in Resident Profile.",
                actionHint = "Open Profile to choose trusted SOS contacts.",
            )
        }

        if (!hasMapsApiKey) {
            notices += FailureStateNotice(
                kind = FailureStateKind.NO_MAP_KEY,
                severity = FailureStateSeverity.INFO,
                title = "Schematic demo map active (no Google Maps key)",
                message = "No Google Maps API key is configured in local.properties or MAPS_API_KEY. ResQ is showing the schematic demo map so you can still view sample shelters, hazards, and safe routes.",
                actionHint = "Add MAPS_API_KEY in local.properties when ready for live Google map tiles.",
            )
        }

        if (locationDenied) {
            notices += FailureStateNotice(
                kind = FailureStateKind.DENIED_LOCATION,
                severity = FailureStateSeverity.WARNING,
                title = "Location permission denied or unavailable",
                message = "ResQ cannot read your GPS location right now. You can pick a manual starting point on the sample map to plan a demo route or preview simulated guidance.",
                actionHint = "Tap My location to retry or choose a manual starting point.",
            )
        }

        if (shelterFreshness.isStale) {
            notices += FailureStateNotice(
                kind = FailureStateKind.STALE_DATA,
                severity = FailureStateSeverity.WARNING,
                title = "Saved shelter information may be old",
                message = shelterFreshness.warningMessage
                    ?: "Saved shelter details were updated more than $STALE_THRESHOLD_MINUTES minutes ago and may no longer be current.",
                actionHint = if (isOnline) {
                    "Tap Refresh saved copy to update local shelter details."
                } else {
                    "Reconnect to the internet to refresh saved shelter details."
                },
            )
        }

        if (openShelterCount == 0 || routePlanStatus == RoutePlanStatus.NO_OPEN_SHELTERS) {
            notices += FailureStateNotice(
                kind = FailureStateKind.NO_OPEN_SHELTERS,
                severity = FailureStateSeverity.DANGER,
                title = "No open shelters with available beds",
                message = "All shelters in the current directory are marked full or have 0 beds available. Safe routing cannot guide you to an open shelter until capacity opens.",
                actionHint = "Check nearby elevated Safe Areas or contact verified local emergency coordinators.",
            )
        }

        if (routePlanStatus == RoutePlanStatus.NO_SAFE_ROUTE) {
            notices += FailureStateNotice(
                kind = FailureStateKind.NO_SAFE_ROUTE,
                severity = FailureStateSeverity.DANGER,
                title = "No safe route available",
                message = "Confirmed road blockages currently cut off all sample roads to open shelters from your starting location. Do not cross flooded or blocked roads.",
                actionHint = "Wait for official instructions, move to higher ground if safe, or choose another starting point.",
            )
        }

        return notices
    }
}

/**
 * Device-local persistence backed by Android SharedPreferences + JSON.
 * Stores the latest shelter directory and editable local emergency contacts with zero extra dependencies.
 */
class OfflineEmergencyCache(context: Context) {

    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveShelterDirectory(
        shelters: List<ShelterPlace>,
        sourceLabel: String = "DEMO DATA — sample shelter directory",
        nowEpochMs: Long = System.currentTimeMillis(),
    ): CachedShelterDirectory {
        val directory = CachedShelterDirectory(
            savedAtEpochMs = nowEpochMs,
            sourceLabel = sourceLabel,
            shelters = shelters,
        )
        val root = JSONObject().apply {
            put("savedAtEpochMs", directory.savedAtEpochMs)
            put("sourceLabel", directory.sourceLabel)
            put("shelters", JSONArray().apply {
                shelters.forEach { s ->
                    put(
                        JSONObject().apply {
                            put("id", s.id)
                            put("name", s.name)
                            put("address", s.address)
                            put("lat", s.coordinate.lat)
                            put("lng", s.coordinate.lng)
                            put("schematicX", s.coordinate.schematicX.toDouble())
                            put("schematicY", s.coordinate.schematicY.toDouble())
                            put("nearestNodeId", s.nearestNodeId)
                            put("lastUpdated", s.lastUpdated)
                            put("status", s.status.name)
                            put("availableBeds", s.availableBeds)
                            put("totalBeds", s.totalBeds)
                            put("supplies", JSONArray(s.supplies))
                            put("accessibilityNote", s.accessibilityNote)
                        }
                    )
                }
            })
        }
        prefs.edit().putString(KEY_SHELTERS, root.toString()).apply()
        return directory
    }

    fun loadShelterDirectory(): CachedShelterDirectory? {
        val raw = prefs.getString(KEY_SHELTERS, null) ?: return null
        return try {
            val root = JSONObject(raw)
            val savedAt = root.optLong("savedAtEpochMs", 0L)
            if (savedAt <= 0L) return null
            val sourceLabel = root.optString("sourceLabel", "DEMO DATA — sample shelter directory")
            val arr = root.optJSONArray("shelters") ?: return null
            val shelters = buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.getJSONObject(i)
                    val suppliesArr = obj.optJSONArray("supplies")
                    val supplies = buildList {
                        if (suppliesArr != null) {
                            for (j in 0 until suppliesArr.length()) {
                                add(suppliesArr.optString(j))
                            }
                        }
                    }
                    add(
                        ShelterPlace(
                            id = obj.getString("id"),
                            name = obj.getString("name"),
                            address = obj.getString("address"),
                            coordinate = GeoCoordinate(
                                lat = obj.getDouble("lat"),
                                lng = obj.getDouble("lng"),
                                schematicX = obj.getDouble("schematicX").toFloat(),
                                schematicY = obj.getDouble("schematicY").toFloat(),
                            ),
                            nearestNodeId = obj.getString("nearestNodeId"),
                            lastUpdated = obj.getString("lastUpdated"),
                            status = if (obj.optString("status") == ShelterStatus.FULL.name) {
                                ShelterStatus.FULL
                            } else {
                                ShelterStatus.OPEN
                            },
                            availableBeds = obj.optInt("availableBeds", 0),
                            totalBeds = obj.optInt("totalBeds", 0),
                            supplies = supplies,
                            accessibilityNote = obj.optString("accessibilityNote", ""),
                        )
                    )
                }
            }
            CachedShelterDirectory(savedAt, sourceLabel, shelters)
        } catch (_: Exception) {
            null
        }
    }

    fun saveEmergencyContacts(
        contacts: List<EmergencyContact>,
        nowEpochMs: Long = System.currentTimeMillis(),
    ): CachedContactsDirectory {
        val normalized = contacts.map { c ->
            c.copy(isPlaceholder = OfflineCacheLogic.isPlaceholderPhoneNumber(c.phoneNumber))
        }
        val directory = CachedContactsDirectory(
            savedAtEpochMs = nowEpochMs,
            contacts = normalized,
        )
        val root = JSONObject().apply {
            put("savedAtEpochMs", directory.savedAtEpochMs)
            put("contacts", JSONArray().apply {
                normalized.forEach { c ->
                    put(
                        JSONObject().apply {
                            put("id", c.id)
                            put("label", c.label)
                            put("role", c.role)
                            put("phoneNumber", c.phoneNumber)
                            put("note", c.note)
                            put("isPlaceholder", c.isPlaceholder)
                            put("isTrustedSosContact", c.isTrustedSosContact)
                            put("shareExactLocationOnSos", c.shareExactLocationOnSos)
                            put("relationship", c.relationship)
                        }
                    )
                }
            })
        }
        prefs.edit().putString(KEY_CONTACTS, root.toString()).apply()
        return directory
    }

    fun loadEmergencyContacts(): CachedContactsDirectory? {
        val raw = prefs.getString(KEY_CONTACTS, null) ?: return null
        return try {
            val root = JSONObject(raw)
            val savedAt = root.optLong("savedAtEpochMs", 0L)
            if (savedAt <= 0L) return null
            val arr = root.optJSONArray("contacts") ?: return null
            val contacts = buildList {
                for (i in 0 until arr.length()) {
                    val obj = arr.getJSONObject(i)
                    val phone = obj.optString("phoneNumber", "")
                    add(
                        EmergencyContact(
                            id = obj.getString("id"),
                            label = obj.getString("label"),
                            role = obj.optString("role", ""),
                            phoneNumber = phone,
                            note = obj.optString("note", ""),
                            isPlaceholder = OfflineCacheLogic.isPlaceholderPhoneNumber(phone),
                            isTrustedSosContact = obj.optBoolean("isTrustedSosContact", false),
                            shareExactLocationOnSos = obj.optBoolean("shareExactLocationOnSos", false),
                            relationship = obj.optString("relationship", ""),
                        )
                    )
                }
            }
            CachedContactsDirectory(savedAt, contacts)
        } catch (_: Exception) {
            null
        }
    }

    fun savePreferredLanguage(language: AppLanguage) {
        prefs.edit().putString(KEY_PREFERRED_LANGUAGE, language.name).apply()
    }

    fun loadPreferredLanguage(): AppLanguage {
        val raw = prefs.getString(KEY_PREFERRED_LANGUAGE, null) ?: return AppLanguage.EN
        return if (raw == AppLanguage.KN.name) AppLanguage.KN else AppLanguage.EN
    }

    companion object {
        private const val PREFS_NAME = "resq_offline_cache_v1"
        private const val KEY_SHELTERS = "cached_shelters_json"
        private const val KEY_CONTACTS = "cached_contacts_json"
        private const val KEY_PREFERRED_LANGUAGE = "preferred_language"
    }
}
