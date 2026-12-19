package com.resq.emergencymap.data

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Sample fictional Villages / Gram Panchayats & bilingual demo alerts for ResQ Android.
 * Strictly labeled as DEMO DATA — no invented official agencies or live SMS/cell-broadcasts.
 */
object SampleAlertRepository {

    const val DEFAULT_PRIMARY_AREA_ID = "area-market-canal"

    val villageAreas: List<VillagePanchayatArea> = listOf(
        VillagePanchayatArea(
            id = "area-market-canal",
            nameEn = "Market Road & Canal Belt",
            nameKn = "ಮಾರುಕಟ್ಟೆ ರಸ್ತೆ ಮತ್ತು ಕಾಲುವೆ ಪ್ರದೇಶ",
            panchayatEn = "Central Ward · Sample Panchayat A",
            panchayatKn = "ಕೇಂದ್ರ ವಾರ್ಡ್ · ಮಾದರಿ ಪಂಚಾಯತ್ ಎ",
            descriptionEn = "Low-lying market corridor near Main Circle and Central Bus Stand",
            descriptionKn = "ಮುಖ್ಯ ವೃತ್ತ ಮತ್ತು ಕೇಂದ್ರ ಬಸ್ ನಿಲ್ದಾಣದ ಹತ್ತಿರದ ತಗ್ಗು ಪ್ರದೇಶ",
            center = GeoCoordinate(15.3645, 75.1285, 0.46f, 0.55f),
        ),
        VillagePanchayatArea(
            id = "area-station-east",
            nameEn = "Station Circle & Vidyanagar East",
            nameKn = "ಸ್ಟೇಷನ್ ವೃತ್ತ ಮತ್ತು ವಿದ್ಯಾನಗರ ಪೂರ್ವ",
            panchayatEn = "East Zone · Sample Panchayat B",
            panchayatKn = "ಪೂರ್ವ ವಲಯ · ಮಾದರಿ ಪಂಚಾಯತ್ ಬಿ",
            descriptionEn = "Eastern road corridor near Station Underpass and East Community Hall",
            descriptionKn = "ಸ್ಟೇಷನ್ ಅಂಡರ್‌ಪಾಸ್ ಮತ್ತು ಪೂರ್ವ ಸಮುದಾಯ ಭವನದ ಹತ್ತಿರದ ಪ್ರದೇಶ",
            center = GeoCoordinate(15.3672, 75.1372, 0.72f, 0.46f),
        ),
        VillagePanchayatArea(
            id = "area-bypass-west",
            nameEn = "Bypass Avenue & West Highline",
            nameKn = "ಬೈಪಾಸ್ ರಸ್ತೆ ಮತ್ತು ಪಶ್ಚಿಮ ಹೈಲೈನ್",
            panchayatEn = "West Belt · Sample Panchayat C",
            panchayatKn = "ಪಶ್ಚಿಮ ವಲಯ · ಮಾದರಿ ಪಂಚಾಯತ್ ಸಿ",
            descriptionEn = "Western corridor near Bypass Ave South and West Polytechnic Gym",
            descriptionKn = "ಬೈಪಾಸ್ ದಕ್ಷಿಣ ಮತ್ತು ವೆಸ್ಟ್ ಪಾಲಿಟೆಕ್ನಿಕ್ ಜಿಮ್ ಹತ್ತಿರದ ಪ್ರದೇಶ",
            center = GeoCoordinate(15.3635, 75.1215, 0.33f, 0.58f),
        ),
        VillagePanchayatArea(
            id = "area-high-ground-north",
            nameEn = "High Ground North & Relief Cross",
            nameKn = "ಎತ್ತರದ ಉತ್ತರ ಪ್ರದೇಶ ಮತ್ತು ರಿಲೀಫ್ ಕ್ರಾಸ್",
            panchayatEn = "North Ridge · Sample Panchayat D",
            panchayatKn = "ಉತ್ತರ ಎತ್ತರದ ಪ್ರದೇಶ · ಮಾದರಿ ಪಂಚಾಯತ್ ಡಿ",
            descriptionEn = "Elevated dry ridge near High Ground Park and North Relief Shelter",
            descriptionKn = "ಹೈ ಗ್ರೌಂಡ್ ಪಾರ್ಕ್ ಮತ್ತು ಉತ್ತರ ಪರಿಹಾರ ಆಶ್ರಯದ ಹತ್ತಿರದ ಎತ್ತರದ ಪ್ರದೇಶ",
            center = GeoCoordinate(15.3765, 75.1295, 0.50f, 0.20f),
        ),
    )

