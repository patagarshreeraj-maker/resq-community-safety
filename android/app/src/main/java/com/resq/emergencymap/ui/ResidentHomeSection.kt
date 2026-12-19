package com.resq.emergencymap.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assignment
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.Directions
import androidx.compose.material.icons.filled.Explore
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.ReportProblem
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.resq.emergencymap.data.AlertAreaSelection
import com.resq.emergencymap.data.AlertFreshness
import com.resq.emergencymap.data.AlertSeverity
import com.resq.emergencymap.data.AlertTrustTier
import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.CacheFreshness
import com.resq.emergencymap.data.EmergencyAlert
import com.resq.emergencymap.data.EmergencyPlace
import com.resq.emergencymap.data.HazardConfirmation
import com.resq.emergencymap.data.HomeAlertKind
import com.resq.emergencymap.data.HomeScreenLogic
import com.resq.emergencymap.data.RoadHazardPlace
import com.resq.emergencymap.data.RoadIntersection
import com.resq.emergencymap.data.RoadSegment
import com.resq.emergencymap.data.SafeAreaPlace
import com.resq.emergencymap.data.ShelterPlace
import com.resq.emergencymap.data.ShelterStatus
import com.resq.emergencymap.data.SosLogic
import com.resq.emergencymap.data.SosRequest
import com.resq.emergencymap.data.VillagePanchayatArea
import com.resq.emergencymap.ui.theme.BorderOutline
import com.resq.emergencymap.ui.theme.DangerContainer
import com.resq.emergencymap.ui.theme.DangerOnContainer
import com.resq.emergencymap.ui.theme.DangerRed
import com.resq.emergencymap.ui.theme.NavyPrimary
import com.resq.emergencymap.ui.theme.SafeGreen
import com.resq.emergencymap.ui.theme.SafeGreenBg
import com.resq.emergencymap.ui.theme.TealSecondary
import com.resq.emergencymap.ui.theme.WarningAmberBg
import com.resq.emergencymap.ui.theme.WarningAmberText

