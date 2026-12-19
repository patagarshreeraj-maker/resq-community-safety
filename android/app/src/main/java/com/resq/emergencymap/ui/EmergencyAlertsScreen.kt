package com.resq.emergencymap.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Navigation
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.VolumeOff
import androidx.compose.material.icons.filled.VolumeUp
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material.icons.filled.Replay
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.resq.emergencymap.data.AlertAreaSelection
import com.resq.emergencymap.data.AlertFilterMode
import com.resq.emergencymap.data.AlertFreshness
import com.resq.emergencymap.data.AlertLifecycleStatus
import com.resq.emergencymap.data.AlertSeverity
import com.resq.emergencymap.data.AlertTrustTier
import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.EmergencyAlert
import com.resq.emergencymap.data.VillagePanchayatArea
import com.resq.emergencymap.ui.theme.BorderOutline
import com.resq.emergencymap.ui.theme.CobaltInfo
import com.resq.emergencymap.ui.theme.DangerContainer
import com.resq.emergencymap.ui.theme.DangerOnContainer
import com.resq.emergencymap.ui.theme.DangerRed
import com.resq.emergencymap.ui.theme.EmeraldSoft
import com.resq.emergencymap.ui.theme.InkMuted
import com.resq.emergencymap.ui.theme.InkPrimary
import com.resq.emergencymap.ui.theme.NavyPrimary
import com.resq.emergencymap.ui.theme.SafeGreen
import com.resq.emergencymap.ui.theme.SafeGreenBg
import com.resq.emergencymap.ui.theme.SurfaceCanvas
import com.resq.emergencymap.ui.theme.TealSecondary
import com.resq.emergencymap.ui.theme.WarningAmberBg
import com.resq.emergencymap.ui.theme.WarningAmberText