    fun buildInitialDemoAlerts(nowMs: Long = System.currentTimeMillis()): List<EmergencyAlert> {
        val min = 60_000L
        return listOf(
            EmergencyAlert(
                id = "demo-alert-market-flood",
                hazardType = AlertHazardType.FLOODED_ROAD,
                severity = AlertSeverity.HIGH,
                trustTier = AlertTrustTier.FICTIONAL_DEMO,
                lifecycleStatus = AlertLifecycleStatus.ACTIVE,
                areaId = "area-market-canal",
                mapFocusPoint = GeoCoordinate(15.3645, 75.1275, 0.44f, 0.54f),
                issuedAtEpochMs = nowMs - 28 * min,
                updatedAtEpochMs = nowMs - 10 * min,
                expiresAtEpochMs = nowMs + 240 * min,
                issuedLabel = "10:15 AM",
                updatedLabel = "10:38 AM",
                expiresLabel = "4:00 PM",
                sourceNameEn = "ResQ Practice Desk (Fictional Demo)",
                sourceNameKn = "ResQ ಅಭ್ಯಾಸ ಕೇಂದ್ರ (ಮಾದರಿ ಮಾಹಿತಿ)",
                verificationNoteEn = "DEMO ALERT — Fictional practice alert built into ResQ. Not a real emergency warning.",
                verificationNoteKn = "ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ — ಇದು ಅಭ್ಯಾಸಕ್ಕಾಗಿ ಮಾತ್ರ. ಇದು ನಿಜವಾದ ತುರ್ತು ಎಚ್ಚರಿಕೆ ಅಲ್ಲ.",
                linkedPlaceId = "hazard-market-flood",
                linkedRoadSegmentIds = listOf("r-market-west"),
                linkedShelterId = "shelter-north-relief",
                copyEn = LocalizedAlertCopy(
                    title = "Deep water blocking Market Road",
                    plainSummary = "Standing water (about 0.9 m) is blocking Market Road between West End and Main Circle. Do not walk or drive across this road.",
                    spokenScript = "Demo alert. High risk. Deep water is blocking Market Road in Market Road and Canal Belt. Do not walk or drive across Market Road. Tap the green button to view this area on the map.",
                    areaLandmarkNote = "Market Road between Market West End and Main Circle",
                    placeholderSteps = listOf(
                        "DEMO REMINDER — Stay away from deep or moving floodwater on Market Road.",
                        "DEMO REMINDER — Use North Main Road or Bypass Avenue to reach open shelters.",
                        "PLACEHOLDER — Replace with verified local disaster authority guidance before field use.",
                    ),
                ),
                copyKn = LocalizedAlertCopy(
                    title = "ಮಾರುಕಟ್ಟೆ ರಸ್ತೆಯಲ್ಲಿ ಆಳವಾದ ನೀರು ನಿಂತಿದೆ",
                    plainSummary = "ಮಾರುಕಟ್ಟೆ ಪಶ್ಚಿಮ ತುದಿ ಮತ್ತು ಮುಖ್ಯ ವೃತ್ತದ ನಡುವೆ ರಸ್ತೆಯಲ್ಲಿ ಆಳವಾದ ನೀರು ನಿಂತಿದೆ. ಈ ರಸ್ತೆಯಲ್ಲಿ ನಡೆಯಬೇಡಿ ಅಥವಾ ವಾಹನ ಚಲಾಯಿಸಬೇಡಿ.",
                    spokenScript = "ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ. ಹೆಚ್ಚಿನ ಅಪಾಯ. ಮಾರುಕಟ್ಟೆ ರಸ್ತೆಯಲ್ಲಿ ಆಳವಾದ ನೀರು ನಿಂತಿದೆ. ಈ ರಸ್ತೆಯಲ್ಲಿ ಹೋಗಬೇಡಿ. ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಲು ಹಸಿರು ಬಟನ್ ಒತ್ತಿರಿ.",
                    areaLandmarkNote = "ಮಾರುಕಟ್ಟೆ ಪಶ್ಚಿಮ ತುದಿ ಮತ್ತು ಮುಖ್ಯ ವೃತ್ತದ ನಡುವೆ",
                    placeholderSteps = listOf(
                        "ಮಾದರಿ ಸೂಚನೆ — ನಿಂತಿರುವ ಅಥವಾ ಹರಿಯುವ ನೀರಿನಲ್ಲಿ ನಡೆಯಬೇಡಿ.",
                        "ಮಾದರಿ ಸೂಚನೆ — ತೆರೆದ ಆಶ್ರಯಕ್ಕೆ ಹೋಗಲು ಉತ್ತರ ಮುಖ್ಯ ರಸ್ತೆ ಬಳಸಿ.",
                        "ಸೂಚನೆ — ನಿಜವಾದ ಬಳಕೆಗೆ ಮೊದಲು ಅಧಿಕೃತ ಸ್ಥಳೀಯ ಸೂಚನೆಗಳನ್ನು ಸೇರಿಸಿ.",
                    ),
                ),
            ),
            EmergencyAlert(
                id = "demo-alert-bypass-wires",
                hazardType = AlertHazardType.FALLEN_TREE_WIRES,
                severity = AlertSeverity.HIGH,
                trustTier = AlertTrustTier.VERIFIED_LOCAL_DEMO,
                lifecycleStatus = AlertLifecycleStatus.UPDATED,
                areaId = "area-bypass-west",
                mapFocusPoint = GeoCoordinate(15.3612, 75.1225, 0.35f, 0.64f),
                issuedAtEpochMs = nowMs - 45 * min,
                updatedAtEpochMs = nowMs - 14 * min,
                expiresAtEpochMs = nowMs + 180 * min,
                issuedLabel = "10:00 AM",
                updatedLabel = "10:34 AM",
                expiresLabel = "3:00 PM",
                sourceNameEn = "Sample Panchayat Volunteer Check (Demo Preview)",
                sourceNameKn = "ಮಾದರಿ ಪಂಚಾಯತ್ ಸ್ವಯಂಸೇವಕ ಪರಿಶೀಲನೆ (ಪ್ರದರ್ಶನ)",
                verificationNoteEn = "DEMO PREVIEW of a Verified Local Report — shows how a volunteer-checked update looks. Not a live report.",
                verificationNoteKn = "ಸ್ಥಳೀಯ ಸ್ವಯಂಸೇವಕರು ಪರಿಶೀಲಿಸಿದ ವರದಿಯ ಪ್ರದರ್ಶನ ಮಾದರಿ — ಇದು ನೇರ ವರದಿ ಅಲ್ಲ.",
                linkedPlaceId = "hazard-bypass-tree",
                linkedRoadSegmentIds = listOf("r-bypass-3"),
                linkedShelterId = "shelter-west-college",
                copyEn = LocalizedAlertCopy(
                    title = "Fallen tree and power line on Bypass Ave South",
                    plainSummary = "A large tree and downed electric wire are blocking Bypass Ave South near Old Bus Stand. Stay clear of the road and wet poles.",
                    spokenScript = "Demo preview of verified local report. High risk. A fallen tree and downed wire are blocking Bypass Avenue South. Stay far away from fallen wires.",
                    areaLandmarkNote = "Bypass Ave South, south of Market West End",
                    placeholderSteps = listOf(
                        "DEMO REMINDER — Keep clear of fallen trees and hanging power wires.",
                        "DEMO REMINDER — Open West Polytechnic Gym shelter lies north of this blockage.",
                        "PLACEHOLDER — Replace with verified local utility & disaster desk guidance.",
                    ),
                ),
                copyKn = LocalizedAlertCopy(
                    title = "ಬೈಪಾಸ್ ದಕ್ಷಿಣ ರಸ್ತೆಯಲ್ಲಿ ಮರ ಮತ್ತು ವಿದ್ಯುತ್ ತಂತಿ ಬಿದ್ದಿದೆ",
                    plainSummary = "ಹಳೆಯ ಬಸ್ ನಿಲ್ದಾಣದ ಹತ್ತಿರ ಬೈಪಾಸ್ ದಕ್ಷಿಣ ರಸ್ತೆಯಲ್ಲಿ ಮರ ಮತ್ತು ವಿದ್ಯುತ್ ತಂತಿ ಬಿದ್ದಿದೆ. ರಸ್ತೆ ಮತ್ತು ಕಂಬಗಳಿಂದ ದೂರವಿರಿ.",
                    spokenScript = "ಪರಿಶೀಲಿಸಿದ ಸ್ಥಳೀಯ ವರದಿಯ ಪ್ರದರ್ಶನ. ಹೆಚ್ಚಿನ ಅಪಾಯ. ಬೈಪಾಸ್ ದಕ್ಷಿಣ ರಸ್ತೆಯಲ್ಲಿ ಮರ ಮತ್ತು ವಿದ್ಯುತ್ ತಂತಿ ಬಿದ್ದಿದೆ. ತಂತಿಗಳಿಂದ ದೂರವಿರಿ.",
                    areaLandmarkNote = "ಮಾರುಕಟ್ಟೆ ಪಶ್ಚಿಮ ತುದಿಯ ದಕ್ಷಿಣಕ್ಕೆ, ಬೈಪಾಸ್ ರಸ್ತೆ",
                    placeholderSteps = listOf(
                        "ಮಾದರಿ ಸೂಚನೆ — ಬಿದ್ದ ವಿದ್ಯುತ್ ತಂತಿ ಮತ್ತು ಒದ್ದೆ ಕಂಬಗಳಿಂದ ದೂರವಿರಿ.",
                        "ಮಾದರಿ ಸೂಚನೆ — ವೆಸ್ಟ್ ಪಾಲಿಟೆಕ್ನಿಕ್ ಆಶ್ರಯವು ಈ ತಡೆಯ ಉತ್ತರದಲ್ಲಿದೆ.",
                        "ಸೂಚನೆ — ನಿಜವಾದ ಬಳಕೆಗೆ ಅಧಿಕೃತ ಸ್ಥಳೀಯ ಮಾರ್ಗಸೂಚಿಗಳನ್ನು ಸೇರಿಸಿ.",
                    ),
                ),
            ),
            EmergencyAlert(
                id = "demo-alert-station-rising",
                hazardType = AlertHazardType.RISING_WATER,
                severity = AlertSeverity.MEDIUM,
                trustTier = AlertTrustTier.UNVERIFIED_LOCAL_DEMO,
                lifecycleStatus = AlertLifecycleStatus.ACTIVE,
                areaId = "area-station-east",
                mapFocusPoint = GeoCoordinate(15.3645, 75.1362, 0.70f, 0.54f),
                issuedAtEpochMs = nowMs - 16 * min,
                updatedAtEpochMs = nowMs - 16 * min,
                expiresAtEpochMs = nowMs + 150 * min,
                issuedLabel = "10:41 AM",
                updatedLabel = "10:41 AM",
                expiresLabel = "2:30 PM",
                sourceNameEn = "Sample Resident Note (Unverified Demo)",
                sourceNameKn = "ಮಾದರಿ ನಿವಾಸಿ ವರದಿ (ದೃಢೀಕರಿಸಿಲ್ಲ)",
                verificationNoteEn = "UNVERIFIED DEMO REPORT — Not yet confirmed by a local coordinator. Do not panic or forward as confirmed news.",
                verificationNoteKn = "ದೃಢೀಕರಿಸದ ಪ್ರದರ್ಶನ ವರದಿ — ಇನ್ನೂ ಸ್ಥಳೀಯ ಅಧಿಕಾರಿಗಳು ಪರಿಶೀಲಿಸಿಲ್ಲ. ಗಾಬರಿಯಾಗಬೇಡಿ.",
                linkedPlaceId = "hazard-station-rising",
                linkedRoadSegmentIds = listOf("r-market-east"),
                linkedShelterId = "shelter-east-hall",
                copyEn = LocalizedAlertCopy(
                    title = "Rising stormwater reported near Station Underpass",
                    plainSummary = "A resident reported water rising near Station Rd Underpass. This report is not yet confirmed — avoid low underpasses if heavy rain continues.",
                    spokenScript = "Unverified demo report. Medium caution. Rising water was reported near Station Road Underpass. This report is not yet confirmed.",
                    areaLandmarkNote = "Market Road East near Station Circle underpass",
                    placeholderSteps = listOf(
                        "DEMO REMINDER — Wait for confirmation before forwarding this report.",
                        "DEMO REMINDER — East Community Hall shelter is open north on Station Rd.",
                        "PLACEHOLDER — Replace with verified district advisories in real deployment.",
                    ),
                ),
                copyKn = LocalizedAlertCopy(
                    title = "ಸ್ಟೇಷನ್ ಅಂಡರ್‌ಪಾಸ್ ಹತ್ತಿರ ನೀರು ಏರುತ್ತಿರುವ ವರದಿ",
                    plainSummary = "ಸ್ಟೇಷನ್ ಅಂಡರ್‌ಪಾಸ್ ಹತ್ತಿರ ಮಳೆನೀರು ಏರುತ್ತಿದೆ ಎಂದು ನಿವಾಸಿಯೊಬ್ಬರು ತಿಳಿಸಿದ್ದಾರೆ. ಇದು ಇನ್ನೂ ದೃಢಪಟ್ಟಿಲ್ಲ.",
                    spokenScript = "ದೃಢೀಕರಿಸದ ಪ್ರದರ್ಶನ ವರದಿ. ಮಧ್ಯಮ ಎಚ್ಚರಿಕೆ. ಸ್ಟೇಷನ್ ಅಂಡರ್‌ಪಾಸ್ ಹತ್ತಿರ ನೀರು ಏರುತ್ತಿರುವ ವರದಿ ಬಂದಿದೆ. ಇದು ಇನ್ನೂ ದೃಢಪಟ್ಟಿಲ್ಲ.",
                    areaLandmarkNote = "ಸ್ಟೇಷನ್ ವೃತ್ತದ ಹತ್ತಿರ, ಮಾರುಕಟ್ಟೆ ಪೂರ್ವ ರಸ್ತೆ",
                    placeholderSteps = listOf(
                        "ಮಾದರಿ ಸೂಚನೆ — ದೃಢಪಡುವವರೆಗೆ ಈ ವರದಿಯನ್ನು ಮುಂದಕ್ಕೆ ಹಂಚಬೇಡಿ.",
                        "ಮಾದರಿ ಸೂಚನೆ — ಪೂರ್ವ ಸಮುದಾಯ ಭವನ ಆಶ್ರಯವು ಉತ್ತರದಲ್ಲಿ ತೆರೆದಿದೆ.",
                        "ಸೂಚನೆ — ನಿಜವಾದ ಬಳಕೆಗೆ ಅಧಿಕೃತ ಸ್ಥಳೀಯ ಸೂಚನೆಗಳನ್ನು ಸೇರಿಸಿ.",
                    ),
                ),
            ),
            EmergencyAlert(
                id = "demo-alert-north-cleared",
                hazardType = AlertHazardType.ALL_CLEAR_UPDATE,
                severity = AlertSeverity.LOW,
                trustTier = AlertTrustTier.FICTIONAL_DEMO,
                lifecycleStatus = AlertLifecycleStatus.EXPIRED,
                areaId = "area-high-ground-north",
                mapFocusPoint = GeoCoordinate(15.3765, 75.1155, 0.18f, 0.21f),
                issuedAtEpochMs = nowMs - 240 * min,
                updatedAtEpochMs = nowMs - 110 * min,
                expiresAtEpochMs = nowMs - 40 * min,
                issuedLabel = "6:40 AM",
                updatedLabel = "8:50 AM",
                expiresLabel = "10:00 AM (Ended)",
                sourceNameEn = "ResQ Practice Desk (Fictional Demo)",
                sourceNameKn = "ResQ ಅಭ್ಯಾಸ ಕೇಂದ್ರ (ಮಾದರಿ ಮಾಹಿತಿ)",
                verificationNoteEn = "EXPIRED DEMO ALERT — Kept below active alerts for reference only.",
                verificationNoteKn = "ಅವಧಿ ಮುಗಿದ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ — ಉಲ್ಲೇಖಕ್ಕಾಗಿ ಮಾತ್ರ ಇಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.",
                linkedPlaceId = "safe-high-ground",
                linkedShelterId = "shelter-north-relief",
                copyEn = LocalizedAlertCopy(
                    title = "Morning wind advisory ended in High Ground North",
                    plainSummary = "This earlier sample morning wind advisory has ended. High Ground Park and North Ring Rd remain clear in this demo scenario.",
                    spokenScript = "Expired demo alert for reference only. Morning wind advisory in High Ground North has ended.",
                    areaLandmarkNote = "North Ring Rd & High Ground Park",
                    placeholderSteps = listOf(
                        "DEMO NOTE — Expired alerts stay clearly marked so older warnings are never confused with active hazards.",
                    ),
                ),
                copyKn = LocalizedAlertCopy(
                    title = "ಎತ್ತರದ ಉತ್ತರ ಪ್ರದೇಶದ ಬೆಳಗಿನ ಗಾಳಿ ಎಚ್ಚರಿಕೆ ಮುಗಿದಿದೆ",
                    plainSummary = "ಈ ಹಿಂದಿನ ಬೆಳಗಿನ ಗಾಳಿ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ ಮುಗಿದಿದೆ. ಹೈ ಗ್ರೌಂಡ್ ಪಾರ್ಕ್ ಮತ್ತು ಉತ್ತರ ರಿಂಗ್ ರಸ್ತೆ ಈಗ ಸ್ಪಷ್ಟವಾಗಿವೆ.",
                    spokenScript = "ಅವಧಿ ಮುಗಿದ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ. ಎತ್ತರದ ಉತ್ತರ ಪ್ರದೇಶದ ಬೆಳಗಿನ ಗಾಳಿ ಎಚ್ಚರಿಕೆ ಮುಗಿದಿದೆ.",
                    areaLandmarkNote = "ಉತ್ತರ ರಿಂಗ್ ರಸ್ತೆ ಮತ್ತು ಹೈ ಗ್ರೌಂಡ್ ಪಾರ್ಕ್",
                    placeholderSteps = listOf(
                        "ಮಾದರಿ ಸೂಚನೆ — ಹಳೆಯ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳಿಂದ ಸ್ಪಷ್ಟವಾಗಿ ಬೇರ್ಪಡಿಸಲಾಗುತ್ತದೆ.",
                    ),
                ),
            ),
        )
    }