@Composable
fun ResidentHomeSection(
    language: AppLanguage,
    areas: List<VillagePanchayatArea>,
    areaSelection: AlertAreaSelection,
    alerts: List<EmergencyAlert>,
    alertFreshness: AlertFreshness,
    shelterFreshness: CacheFreshness,
    isOnline: Boolean,
    locationPermissionDenied: Boolean,
    places: List<EmergencyPlace>,
    intersections: List<RoadIntersection>,
    roads: List<RoadSegment>,
    savedReportsCount: Int,
    activeSos: SosRequest?,
    trustedContactsCount: Int,
    onOpenVillagePicker: () -> Unit,
    onOpenAlertDetails: (EmergencyAlert) -> Unit,
    onOpenAlertOnMap: (EmergencyAlert) -> Unit,
    onOpenAlertsInbox: () -> Unit,
    onRefreshAlerts: () -> Unit,
    onTriggerOneTapSos: () -> Unit,
    onOpenSosScreen: () -> Unit,
    onCall112Click: () -> Unit,
    onOpenEmergencyMap: () -> Unit,
    onOpenReportHazard: () -> Unit,
    onFindSafestShelter: () -> Unit,
    onOpenMyReports: () -> Unit,
    onOpenOfflineDirectory: () -> Unit,
    onOpenResidentProfile: () -> Unit,
) {
    val isKn = language == AppLanguage.KN
    val alertSummary = HomeScreenLogic.selectMostRelevantAlert(
        alerts = alerts,
        areas = areas,
        areaSelection = areaSelection,
    )
    val mapCounts = HomeScreenLogic.summarizeMapPlaces(places)
    val hasStaleData = alertFreshness.isStale || shelterFreshness.isStale
    val isAlertSavedOrOld = !isOnline || alertFreshness.isStale
    val selectedAreaName = alertSummary.primaryArea?.displayName(language)
    val selectedAreaSub = alertSummary.primaryArea?.displayPanchayat(language)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        // 1. Header: ResQ name, Selected Village/Area, Change Area & Plain-Language Status
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, BorderOutline),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = if (isKn) "ResQ · ನಿವಾಸಿ ತುರ್ತು ಸಹಾಯ (ಪ್ರದರ್ಶನ)" else "ResQ · Resident Emergency Support (Demo)",
                    style = MaterialTheme.typography.labelMedium,
                    color = Color(0xFF475569),
                    fontWeight = FontWeight.SemiBold,
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Top,
                ) {
                    Row(
                        modifier = Modifier.weight(1f),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.Top,
                    ) {
                        Icon(
                            imageVector = Icons.Default.LocationOn,
                            contentDescription = null,
                            tint = if (selectedAreaName != null) TealSecondary else WarningAmberText,
                            modifier = Modifier.padding(top = 2.dp),
                        )
                        Column {
                            Text(
                                text = selectedAreaName ?: if (isKn) "ಯಾವುದೇ ಗ್ರಾಮ ಆಯ್ಕೆಯಾಗಿಲ್ಲ" else "No village or area selected",
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                            Text(
                                text = selectedAreaSub ?: if (isKn) {
                                    "ನಿಮ್ಮ ಪ್ರದೇಶದ ಎಚ್ಚರಿಕೆ ನೋಡಲು ಗ್ರಾಮ ಆಯ್ಕೆಮಾಡಿ."
                                } else {
                                    "Choose your village or Gram Panchayat to see alerts for your area."
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFF475569),
                            )
                        }
                    }

                    Spacer(Modifier.width(8.dp))

                    Button(
                        onClick = onOpenVillagePicker,
                        colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.heightIn(min = 48.dp),
                    ) {
                        Icon(Icons.Default.Explore, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = if (selectedAreaName != null) {
                                if (isKn) "ಬದಲಿಸಿ" else "Change area"
                            } else {
                                if (isKn) "ಆಯ್ಕೆಮಾಡಿ" else "Select area"
                            },
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }

                HorizontalDivider(color = Color(0xFFE2E8F0))

                // Plain-language network & location status
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        text = when {
                            !isOnline -> if (isKn) "ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ · ಉಳಿಸಿದ ಮಾಹಿತಿ ತೋರಿಸಲಾಗುತ್ತಿದೆ" else "No internet · Showing saved information"
                            hasStaleData -> if (isKn) "ಉಳಿಸಿದ ಮಾಹಿತಿ ಹಳೆಯದಾಗಿರಬಹುದು" else "Saved information may be out of date"
                            else -> if (isKn) "ಆನ್‌ಲೈನ್ · ಪ್ರದರ್ಶನ ಮಾದರಿ (ಲೈವ್ ಸರ್ವರ್ ಇಲ್ಲ)" else "Online · Demo mode (no live server connected)"
                        },
                        style = MaterialTheme.typography.bodySmall,
                        fontWeight = FontWeight.SemiBold,
                        color = when {
                            !isOnline -> DangerRed
                            hasStaleData -> WarningAmberText
                            else -> Color(0xFF334155)
                        },
                    )
                    Text(
                        text = if (locationPermissionDenied) {
                            if (isKn) "ಸ್ಥಳ ಅನುಮತಿ ಆಫ್ ಇದೆ · ಗ್ರಾಮವನ್ನು ಕೈಯಾರೆ ಆಯ್ಕೆಮಾಡಿ" else "Location permission off · Pick your village manually"
                        } else {
                            if (isKn) "ಸ್ಥಳ ಅನುಮತಿ ಅಗತ್ಯವಿದ್ದಾಗ ಮಾತ್ರ ಕೇಳಲಾಗುತ್ತದೆ · ಕೊನೆಯ ಪರಿಶೀಲನೆ: ${alertFreshness.formattedTimestamp}" else "Location asked only when needed · Last checked ${alertFreshness.formattedTimestamp}"
                        },
                        style = MaterialTheme.typography.labelMedium,
                        color = Color(0xFF475569),
                    )
                }

                // Explicit Location Permission Denied banner
                if (locationPermissionDenied) {
                    Surface(
                        color = WarningAmberBg,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(
                                text = if (isKn) {
                                    "ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ನೀವು ಇನ್ನೂ ಗ್ರಾಮವನ್ನು ಕೈಯಾರೆ ಆಯ್ಕೆಮಾಡಬಹುದು."
                                } else {
                                    "Location permission is off. You can still pick your area manually — ResQ works without GPS."
                                },
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.SemiBold,
                                color = WarningAmberText,
                                modifier = Modifier.weight(1f),
                            )
                            TextButton(onClick = onOpenVillagePicker) {
                                Text(if (isKn) "ಆಯ್ಕೆಮಾಡಿ" else "Pick area", fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }

                // Explicit Offline banner
                if (!isOnline) {
                    Surface(
                        color = DangerContainer,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(Icons.Default.CloudOff, contentDescription = null, tint = DangerRed, modifier = Modifier.size(18.dp))
                            Text(
                                text = if (isKn) {
                                    "ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಇಲ್ಲ. ಉಳಿಸಿದ ಎಚ್ಚರಿಕೆಗಳು ಮತ್ತು ಆಶ್ರಯಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ."
                                } else {
                                    "No internet connection. Showing saved alerts, shelters, and reports on this phone."
                                },
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.SemiBold,
                                color = DangerOnContainer,
                                modifier = Modifier.weight(1f),
                            )
                        }
                    }
                } else if (hasStaleData) {
                    Surface(
                        color = WarningAmberBg,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Row(
                                modifier = Modifier.weight(1f),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Default.Schedule, contentDescription = null, tint = WarningAmberText, modifier = Modifier.size(18.dp))
                                Text(
                                    text = if (isKn) {
                                        "ಉಳಿಸಿದ ಮಾಹಿತಿ ಹಳೆಯದಾಗಿರಬಹುದು (${alertFreshness.formattedTimestamp})."
                                    } else {
                                        "Saved information may be out of date (checked ${alertFreshness.formattedTimestamp})."
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = FontWeight.SemiBold,
                                    color = WarningAmberText,
                                )
                            }
                            TextButton(onClick = onRefreshAlerts) {
                                Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text(if (isKn) "ನವೀಕರಿಸಿ" else "Refresh", fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }

        // Active SOS Banner when an SOS is active
        if (activeSos != null) {
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = DangerContainer),
                border = BorderStroke(2.dp, DangerRed),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Text(
                        text = "${if (isKn) "ಸಕ್ರಿಯ SOS" else "Active SOS"} · ${activeSos.sosCode} · ${SosLogic.getLifecycleLabel(activeSos.status, language)}",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = DangerOnContainer,
                    )
                    Text(
                        text = activeSos.message,
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = DangerOnContainer,
                    )
                    Text(
                        text = if (isKn) {
                            "ಪ್ರದರ್ಶನ — ಯಾವುದೇ ನಿಜವಾದ ಸಂಪರ್ಕಗಳು ಅಥವಾ ಅಧಿಕಾರಿಗಳಿಗೆ ತಿಳಿಸಲಾಗಿಲ್ಲ."
                        } else {
                            "Demo — no real contacts, responders, or authorities were notified."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = DangerOnContainer,
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = onOpenSosScreen,
                            colors = ButtonDefaults.buttonColors(containerColor = DangerRed),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.weight(1f).heightIn(min = 48.dp),
                        ) {
                            Text(if (isKn) "SOS ಸ್ಥಿತಿ ನೋಡಿ" else "Open SOS status", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = onCall112Click,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.heightIn(min = 48.dp),
                        ) {
                            Icon(Icons.Default.Phone, contentDescription = null, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(if (isKn) "112 ಕರೆ" else "Call 112", fontWeight = FontWeight.Bold)
                        }
                    }
                }
            }
        }

        // 2. Emergency Alert Card
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, BorderOutline),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Default.Notifications, contentDescription = null, tint = NavyPrimary)
                        Text(
                            text = if (isKn) "ತುರ್ತು ಎಚ್ಚರಿಕೆ" else "Emergency alert",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )
                    }
                    TextButton(onClick = onOpenAlertsInbox) {
                        Text(
                            text = if (isKn) "ಎಲ್ಲಾ ಎಚ್ಚರಿಕೆಗಳು" else "All alerts",
                            fontWeight = FontWeight.Bold,
                            color = TealSecondary,
                        )
                    }
                }

                when (alertSummary.kind) {
                    HomeAlertKind.NO_AREA -> {
                        Surface(
                            color = Color(0xFFF8FAFC),
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, BorderOutline),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Text(
                                    text = if (isKn) "ಸ್ಥಳೀಯ ಎಚ್ಚರಿಕೆಗಳಿಗಾಗಿ ನಿಮ್ಮ ಪ್ರದೇಶ ಆಯ್ಕೆಮಾಡಿ" else "Choose your area to see local alerts",
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                )
                                Text(
                                    text = if (isKn) {
                                        "ಪ್ರಸ್ತುತ ಯಾವುದೇ ಗ್ರಾಮ ಆಯ್ಕೆಯಾಗಿಲ್ಲ. ಮಾದರಿ ಪ್ರದೇಶಗಳಲ್ಲಿ ${alertSummary.activeCountAllAreas} ಸಕ್ರಿಯ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆಗಳಿವೆ."
                                    } else {
                                        "No village or area is selected yet. There are ${alertSummary.activeCountAllAreas} active demo alerts across sample areas."
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color(0xFF475569),
                                )
                                Button(
                                    onClick = onOpenVillagePicker,
                                    colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.heightIn(min = 48.dp),
                                ) {
                                    Text(if (isKn) "ಪ್ರದೇಶ ಆಯ್ಕೆಮಾಡಿ" else "Choose your area", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }

                    HomeAlertKind.NO_ACTIVE_ALERTS -> {
                        Surface(
                            color = SafeGreenBg,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Row(
                                modifier = Modifier.padding(14.dp),
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                                verticalAlignment = Alignment.Top,
                            ) {
                                Icon(Icons.Default.CheckCircle, contentDescription = null, tint = SafeGreen)
                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Text(
                                        text = if (isKn) "ಈ ಪ್ರದೇಶಕ್ಕೆ ಯಾವುದೇ ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳಿಲ್ಲ" else "No active alerts for this area",
                                        style = MaterialTheme.typography.titleSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = Color(0xFF14532D),
                                    )
                                    Text(
                                        text = "${selectedAreaName ?: ""} · ${if (isKn) "ಕೊನೆಯ ಪರಿಶೀಲನೆ" else "Last checked"} ${alertFreshness.formattedTimestamp} (${alertFreshness.relativeAgeLabel})",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = Color(0xFF166534),
                                    )
                                    if (isAlertSavedOrOld) {
                                        Text(
                                            text = if (!isOnline) {
                                                if (isKn) "ಆಫ್‌ಲೈನ್ ಉಳಿಸಿದ ಮಾಹಿತಿ — ಇಂಟರ್ನೆಟ್ ಬಂದಾಗ ಪರಿಶೀಲಿಸಿ." else "Saved offline — check again when internet returns."
                                            } else {
                                                if (isKn) "ಉಳಿಸಿದ ಮಾಹಿತಿ ಹಳೆಯದಾಗಿರಬಹುದು." else "Saved information may be out of date."
                                            },
                                            style = MaterialTheme.typography.labelSmall,
                                            fontWeight = FontWeight.Bold,
                                            color = WarningAmberText,
                                        )
                                    }
                                }
                            }
                        }
                    }

                    HomeAlertKind.ACTIVE_ALERT -> {
                        val topAlert = alertSummary.topAlert
                        if (topAlert != null) {
                            val copy = topAlert.copyFor(language)
                            val alertArea = areas.firstOrNull { it.id == topAlert.areaId }
                            val trustLabel = when (topAlert.trustTier) {
                                AlertTrustTier.OFFICIAL_PARTNER_ONLY -> if (isKn) "ಅಧಿಕೃತ ಎಚ್ಚರಿಕೆ · ಪಾಲುದಾರರ ಫೀಡ್" else "Official Alert · Partner feed only"
                                AlertTrustTier.VERIFIED_LOCAL_DEMO -> if (isKn) "ಪರಿಶೀಲಿಸಿದ ಸ್ಥಳೀಯ ವರದಿ · ಪ್ರದರ್ಶನ" else "Verified local update · Demo preview"
                                AlertTrustTier.UNVERIFIED_LOCAL_DEMO -> if (isKn) "ದೃಢೀಕರಿಸದ ವರದಿ · ಪ್ರದರ್ಶನ" else "Unverified report · Demo"
                                AlertTrustTier.FICTIONAL_DEMO -> if (isKn) "ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ · ಅಭ್ಯಾಸಕ್ಕೆ ಮಾತ್ರ" else "Demo alert · Practice only"
                            }
                            Surface(
                                color = if (topAlert.severity == AlertSeverity.HIGH) Color(0xFFFFFBFB) else Color(0xFFF8FAFC),
                                shape = RoundedCornerShape(12.dp),
                                border = BorderStroke(
                                    1.dp,
                                    if (topAlert.severity == AlertSeverity.HIGH) Color(0xFFFCA5A5) else BorderOutline,
                                ),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { onOpenAlertDetails(topAlert) },
                            ) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    Text(
                                        text = buildString {
                                            append(trustLabel)
                                            if (isAlertSavedOrOld) {
                                                append(" · ")
                                                append(if (!isOnline) "Saved offline" else "May be out of date")
                                            }
                                        },
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = if (isAlertSavedOrOld) DangerRed else WarningAmberText,
                                    )
                                    Text(
                                        text = copy.title,
                                        style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = NavyPrimary,
                                    )
                                    Text(
                                        text = copy.plainSummary,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = Color(0xFF334155),
                                    )
                                    HorizontalDivider(color = Color(0xFFE2E8F0))
                                    Text(
                                        text = "${if (isKn) "ಪ್ರದೇಶ" else "Affected area"}: ${alertArea?.displayName(language) ?: copy.areaLandmarkNote}",
                                        style = MaterialTheme.typography.bodySmall,
                                        fontWeight = FontWeight.SemiBold,
                                        color = NavyPrimary,
                                    )
                                    Text(
                                        text = "${if (isKn) "ಮೂಲ" else "Source"}: ${topAlert.sourceName(language)} · ${if (isKn) "ನವೀಕರಿಸಲಾಗಿದೆ" else "Updated"} ${topAlert.updatedLabel}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = Color(0xFF475569),
                                    )
                                    copy.placeholderSteps.firstOrNull()?.let { step ->
                                        Text(
                                            text = step,
                                            style = MaterialTheme.typography.bodySmall,
                                            fontWeight = FontWeight.Medium,
                                            color = Color(0xFF14212E),
                                        )
                                    }
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Button(
                                    onClick = { onOpenAlertOnMap(topAlert) },
                                    colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f).heightIn(min = 48.dp),
                                ) {
                                    Icon(Icons.Default.Map, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text(if (isKn) "ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ" else "View area on map", fontWeight = FontWeight.Bold)
                                }
                                OutlinedButton(
                                    onClick = { onOpenAlertDetails(topAlert) },
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.heightIn(min = 48.dp),
                                ) {
                                    Text(if (isKn) "ವಿವರಗಳು" else "Details", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
        }

        // 3 & 4. Prominent SOS Action & Distinct Call 112 Action
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, BorderOutline),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = if (isKn) "ತುರ್ತು ಸಹಾಯ ಬೇಕೇ?" else "Need emergency help right now?",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Button(
                        onClick = if (activeSos != null) onOpenSosScreen else onTriggerOneTapSos,
                        colors = ButtonDefaults.buttonColors(containerColor = DangerRed),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f).heightIn(min = 56.dp),
                    ) {
                        Icon(Icons.Default.Warning, contentDescription = null, modifier = Modifier.size(22.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = if (activeSos != null) {
                                if (isKn) "ಸಕ್ರಿಯ SOS" else "Active SOS"
                            } else {
                                if (isKn) "ತುರ್ತು SOS" else "Emergency SOS"
                            },
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                    OutlinedButton(
                        onClick = onCall112Click,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(2.dp, DangerRed),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = DangerContainer,
                            contentColor = DangerOnContainer,
                        ),
                        modifier = Modifier.heightIn(min = 56.dp),
                    ) {
                        Icon(Icons.Default.Phone, contentDescription = null, modifier = Modifier.size(20.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = if (isKn) "112 ಕರೆ" else "Call 112",
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                }
                Text(
                    text = if (isKn) {
                        "ಪ್ರದರ್ಶನ ಸೂಚನೆ: ಯಾವುದೇ SOS ಸರ್ವರ್ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ. Call 112 ಫೋನ್ ಡಯಲರ್ ತೆರೆಯುತ್ತದೆ ಮತ್ತು ನೀವೇ ಕರೆಯನ್ನು ದೃಢೀಕರಿಸುತ್ತೀರಿ."
                    } else {
                        "Demo notice: No live SOS server is connected yet. Call 112 opens your phone dialer (ACTION_DIAL) so you confirm the call yourself."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = Color(0xFF475569),
                )
            }
        }

        // 5. Emergency Map Preview Card (Compact schematic preview using existing sample roads & places)
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, BorderOutline),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (isKn) "ತುರ್ತು ನಕ್ಷೆ" else "Emergency Map",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = NavyPrimary,
                    )
                    Text(
                        text = if (isKn) "ಪ್ರದರ್ಶನ ಮಾದರಿ" else "Demo map",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.SemiBold,
                        color = WarningAmberText,
                    )
                }
                Text(
                    text = if (isKn) {
                        "${mapCounts.openShelters} ತೆರೆದ ಆಶ್ರಯಗಳು · ${mapCounts.confirmedHazards + mapCounts.unconfirmedHazards} ಅಪಾಯದ ಗುರುತುಗಳು · ${mapCounts.safeGrounds} ಸುರಕ್ಷಿತ ಸ್ಥಳಗಳು (ಮಾದರಿ ಮಾಹಿತಿ)"
                    } else {
                        "${mapCounts.openShelters} open shelters · ${mapCounts.confirmedHazards + mapCounts.unconfirmedHazards} hazard markers · ${mapCounts.safeGrounds} safe grounds (sample data)"
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = Color(0xFF475569),
                )

                // Compact read-only preview of existing sample neighborhood map
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(170.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .background(Color(0xFFEEF2F5))
                        .border(1.dp, BorderOutline, RoundedCornerShape(12.dp))
                        .clickable { onOpenEmergencyMap() },
                ) {
                    val nodeById = intersections.associateBy { it.id }
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        roads.forEach { seg ->
                            val from = nodeById[seg.fromNodeId]?.coordinate ?: return@forEach
                            val to = nodeById[seg.toNodeId]?.coordinate ?: return@forEach
                            drawLine(
                                color = if (seg.hazardId != null) Color(0xFFFCA5A5) else Color.White,
                                start = Offset(from.schematicX * size.width, from.schematicY * size.height),
                                end = Offset(to.schematicX * size.width, to.schematicY * size.height),
                                strokeWidth = if (seg.isArterial) 10f else 6f,
                                cap = StrokeCap.Round,
                            )
                        }
                        places.forEach { place ->
                            val center = Offset(
                                place.coordinate.schematicX * size.width,
                                place.coordinate.schematicY * size.height,
                            )
                            val pinColor = when (place) {
                                is ShelterPlace -> if (place.status == ShelterStatus.OPEN && place.availableBeds > 0) TealSecondary else Color(0xFF64748B)
                                is RoadHazardPlace -> if (place.confirmation == HazardConfirmation.CONFIRMED) DangerRed else WarningAmberText
                                is SafeAreaPlace -> SafeGreen
                            }
                            drawCircle(color = Color.White, radius = 12f, center = center)
                            drawCircle(color = pinColor, radius = 8f, center = center)
                        }
                    }

                    Surface(
                        color = Color.White.copy(alpha = 0.94f),
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier
                            .align(Alignment.BottomStart)
                            .padding(8.dp),
                    ) {
                        Text(
                            text = if (isKn) "ಮಾದರಿ ನಕ್ಷೆ · ನೇರ ಮಾಹಿತಿ ಅಲ್ಲ" else "Sample practice map · Not live data",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.SemiBold,
                            color = NavyPrimary,
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                        )
                    }
                }

                Button(
                    onClick = onOpenEmergencyMap,
                    colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp),
                ) {
                    Icon(Icons.Default.Map, contentDescription = null, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = if (isKn) "ತುರ್ತು ನಕ್ಷೆ ತೆರೆಯಿರಿ" else "Open Emergency Map",
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }

        // 6. Quick Actions: Report a hazard, Find a shelter, My reports
        Card(
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
            border = BorderStroke(1.dp, BorderOutline),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = if (isKn) "ತ್ವರಿತ ಕ್ರಮಗಳು" else "Quick actions",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )

                OutlinedButton(
                    onClick = onOpenReportHazard,
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = WarningAmberBg,
                        contentColor = WarningAmberText,
                    ),
                    modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp),
                ) {
                    Icon(Icons.Default.ReportProblem, contentDescription = null, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = if (isKn) "ಅಪಾಯ ವರದಿ ಮಾಡಿ (ಪ್ರದರ್ಶನ)" else "Report a hazard (Saved locally · Demo)",
                        fontWeight = FontWeight.Bold,
                    )
                }

                OutlinedButton(
                    onClick = onFindSafestShelter,
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = SafeGreenBg,
                        contentColor = Color(0xFF065F46),
                    ),
                    modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp),
                ) {
                    Icon(Icons.Default.Directions, contentDescription = null, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = if (isKn) "ಆಶ್ರಯ ಹುಡುಕಿ (${mapCounts.openShelters} ತೆರೆದಿವೆ)" else "Find a shelter (${mapCounts.openShelters} open demo shelters)",
                        fontWeight = FontWeight.Bold,
                    )
                }

                OutlinedButton(
                    onClick = onOpenMyReports,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp),
                ) {
                    Icon(Icons.Default.Assignment, contentDescription = null, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = if (isKn) {
                            "ನನ್ನ ವರದಿಗಳು ($savedReportsCount)"
                        } else {
                            "My reports ($savedReportsCount saved on this phone)"
                        },
                        fontWeight = FontWeight.Bold,
                        color = NavyPrimary,
                    )
                }

                HorizontalDivider(color = Color(0xFFE2E8F0))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OutlinedButton(
                        onClick = onOpenResidentProfile,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f).heightIn(min = 48.dp),
                    ) {
                        Icon(Icons.Default.Person, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = if (isKn) "ಪ್ರೊಫೈಲ್ ($trustedContactsCount)" else "Profile ($trustedContactsCount SOS)",
                            fontWeight = FontWeight.Bold,
                        )
                    }
                    OutlinedButton(
                        onClick = onOpenOfflineDirectory,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.heightIn(min = 48.dp),
                    ) {
                        Text(if (isKn) "ಉಳಿಸಿದ ಮಾಹಿತಿ" else "Saved & Help", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        Spacer(Modifier.height(8.dp))
    }
}