@Composable
fun EmergencyAlertsSection(
    language: AppLanguage,
    alerts: List<EmergencyAlert>,
    readAlertIds: Set<String>,
    selectedAlert: EmergencyAlert?,
    areas: List<VillagePanchayatArea>,
    areaSelection: AlertAreaSelection,
    filterMode: AlertFilterMode,
    freshness: AlertFreshness,
    isOnline: Boolean,
    isVoiceMuted: Boolean,
    isKannadaVoiceAvailable: Boolean,
    simulateOffline: Boolean,
    simulateStale: Boolean,
    onSelectFilter: (AlertFilterMode) -> Unit,
    onOpenVillagePicker: () -> Unit,
    onSelectAlert: (EmergencyAlert) -> Unit,
    onBackFromDetail: () -> Unit,
    onSpeakAlert: (EmergencyAlert) -> Unit,
    onStopSpeaking: () -> Unit,
    onToggleMute: () -> Unit,
    onRefreshAlerts: () -> Unit,
    onSimulateIncomingAlert: () -> Unit,
    onSimulateExpireTopAlert: () -> Unit,
    onToggleSimulateOffline: () -> Unit,
    onToggleSimulateStale: () -> Unit,
    onResetDemoAlerts: () -> Unit,
    onViewAffectedAreaOnMap: (EmergencyAlert) -> Unit,
) {
    val areaById = areas.associateBy { it.id }

    if (selectedAlert != null) {
        AlertDetailView(
            alert = selectedAlert,
            area = areaById[selectedAlert.areaId],
            language = language,
            isVoiceMuted = isVoiceMuted,
            isKannadaVoiceAvailable = isKannadaVoiceAvailable,
            onBack = onBackFromDetail,
            onSpeak = { onSpeakAlert(selectedAlert) },
            onStopSpeaking = onStopSpeaking,
            onToggleMute = onToggleMute,
            onViewOnMap = { onViewAffectedAreaOnMap(selectedAlert) },
        )
        return
    }

    val primaryArea = areaById[areaSelection.primaryAreaId]
    val watchedNames = areaSelection.watchedAreaIds.mapNotNull { areaById[it]?.displayName(language) }
    var showTrustGuide by remember { mutableStateOf(false) }
    var showDemoControls by remember { mutableStateOf(false) }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceCanvas),
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Village / Gram Panchayat Selector Card
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(16.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (language == AppLanguage.KN) "ನಿಮ್ಮ ಗ್ರಾಮ / ಪಂಚಾಯತ್" else "Your Village / Gram Panchayat",
                                style = MaterialTheme.typography.labelMedium,
                                color = InkMuted,
                            )
                            Text(
                                text = primaryArea?.displayName(language) ?: areaSelection.primaryAreaId,
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                            if (watchedNames.isNotEmpty()) {
                                Text(
                                    text = (if (language == AppLanguage.KN) "ಕುಟುಂಬ ವೀಕ್ಷಣೆ: " else "Also watching: ") +
                                        watchedNames.joinToString(", "),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = InkMuted,
                                )
                            }
                        }
                        Button(
                            onClick = onOpenVillagePicker,
                            colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                            modifier = Modifier.heightIn(min = 44.dp),
                        ) {
                            Text(if (language == AppLanguage.KN) "ಬದಲಿಸಿ" else "Change Area")
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = if (language == AppLanguage.KN) {
                                "ಕೊನೆಯ ಪರಿಶೀಲನೆ: ${freshness.formattedTimestamp}"
                            } else {
                                "Last checked: ${freshness.formattedTimestamp} · ${freshness.relativeAgeLabel}"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = InkMuted,
                        )
                        TextButton(onClick = onRefreshAlerts, enabled = isOnline) {
                            Icon(Icons.Default.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text(if (language == AppLanguage.KN) "ನವೀಕರಿಸಿ" else "Refresh")
                        }
                    }
                }
            }
        }

        // Honest Offline / Stale Warnings
        if (!isOnline) {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(DangerContainer, RoundedCornerShape(14.dp))
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Icon(Icons.Default.CloudOff, contentDescription = null, tint = DangerRed)
                    Text(
                        text = if (language == AppLanguage.KN) {
                            "ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ — ಉಳಿಸಿದ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಮಾತ್ರ ಓದಬಹುದು. ಹೊಸ ಎಚ್ಚರಿಕೆಗಳು ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ ಬರುವುದಿಲ್ಲ."
                        } else {
                            "You are offline — showing saved alerts from ${freshness.formattedTimestamp}. New emergency alerts cannot arrive without internet."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        fontWeight = FontWeight.SemiBold,
                        color = DangerOnContainer,
                    )
                }
            }
        }

        if (freshness.isStale) {
            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(WarningAmberBg, RoundedCornerShape(14.dp))
                        .padding(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Icon(Icons.Default.Schedule, contentDescription = null, tint = WarningAmberText)
                    Text(
                        text = (if (language == AppLanguage.KN) freshness.warningMessageKn else freshness.warningMessageEn).orEmpty(),
                        style = MaterialTheme.typography.bodySmall,
                        fontWeight = FontWeight.SemiBold,
                        color = WarningAmberText,
                    )
                }
            }
        }

        // Filter Chips
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                listOf(
                    AlertFilterMode.ALL to (if (language == AppLanguage.KN) "ಎಲ್ಲಾ" else "All"),
                    AlertFilterMode.MY_AREA to (if (language == AppLanguage.KN) "ನನ್ನ ಪ್ರದೇಶ" else "My Area"),
                    AlertFilterMode.HIGH_RISK to (if (language == AppLanguage.KN) "ಹೆಚ್ಚಿನ ಅಪಾಯ" else "High Risk"),
                    AlertFilterMode.ACTIVE_ONLY to (if (language == AppLanguage.KN) "ಸಕ್ರಿಯ" else "Active"),
                ).forEach { (mode, label) ->
                    FilterChip(
                        selected = filterMode == mode,
                        onClick = { onSelectFilter(mode) },
                        label = { Text(label) },
                    )
                }
            }
        }

        if (alerts.isEmpty()) {
            item {
                Card(
                    colors = CardDefaults.cardColors(containerColor = SafeGreenBg),
                    shape = RoundedCornerShape(16.dp),
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(Icons.Default.Shield, contentDescription = null, tint = SafeGreen, modifier = Modifier.size(32.dp))
                        Text(
                            text = if (language == AppLanguage.KN) "ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳಿಲ್ಲ" else "No matching alerts right now",
                            fontWeight = FontWeight.Bold,
                            color = SafeGreen,
                        )
                    }
                }
            }
        } else {
            items(alerts, key = { it.id }) { alert ->
                val copy = alert.copyFor(language)
                val isExpired = alert.lifecycleStatus == AlertLifecycleStatus.EXPIRED
                val isUnread = !isExpired && alert.id !in readAlertIds
                val areaName = areaById[alert.areaId]?.displayName(language) ?: alert.areaId

                Card(
                    colors = CardDefaults.cardColors(
                        containerColor = if (isExpired) Color(0xFFF8FAFC) else Color.White,
                    ),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, if (isUnread) NavyPrimary.copy(alpha = 0.35f) else BorderOutline, RoundedCornerShape(16.dp))
                        .clickable { onSelectAlert(alert) },
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(
                                text = "${severityLabel(alert.severity, isExpired, language)} · ${trustTierShortLabel(alert.trustTier, language)}",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.Bold,
                                color = if (isExpired) InkMuted else if (alert.severity == AlertSeverity.HIGH) DangerRed else WarningAmberText,
                            )
                            if (isUnread) {
                                Text(
                                    text = if (language == AppLanguage.KN) "ಹೊಸದು" else "Unread",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = CobaltInfo,
                                )
                            }
                        }

                        Text(
                            text = copy.title,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = InkPrimary,
                        )
                        Text(
                            text = copy.plainSummary,
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkMuted,
                        )
                        Text(
                            text = "$areaName · Updated ${alert.updatedLabel} · Until ${alert.expiresLabel}",
                            style = MaterialTheme.typography.labelSmall,
                            color = InkMuted,
                        )

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            OutlinedButton(
                                onClick = { onSpeakAlert(alert) },
                                modifier = Modifier.heightIn(min = 44.dp),
                            ) {
                                Icon(Icons.Default.VolumeUp, contentDescription = null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(6.dp))
                                Text(if (language == AppLanguage.KN) "ಕೇಳಿ" else "Listen")
                            }
                            TextButton(
                                onClick = { onSelectAlert(alert) },
                                modifier = Modifier.heightIn(min = 44.dp),
                            ) {
                                Text(
                                    text = if (language == AppLanguage.KN) "ವಿವರ ಮತ್ತು ನಕ್ಷೆ" else "Details & Map",
                                    fontWeight = FontWeight.Bold,
                                    color = TealSecondary,
                                )
                            }
                        }
                    }
                }
            }
        }

        // How Alert Labels Work & Demo Scope (Expandable Guide)
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(14.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    TextButton(
                        onClick = { showTrustGuide = !showTrustGuide },
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = if (language == AppLanguage.KN) {
                                "ಎಚ್ಚರಿಕೆ ಲೇಬಲ್‌ಗಳು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತವೆ (${if (showTrustGuide) "ಮುಚ್ಚಿ" else "ತೆರೆಯಿರಿ"})"
                            } else {
                                "How alert labels work & demo scope (${if (showTrustGuide) "Hide" else "Show"})"
                            },
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )
                    }
                    if (showTrustGuide) {
                        Text(
                            text = "• Demo Alert: Fictional practice alerts built into ResQ.\n" +
                                "• Official Alert (Partner Only): Reserved for authorized government/NDMA/SDMA feeds — never faked.\n" +
                                "• Verified Local Report: Demo preview of a coordinator-checked report.\n" +
                                "• Unverified Report: Resident note not yet confirmed — do not panic or forward.",
                            style = MaterialTheme.typography.bodySmall,
                            color = InkMuted,
                        )
                    }
                }
            }
        }

        // Complete Demo Test Controls (Offline, Stale, New Incoming, Mark Expired, Reset)
        item {
            Card(
                colors = CardDefaults.cardColors(containerColor = WarningAmberBg.copy(alpha = 0.45f)),
                shape = RoundedCornerShape(14.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    TextButton(
                        onClick = { showDemoControls = !showDemoControls },
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(
                            text = if (language == AppLanguage.KN) {
                                "ಪ್ರದರ್ಶನ ಪರೀಕ್ಷಾ ನಿಯಂತ್ರಣಗಳು (${if (showDemoControls) "ಮುಚ್ಚಿ" else "ತೆರೆಯಿರಿ"})"
                            } else {
                                "Demo test controls (${if (showDemoControls) "Hide" else "Show"})"
                            },
                            fontWeight = FontWeight.Bold,
                            color = WarningAmberText,
                        )
                    }
                    if (showDemoControls) {
                        Button(
                            onClick = onSimulateIncomingAlert,
                            colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                            modifier = Modifier.fillMaxWidth().heightIn(min = 46.dp),
                        ) {
                            Text(if (language == AppLanguage.KN) "ಹೊಸ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ ಸೇರಿಸಿ" else "Simulate new demo alert")
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            OutlinedButton(
                                onClick = onToggleSimulateOffline,
                                modifier = Modifier.weight(1f).heightIn(min = 44.dp),
                            ) {
                                Text(if (simulateOffline) "Offline: ON" else "Simulate offline")
                            }
                            OutlinedButton(
                                onClick = onToggleSimulateStale,
                                modifier = Modifier.weight(1f).heightIn(min = 44.dp),
                            ) {
                                Text(if (simulateStale) "Stale (>30m): ON" else "Simulate stale")
                            }
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            OutlinedButton(
                                onClick = onSimulateExpireTopAlert,
                                modifier = Modifier.weight(1f).heightIn(min = 44.dp),
                            ) {
                                Text("Mark expired")
                            }
                            OutlinedButton(
                                onClick = onResetDemoAlerts,
                                modifier = Modifier.weight(1f).heightIn(min = 44.dp),
                            ) {
                                Text("Reset sample")
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AlertDetailView(
    alert: EmergencyAlert,
    area: VillagePanchayatArea?,
    language: AppLanguage,
    isVoiceMuted: Boolean,
    isKannadaVoiceAvailable: Boolean,
    onBack: () -> Unit,
    onSpeak: () -> Unit,
    onStopSpeaking: () -> Unit,
    onToggleMute: () -> Unit,
    onViewOnMap: () -> Unit,
) {
    val copy = alert.copyFor(language)
    val isExpired = alert.lifecycleStatus == AlertLifecycleStatus.EXPIRED

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceCanvas),
    ) {
        Column(
            modifier = Modifier
                .weight(1f)
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            TextButton(onClick = onBack) {
                Icon(Icons.Default.ArrowBack, contentDescription = null)
                Spacer(Modifier.width(6.dp))
                Text(if (language == AppLanguage.KN) "ಎಚ್ಚರಿಕೆಗಳಿಗೆ ಹಿಂತಿರುಗಿ" else "Back to Alerts")
            }

            // Trust & Source Banner
            Surface(
                color = trustTierSurface(alert.trustTier),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        text = trustTierShortLabel(alert.trustTier, language),
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = trustTierTextColor(alert.trustTier),
                    )
                    Text(
                        text = "${if (language == AppLanguage.KN) "ಮೂಲ: " else "Source: "}${alert.sourceName(language)}",
                        style = MaterialTheme.typography.bodySmall,
                        color = trustTierTextColor(alert.trustTier),
                    )
                    Text(
                        text = alert.verificationNote(language),
                        style = MaterialTheme.typography.bodySmall,
                        color = trustTierTextColor(alert.trustTier),
                    )
                }
            }

            Text(
                text = severityLabel(alert.severity, isExpired, language),
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = if (isExpired) InkMuted else if (alert.severity == AlertSeverity.HIGH) DangerRed else WarningAmberText,
            )

            Text(
                text = copy.title,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                color = NavyPrimary,
            )

            // Spoken Audio Controls (Listen, Repeat, Stop/Mute)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                Button(
                    onClick = onSpeak,
                    colors = ButtonDefaults.buttonColors(containerColor = CobaltInfo),
                    modifier = Modifier.heightIn(min = 48.dp),
                ) {
                    Icon(Icons.Default.VolumeUp, contentDescription = null)
                    Spacer(Modifier.width(6.dp))
                    Text(if (language == AppLanguage.KN) "ಕೇಳಿ" else "Listen")
                }
                OutlinedButton(
                    onClick = onSpeak,
                    modifier = Modifier.heightIn(min = 48.dp),
                ) {
                    Icon(Icons.Default.Replay, contentDescription = null)
                    Spacer(Modifier.width(4.dp))
                    Text(if (language == AppLanguage.KN) "ಮತ್ತೆ" else "Repeat")
                }
                OutlinedButton(
                    onClick = {
                        onStopSpeaking()
                        onToggleMute()
                    },
                    modifier = Modifier.heightIn(min = 48.dp),
                ) {
                    Icon(
                        imageVector = if (isVoiceMuted) Icons.Default.VolumeOff else Icons.Default.VolumeUp,
                        contentDescription = null,
                    )
                    Spacer(Modifier.width(4.dp))
                    Text(
                        if (isVoiceMuted) {
                            if (language == AppLanguage.KN) "ಮ್ಯೂಟ್" else "Muted"
                        } else {
                            if (language == AppLanguage.KN) "ಧ್ವನಿ ಆನ್" else "Sound"
                        }
                    )
                }
            }

            if (language == AppLanguage.KN && !isKannadaVoiceAvailable) {
                Text(
                    text = "ಈ ಫೋನ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಪ್ಯಾಕ್ ಇಲ್ಲದಿರಬಹುದು. ಕೆಳಗಿನ ಸ್ಪಷ್ಟ ಕನ್ನಡ ಪಠ್ಯವನ್ನು ಓದಿ ಅಥವಾ Android TTS ಸೆಟ್ಟಿಂಗ್ಸ್‌ನಲ್ಲಿ ಕನ್ನಡ ಧ್ವನಿ ಸೇರಿಸಿ.",
                    style = MaterialTheme.typography.bodySmall,
                    color = WarningAmberText,
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(WarningAmberBg, RoundedCornerShape(10.dp))
                        .padding(10.dp),
                )
            }

            Text(
                text = copy.plainSummary,
                style = MaterialTheme.typography.bodyLarge,
                color = InkPrimary,
            )

            Text(
                text = "${area?.displayName(language) ?: alert.areaId} · ${copy.areaLandmarkNote}",
                style = MaterialTheme.typography.bodyMedium,
                color = InkMuted,
            )

            Text(
                text = "Issued ${alert.issuedLabel} · Updated ${alert.updatedLabel} · Valid until ${alert.expiresLabel}",
                style = MaterialTheme.typography.labelMedium,
                color = InkMuted,
            )

            Card(
                colors = CardDefaults.cardColors(containerColor = Color.White),
                shape = RoundedCornerShape(14.dp),
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = if (language == AppLanguage.KN) {
                            "ಮಾದರಿ ಸುರಕ್ಷತಾ ನೆನಪುಗಳು (ಅಧಿಕೃತ ಮಾರ್ಗಸೂಚಿ ಅಲ್ಲ)"
                        } else {
                            "Sample Demo Reminders (Not Official Guidance)"
                        },
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = NavyPrimary,
                    )
                    copy.placeholderSteps.forEachIndexed { idx, step ->
                        Text(
                            text = "${idx + 1}. $step",
                            style = MaterialTheme.typography.bodyMedium,
                            color = InkPrimary,
                        )
                    }
                }
            }
        }

        // Thumb-Zone Primary Action: Open Affected Area on Existing Emergency Map
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color.White)
                .padding(16.dp),
        ) {
            Button(
                onClick = onViewOnMap,
                colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                shape = RoundedCornerShape(14.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 52.dp),
            ) {
                Icon(Icons.Default.Navigation, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text(
                    text = if (language == AppLanguage.KN) {
                        "ನಕ್ಷೆಯಲ್ಲಿ ಪೀಡಿತ ಪ್ರದೇಶ ನೋಡಿ"
                    } else {
                        "View affected area on Map"
                    },
                    fontWeight = FontWeight.Bold,
                )
            }
        }
    }
}