    fun createSimulatedIncomingDemoAlert(
        area: VillagePanchayatArea,
        nowMs: Long = System.currentTimeMillis(),
    ): EmergencyAlert {
        val formatter = SimpleDateFormat("h:mm a", Locale.US)
        val timeLabel = formatter.format(Date(nowMs))
        val expiresLabel = formatter.format(Date(nowMs + 180L * 60_000L))
        return EmergencyAlert(
            id = "demo-alert-sim-$nowMs",
            hazardType = AlertHazardType.RISING_WATER,
            severity = AlertSeverity.HIGH,
            trustTier = AlertTrustTier.FICTIONAL_DEMO,
            lifecycleStatus = AlertLifecycleStatus.ACTIVE,
            areaId = area.id,
            mapFocusPoint = area.center,
            issuedAtEpochMs = nowMs,
            updatedAtEpochMs = nowMs,
            expiresAtEpochMs = nowMs + 180L * 60_000L,
            issuedLabel = timeLabel,
            updatedLabel = timeLabel,
            expiresLabel = expiresLabel,
            sourceNameEn = "ResQ Practice Desk (Simulated Incoming Demo)",
            sourceNameKn = "ResQ ಅಭ್ಯಾಸ ಕೇಂದ್ರ (ಹೊಸ ಪ್ರದರ್ಶನ)",
            verificationNoteEn = "SIMULATED DEMO ALERT — Created by your test control for practice. Not a live emergency broadcast.",
            verificationNoteKn = "ಅಭ್ಯಾಸಕ್ಕಾಗಿ ರಚಿಸಲಾದ ಹೊಸ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ — ಇದು ನಿಜವಾದ ತುರ್ತು ಪ್ರಸಾರ ಅಲ್ಲ.",
            linkedShelterId = "shelter-north-relief",
            copyEn = LocalizedAlertCopy(
                title = "Test flood watch in ${area.nameEn}",
                plainSummary = "Simulated demo alert for ${area.nameEn}. Open the map to inspect nearby open shelters and safe routes.",
                spokenScript = "New simulated demo alert. High risk. Test flood watch in ${area.nameEn}. Practice alert only.",
                areaLandmarkNote = area.descriptionEn,
                placeholderSteps = listOf(
                    "DEMO REMINDER — Helps test unread counters and map focus.",
                    "PLACEHOLDER — Real public warnings require authorized government or telecom partnerships.",
                ),
            ),
            copyKn = LocalizedAlertCopy(
                title = "${area.nameKn} ಪ್ರದೇಶದಲ್ಲಿ ಪ್ರದರ್ಶನ ಪ್ರವಾಹ ಎಚ್ಚರಿಕೆ",
                plainSummary = "${area.nameKn} ಪ್ರದೇಶಕ್ಕಾಗಿ ಹೊಸ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ. ನಕ್ಷೆಯಲ್ಲಿ ಹತ್ತಿರದ ತೆರೆದ ಆಶ್ರಯಗಳನ್ನು ನೋಡಿ.",
                spokenScript = "ಹೊಸ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ. ಹೆಚ್ಚಿನ ಅಪಾಯ. ${area.nameKn} ಪ್ರದೇಶದಲ್ಲಿ ಅಭ್ಯಾಸ ಪ್ರವಾಹ ಎಚ್ಚರಿಕೆ.",
                areaLandmarkNote = area.descriptionKn,
                placeholderSteps = listOf(
                    "ಮಾದರಿ ಸೂಚನೆ — ಹೊಸ ಎಚ್ಚರಿಕೆ ಮತ್ತು ನಕ್ಷೆ ಜಂಪ್ ಪರೀಕ್ಷಿಸಲು ಬಳಸಲಾಗಿದೆ.",
                    "ಸೂಚನೆ — ನೇರ ಸಾರ್ವಜನಿಕ ಎಚ್ಚರಿಕೆಗಳಿಗೆ ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಪಾಲುದಾರಿಕೆ ಅಗತ್ಯವಿದೆ.",
                ),
            ),
        )
    }
}

/**
 * Pure JVM-testable alert sorting, filtering, nearest Village/Panchayat matching,
 * 30-minute staleness evaluation, and spoken script logic.
 */
object AlertLogic {
    const val ALERTS_STALE_THRESHOLD_MINUTES: Long = 30L

    private fun severityRank(severity: AlertSeverity): Int = when (severity) {
        AlertSeverity.HIGH -> 0
        AlertSeverity.MEDIUM -> 1
        AlertSeverity.LOW -> 2
    }

    fun sortAlerts(alerts: List<EmergencyAlert>): List<EmergencyAlert> =
        alerts.sortedWith(
            compareBy<EmergencyAlert>(
                { if (it.lifecycleStatus == AlertLifecycleStatus.EXPIRED) 1 else 0 },
                { severityRank(it.severity) },
                { -it.updatedAtEpochMs },
            )
        )

    fun filterAlerts(
        alerts: List<EmergencyAlert>,
        filterMode: AlertFilterMode,
        monitoredAreaIds: Set<String>,
    ): List<EmergencyAlert> {
        val filtered = alerts.filter { alert ->
            when (filterMode) {
                AlertFilterMode.ALL -> true
                AlertFilterMode.MY_AREA -> monitoredAreaIds.isEmpty() || alert.areaId in monitoredAreaIds
                AlertFilterMode.HIGH_RISK -> alert.severity == AlertSeverity.HIGH && alert.lifecycleStatus != AlertLifecycleStatus.EXPIRED
                AlertFilterMode.ACTIVE_ONLY -> alert.lifecycleStatus != AlertLifecycleStatus.EXPIRED
            }
        }
        return sortAlerts(filtered)
    }