@Composable
fun VillagePanchayatPickerDialog(
    language: AppLanguage,
    areas: List<VillagePanchayatArea>,
    selection: AlertAreaSelection,
    locationDenied: Boolean,
    onUseGpsLocation: () -> Unit,
    onSelectPrimaryArea: (String) -> Unit,
    onToggleWatchedArea: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    var searchQuery by remember { mutableStateOf("") }
    val filteredAreas = remember(areas, searchQuery) {
        val q = searchQuery.trim().lowercase()
        if (q.isEmpty()) areas else areas.filter { a ->
            a.nameEn.lowercase().contains(q) ||
                a.nameKn.lowercase().contains(q) ||
                a.panchayatEn.lowercase().contains(q) ||
                a.panchayatKn.lowercase().contains(q)
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text(
                text = if (language == AppLanguage.KN) {
                    "ನಿಮ್ಮ ಗ್ರಾಮ / ಪಂಚಾಯತ್ ಆಯ್ಕೆಮಾಡಿ"
                } else {
                    "Choose Village / Gram Panchayat"
                },
                fontWeight = FontWeight.Bold,
            )
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Button(
                    onClick = onUseGpsLocation,
                    colors = ButtonDefaults.buttonColors(containerColor = CobaltInfo),
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 46.dp),
                ) {
                    Icon(Icons.Default.MyLocation, contentDescription = null)
                    Spacer(Modifier.width(6.dp))
                    Text(if (language == AppLanguage.KN) "ನನ್ನ ಸ್ಥಳ ಬಳಸಿ (GPS)" else "Use my GPS location")
                }

                if (locationDenied) {
                    Text(
                        text = if (language == AppLanguage.KN) {
                            "ಸ್ಥಳ ಅನುಮತಿ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗಿನ ಪಟ್ಟಿಯಿಂದ ನಿಮ್ಮ ಗ್ರಾಮವನ್ನು ಆಯ್ಕೆಮಾಡಿ."
                        } else {
                            "Location permission is off or unavailable. Pick your Village / Gram Panchayat below."
                        },
                        style = MaterialTheme.typography.bodySmall,
                        color = WarningAmberText,
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(WarningAmberBg, RoundedCornerShape(10.dp))
                            .padding(10.dp),
                    )
                }

                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = {
                        Text(if (language == AppLanguage.KN) "ಗ್ರಾಮ ಅಥವಾ ಪಂಚಾಯತ್ ಹುಡುಕಿ" else "Search village or Panchayat")
                    },
                    leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                )

                filteredAreas.forEach { area ->
                    val isPrimary = selection.primaryAreaId == area.id
                    val isWatched = area.id in selection.watchedAreaIds
                    Card(
                        colors = CardDefaults.cardColors(
                            containerColor = if (isPrimary) EmeraldSoft else Color.White,
                        ),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onSelectPrimaryArea(area.id) },
                    ) {
                        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(
                                text = area.displayName(language),
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                            Text(
                                text = area.displayPanchayat(language),
                                style = MaterialTheme.typography.labelSmall,
                                color = InkMuted,
                            )
                            if (!isPrimary) {
                                TextButton(onClick = { onToggleWatchedArea(area.id) }) {
                                    Text(
                                        if (isWatched) {
                                            if (language == AppLanguage.KN) "ಕುಟುಂಬ ವೀಕ್ಷಣೆ ತೆಗೆಯಿರಿ" else "Watching (Family)"
                                        } else {
                                            if (language == AppLanguage.KN) "+ ಕುಟುಂಬ ಗ್ರಾಮ ಸೇರಿಸಿ" else "+ Watch for family"
                                        }
                                    )
                                }
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(onClick = onDismiss) {
                Text(if (language == AppLanguage.KN) "ಮುಗಿದಿದೆ" else "Done")
            }
        },
    )
}

private fun severityLabel(severity: AlertSeverity, isExpired: Boolean, language: AppLanguage): String =
    when {
        isExpired -> if (language == AppLanguage.KN) "ಅವಧಿ ಮುಗಿದಿದೆ" else "Expired · Ended"
        severity == AlertSeverity.HIGH -> if (language == AppLanguage.KN) "ಹೆಚ್ಚಿನ ಅಪಾಯ" else "High Risk"
        severity == AlertSeverity.MEDIUM -> if (language == AppLanguage.KN) "ಮಧ್ಯಮ ಎಚ್ಚರಿಕೆ" else "Medium Caution"
        else -> if (language == AppLanguage.KN) "ಕಡಿಮೆ ಸೂಚನೆ" else "Low Advisory"
    }

private fun trustTierShortLabel(tier: AlertTrustTier, language: AppLanguage): String =
    when (tier) {
        AlertTrustTier.FICTIONAL_DEMO ->
            if (language == AppLanguage.KN) "ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ · ಅಭ್ಯಾಸಕ್ಕೆ ಮಾತ್ರ" else "Demo alert · Practice only"
        AlertTrustTier.OFFICIAL_PARTNER_ONLY ->
            if (language == AppLanguage.KN) "ಅಧಿಕೃತ ಎಚ್ಚರಿಕೆ · ಪಾಲುದಾರರ ಫೀಡ್ ಮಾತ್ರ" else "Official alert · Partner feed only"
        AlertTrustTier.VERIFIED_LOCAL_DEMO ->
            if (language == AppLanguage.KN) "ಪರಿಶೀಲಿಸಿದ ಸ್ಥಳೀಯ ವರದಿ · ಪ್ರದರ್ಶನ" else "Verified local report · Demo preview"
        AlertTrustTier.UNVERIFIED_LOCAL_DEMO ->
            if (language == AppLanguage.KN) "ದೃಢೀಕರಿಸದ ವರದಿ · ಇನ್ನೂ ಖಚಿತವಾಗಿಲ್ಲ" else "Unverified report · Not yet confirmed"
    }

private fun trustTierSurface(tier: AlertTrustTier): Color = when (tier) {
    AlertTrustTier.FICTIONAL_DEMO -> WarningAmberBg
    AlertTrustTier.OFFICIAL_PARTNER_ONLY -> NavyPrimary
    AlertTrustTier.VERIFIED_LOCAL_DEMO -> Color(0xFFEFF6FF)
    AlertTrustTier.UNVERIFIED_LOCAL_DEMO -> Color(0xFFF1F5F9)
}

private fun trustTierTextColor(tier: AlertTrustTier): Color = when (tier) {
    AlertTrustTier.FICTIONAL_DEMO -> WarningAmberText
    AlertTrustTier.OFFICIAL_PARTNER_ONLY -> Color.White
    AlertTrustTier.VERIFIED_LOCAL_DEMO -> Color(0xFF1E3A8A)
    AlertTrustTier.UNVERIFIED_LOCAL_DEMO -> Color(0xFF334155)
}