    fun countUnreadActiveAlerts(alerts: List<EmergencyAlert>, readIds: Set<String>): Int =
        alerts.count { it.lifecycleStatus != AlertLifecycleStatus.EXPIRED && it.id !in readIds }

    fun findNearestVillageArea(
        lat: Double,
        lng: Double,
        areas: List<VillagePanchayatArea>,
    ): VillagePanchayatArea? = areas.minByOrNull { area ->
        val dLat = area.center.lat - lat
        val dLng = area.center.lng - lng
        dLat * dLat + dLng * dLng
    }

    fun evaluateAlertFreshness(
        lastCheckedEpochMs: Long,
        nowEpochMs: Long = System.currentTimeMillis(),
        thresholdMinutes: Long = ALERTS_STALE_THRESHOLD_MINUTES,
    ): AlertFreshness {
        val diffMs = (nowEpochMs - lastCheckedEpochMs).coerceAtLeast(0L)
        val ageMinutes = diffMs / 60_000L
        val isStale = ageMinutes >= thresholdMinutes
        val formatted = SimpleDateFormat("h:mm a", Locale.US).format(Date(lastCheckedEpochMs))
        val relativeLabel = when {
            ageMinutes < 1L -> "Checked just now"
            ageMinutes < 60L -> "Checked $ageMinutes min ago"
            else -> {
                val hrs = ageMinutes / 60L
                val rem = ageMinutes % 60L
                if (rem == 0L) "Checked ${hrs}h ago" else "Checked ${hrs}h ${rem}m ago"
            }
        }
        return AlertFreshness(
            isStale = isStale,
            ageMinutes = ageMinutes,
            formattedTimestamp = formatted,
            relativeAgeLabel = relativeLabel,
            warningMessageEn = if (isStale) {
                "Saved alerts are from $formatted ($relativeLabel) and may be out of date. Refresh when internet returns."
            } else {
                null
            },
            warningMessageKn = if (isStale) {
                "ಉಳಿಸಿದ ಎಚ್ಚರಿಕೆಗಳು $formatted ರ ಸಮಯದವು ಮತ್ತು ಹಳೆಯದಾಗಿರಬಹುದು. ಇಂಟರ್ನೆಟ್ ಬಂದಾಗ ನವೀಕರಿಸಿ."
            } else {
                null
            },
        )
    }
}

/**
 * Device-local SharedPreferences cache for Emergency Alerts state & Village/Panchayat selection.
 */
class OfflineAlertCache(context: Context) {
    private val prefs = context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun saveReadAlertIds(readIds: Set<String>, lastCheckedEpochMs: Long) {
        val obj = JSONObject().apply {
            put("lastCheckedEpochMs", lastCheckedEpochMs)
            put("readIds", JSONArray(readIds.toList()))
        }
        prefs.edit().putString(KEY_ALERT_META, obj.toString()).apply()
    }

    fun loadAlertMeta(): Pair<Set<String>, Long>? {
        val raw = prefs.getString(KEY_ALERT_META, null) ?: return null
        return try {
            val obj = JSONObject(raw)
            val checked = obj.optLong("lastCheckedEpochMs", System.currentTimeMillis())
            val arr = obj.optJSONArray("readIds")
            val readSet = buildSet {
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        add(arr.optString(i))
                    }
                }
            }
            readSet to checked
        } catch (_: Exception) {
            null
        }
    }

    fun saveAreaSelection(selection: AlertAreaSelection) {
        val obj = JSONObject().apply {
            put("primaryAreaId", selection.primaryAreaId)
            put("watchedAreaIds", JSONArray(selection.watchedAreaIds))
            put("isGpsSelected", selection.isGpsSelected)
            put("savedAtEpochMs", selection.savedAtEpochMs)
        }
        prefs.edit().putString(KEY_AREA_SELECTION, obj.toString()).apply()
    }

    fun loadAreaSelection(defaultAreaId: String): AlertAreaSelection {
        val raw = prefs.getString(KEY_AREA_SELECTION, null)
            ?: return AlertAreaSelection(primaryAreaId = defaultAreaId)
        return try {
            val obj = JSONObject(raw)
            val primary = obj.optString("primaryAreaId", defaultAreaId).ifBlank { defaultAreaId }
            val arr = obj.optJSONArray("watchedAreaIds")
            val watched = buildList {
                if (arr != null) {
                    for (i in 0 until arr.length()) {
                        val id = arr.optString(i)
                        if (id.isNotBlank() && id != primary) add(id)
                    }
                }
            }.take(2)
            AlertAreaSelection(
                primaryAreaId = primary,
                watchedAreaIds = watched,
                isGpsSelected = obj.optBoolean("isGpsSelected", false),
                savedAtEpochMs = obj.optLong("savedAtEpochMs", System.currentTimeMillis()),
            )
        } catch (_: Exception) {
            AlertAreaSelection(primaryAreaId = defaultAreaId)
        }
    }

    companion object {
        private const val PREFS_NAME = "resq_offline_alerts_v1"
        private const val KEY_ALERT_META = "alerts_meta_json"
        private const val KEY_AREA_SELECTION = "village_area_selection_json"
    }
}
