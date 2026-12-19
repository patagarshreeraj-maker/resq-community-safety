package com.resq.emergencymap.ui

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Phone
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.EmergencyContact
import com.resq.emergencymap.data.ResidentSosProfile
import com.resq.emergencymap.data.RoadIntersection
import com.resq.emergencymap.data.RoadSegment
import com.resq.emergencymap.data.SosHelpType
import com.resq.emergencymap.data.SosLifecycleStatus
import com.resq.emergencymap.data.SosLocationSource
import com.resq.emergencymap.data.SosLogic
import com.resq.emergencymap.data.SosRequest
import com.resq.emergencymap.data.SosResponderRole
import com.resq.emergencymap.data.SosSubTab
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
fun SosSection(
    language: AppLanguage,
    subTab: SosSubTab,
    activeSos: SosRequest?,
    residentHistory: List<SosRequest>,
    allRequests: List<SosRequest>,
    profile: ResidentSosProfile,
    contacts: List<EmergencyContact>,
    isVolunteerOptedIn: Boolean,
    sosGpsMessage: String?,
    manualLandmarks: List<RoadIntersection>,
    intersections: List<RoadIntersection>,
    roads: List<RoadSegment>,
    onSelectSubTab: (SosSubTab) -> Unit,
    onTriggerOneTapSos: () -> Unit,
    onUpdateHelpType: (SosHelpType?) -> Unit,
    onUpdateNote: (String) -> Unit,
    onRequestSosGps: () -> Unit,
    onStartManualSosPinPicker: () -> Unit,
    onSelectManualLandmarkForSos: (RoadIntersection) -> Unit,
    onCancelActiveSos: () -> Unit,
    onResolveActiveSos: () -> Unit,
    onSaveProfile: (ResidentSosProfile) -> Unit,
    onSaveContact: (EmergencyContact) -> Unit,
    onAddTrustedContact: (String, String, String, Boolean) -> Unit,
    onDeleteContact: (String) -> Unit,
    onToggleVolunteerOptIn: (Boolean) -> Unit,
    onAcknowledgeSos: (String, String, String, String) -> Unit,
    onAcceptSos: (String, String, String, SosResponderRole, String) -> Unit,
    onResolveAnySos: (String) -> Unit,
    onCall112Click: () -> Unit,
) {
    val isKn = language == AppLanguage.KN
    val incomingCount = allRequests.count { SosLogic.isSosActiveStatus(it.status) }
    val trustedCount = contacts.count { it.isTrustedSosContact }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Non-dismissible Demo & Government Integration Notice Banner
        Surface(
            color = WarningAmberBg,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, WarningAmberText.copy(alpha = 0.35f), RoundedCornerShape(14.dp)),
        ) {
            Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(Icons.Default.Warning, contentDescription = null, tint = WarningAmberText, modifier = Modifier.size(18.dp))
                    Text(
                        text = if (isKn) SosLogic.DEMO_NO_BACKEND_BANNER_KN else SosLogic.DEMO_NO_BACKEND_BANNER_EN,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = WarningAmberText,
                    )
                }
                Text(
                    text = if (isKn) SosLogic.GOVERNMENT_NOT_CONFIGURED_KN else SosLogic.GOVERNMENT_NOT_CONFIGURED_EN,
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
            }
        }

        // Prominent Always-Available Call 112 Action
        Button(
            onClick = onCall112Click,
            colors = ButtonDefaults.buttonColors(containerColor = DangerRed),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = 52.dp),
        ) {
            Icon(Icons.Default.Phone, contentDescription = null, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(8.dp))
            Text(
                text = if (isKn) "112 ತುರ್ತು ಕರೆ ಮಾಡಿ" else "Call 112 (Emergency Services)",
                fontWeight = FontWeight.ExtraBold,
            )
        }

        // 3 Sub-Tabs: Active SOS Status | Trusted Contacts | Responder Desk
        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
            SegmentedButton(
                selected = subTab == SosSubTab.STATUS,
                onClick = { onSelectSubTab(SosSubTab.STATUS) },
                shape = SegmentedButtonDefaults.itemShape(index = 0, count = 3),
            ) {
                Text(if (isKn) "SOS ಸ್ಥಿತಿ" else "SOS Status", maxLines = 1)
            }
            SegmentedButton(
                selected = subTab == SosSubTab.CONTACTS,
                onClick = { onSelectSubTab(SosSubTab.CONTACTS) },
                shape = SegmentedButtonDefaults.itemShape(index = 1, count = 3),
            ) {
                Text(
                    text = if (isKn) "ಸಂಪರ್ಕ ($trustedCount)" else "Contacts ($trustedCount)",
                    maxLines = 1,
                )
            }
            SegmentedButton(
                selected = subTab == SosSubTab.RESPONDER,
                onClick = { onSelectSubTab(SosSubTab.RESPONDER) },
                shape = SegmentedButtonDefaults.itemShape(index = 2, count = 3),
            ) {
                Text(
                    text = if (isKn) "ಪ್ರತಿಕ್ರಿಯೆ ($incomingCount)" else "Responder ($incomingCount)",
                    maxLines = 1,
                )
            }
        }

        when (subTab) {
            SosSubTab.STATUS -> ResidentSosStatusPane(
                language = language,
                activeSos = activeSos,
                residentHistory = residentHistory,
                sosGpsMessage = sosGpsMessage,
                manualLandmarks = manualLandmarks,
                onTriggerOneTapSos = onTriggerOneTapSos,
                onUpdateHelpType = onUpdateHelpType,
                onUpdateNote = onUpdateNote,
                onRequestSosGps = onRequestSosGps,
                onStartManualSosPinPicker = onStartManualSosPinPicker,
                onSelectManualLandmarkForSos = onSelectManualLandmarkForSos,
                onCancelActiveSos = onCancelActiveSos,
                onResolveActiveSos = onResolveActiveSos,
                onOpenTrustedContacts = { onSelectSubTab(SosSubTab.CONTACTS) },
            )
            SosSubTab.CONTACTS -> TrustedContactsAndProfilePane(
                language = language,
                profile = profile,
                contacts = contacts,
                onSaveProfile = onSaveProfile,
                onSaveContact = onSaveContact,
                onAddTrustedContact = onAddTrustedContact,
                onDeleteContact = onDeleteContact,
            )
            SosSubTab.RESPONDER -> ResponderSosDeskPane(
                language = language,
                allRequests = allRequests,
                intersections = intersections,
                roads = roads,
                isVolunteerOptedIn = isVolunteerOptedIn,
                onToggleVolunteerOptIn = onToggleVolunteerOptIn,
                onAcknowledgeSos = onAcknowledgeSos,
                onAcceptSos = onAcceptSos,
                onResolveSos = onResolveAnySos,
                onCall112Click = onCall112Click,
            )
        }
    }
}

@Composable
private fun ResidentSosStatusPane(
    language: AppLanguage,
    activeSos: SosRequest?,
    residentHistory: List<SosRequest>,
    sosGpsMessage: String?,
    manualLandmarks: List<RoadIntersection>,
    onTriggerOneTapSos: () -> Unit,
    onUpdateHelpType: (SosHelpType?) -> Unit,
    onUpdateNote: (String) -> Unit,
    onRequestSosGps: () -> Unit,
    onStartManualSosPinPicker: () -> Unit,
    onSelectManualLandmarkForSos: (RoadIntersection) -> Unit,
    onCancelActiveSos: () -> Unit,
    onResolveActiveSos: () -> Unit,
    onOpenTrustedContacts: () -> Unit,
) {
    val isKn = language == AppLanguage.KN
    var confirmAction by remember { mutableStateOf<String?>(null) }

    if (activeSos == null) {
        Card(
            colors = CardDefaults.cardColors(containerColor = Color.White),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = if (isKn) "ಒಂದು ಟ್ಯಾಪ್ ತುರ್ತು SOS" else "One-Tap Emergency SOS",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                Text(
                    text = if (isKn) {
                        "ಒಂದು ಬಾರಿ ಒತ್ತಿದರೆ \"${SosLogic.DEFAULT_SOS_MESSAGE_KN}\" ಎಂಬ ಸಂದೇಶದೊಂದಿಗೆ SOS ವಿನಂತಿ ರಚನೆಯಾಗುತ್ತದೆ. ಸಹಾಯದ ವಿಧ ಮತ್ತು ಟಿಪ್ಪಣಿ ಐಚ್ಛಿಕ."
                    } else {
                        "One tap creates an SOS request with \"${SosLogic.DEFAULT_SOS_MESSAGE_EN}\". Choosing a help type or adding a note is optional."
                    },
                    style = MaterialTheme.typography.bodyMedium,
                    color = Color(0xFF475569),
                )
                Button(
                    onClick = onTriggerOneTapSos,
                    colors = ButtonDefaults.buttonColors(containerColor = DangerRed),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 56.dp),
                ) {
                    Icon(Icons.Default.Warning, contentDescription = null, modifier = Modifier.size(22.dp))
                    Spacer(Modifier.width(8.dp))
                    Text(
                        text = if (isKn) "ಈಗಲೇ SOS ಸಹಾಯ ವಿನಂತಿಸಿ" else "Request SOS Help Now",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.ExtraBold,
                    )
                }
            }
        }
    } else {
        // Active SOS Status Card
        Card(
            colors = CardDefaults.cardColors(containerColor = Color.White),
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(2.dp, if (activeSos.helpIsOnTheWay) SafeGreen else DangerRed, RoundedCornerShape(16.dp)),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = activeSos.sosCode,
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.ExtraBold,
                        color = DangerOnContainer,
                    )
                    Text(
                        text = activeSos.createdAtLabel,
                        style = MaterialTheme.typography.labelMedium,
                        color = Color(0xFF475569),
                    )
                }

                // Lifecycle status banner — ONLY shows "Help is on the way" after responder/volunteer confirmation
                Surface(
                    color = if (activeSos.helpIsOnTheWay) SafeGreenBg else DangerContainer,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(
                            text = SosLogic.getLifecycleLabel(activeSos.status, language),
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.ExtraBold,
                            color = if (activeSos.helpIsOnTheWay) SafeGreen else DangerOnContainer,
                        )
                        if (activeSos.helpIsOnTheWay && activeSos.assignedResponderName != null) {
                            Text(
                                text = "Confirmed by ${activeSos.assignedResponderName} (${activeSos.assignedResponderRole ?: "Responder"})",
                                style = MaterialTheme.typography.bodySmall,
                                color = SafeGreen,
                            )
                        } else {
                            Text(
                                text = "Default message: \"${if (isKn) SosLogic.DEFAULT_SOS_MESSAGE_KN else activeSos.message}\"",
                                style = MaterialTheme.typography.bodySmall,
                                color = DangerOnContainer,
                            )
                        }
                    }
                }

                // Optional Help Type Chips
                Text(
                    text = if (isKn) "ಸಹಾಯದ ವಿಧ (ಐಚ್ಛಿಕ)" else "Help type (optional)",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    SosHelpType.entries.forEach { type ->
                        FilterChip(
                            selected = activeSos.helpType == type,
                            onClick = {
                                onUpdateHelpType(if (activeSos.helpType == type) null else type)
                            },
                            label = { Text(if (isKn) type.labelKn else type.labelEn) },
                        )
                    }
                }

                // Optional short note
                OutlinedTextField(
                    value = activeSos.note,
                    onValueChange = onUpdateNote,
                    label = { Text(if (isKn) "ಚಿಕ್ಕ ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ)" else "Short note (optional)") },
                    placeholder = { Text("Example: 2nd floor, elder needs help") },
                    singleLine = false,
                    maxLines = 3,
                    modifier = Modifier.fillMaxWidth(),
                )

                // Location Capture & Manual Pin Fallback ("Manually selected")
                Surface(
                    color = Color(0xFFF8FAFC),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Text(
                            text = if (isKn) "SOS ಸ್ಥಳ" else "SOS Location (shared only while SOS is active)",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )
                        val loc = activeSos.exactLocation
                        if (loc != null) {
                            val sourceTag = if (loc.source == SosLocationSource.MANUAL_PIN) {
                                "Manually selected"
                            } else {
                                "GPS · ±${loc.accuracyMeters ?: "?"}m"
                            }
                            Text(
                                text = "${loc.areaLabel} · $sourceTag",
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                            Text(
                                text = String.format(
                                    "%.5f, %.5f · Captured %s",
                                    loc.coordinate.lat,
                                    loc.coordinate.lng,
                                    loc.capturedAtLabel,
                                ),
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFF475569),
                            )
                        } else {
                            Text(
                                text = "No location attached yet. Tap \"Capture GPS\" or place a pin manually on the map.",
                                style = MaterialTheme.typography.bodySmall,
                                color = WarningAmberText,
                            )
                        }
                        sosGpsMessage?.let { msg ->
                            Text(
                                text = msg,
                                style = MaterialTheme.typography.bodySmall,
                                color = DangerOnContainer,
                            )
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            OutlinedButton(
                                onClick = onRequestSosGps,
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp),
                            ) {
                                Icon(Icons.Default.MyLocation, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Capture GPS", maxLines = 1)
                            }
                            Button(
                                onClick = onStartManualSosPinPicker,
                                colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp),
                            ) {
                                Icon(Icons.Default.LocationOn, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Manual pin", maxLines = 1)
                            }
                        }

                        // Quick manual landmark picks (labeled Manually selected)
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            manualLandmarks.take(4).forEach { landmark ->
                                FilterChip(
                                    selected = false,
                                    onClick = { onSelectManualLandmarkForSos(landmark) },
                                    label = { Text(landmark.name) },
                                )
                            }
                        }
                    }
                }

                // Shared Profile Snapshot (shows only details resident chose to share)
                Surface(
                    color = Color(0xFFF8FAFC),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Text(
                            text = "Profile details shared in this SOS",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )
                        Text(
                            text = "Name: ${activeSos.sharedProfile.name ?: "Hidden (not shared)"}",
                            style = MaterialTheme.typography.bodySmall,
                        )
                        Text(
                            text = "Callback number: ${activeSos.sharedProfile.callbackNumber ?: "Hidden (not shared)"}",
                            style = MaterialTheme.typography.bodySmall,
                        )
                        activeSos.sharedProfile.medicalOrAccessibilityNote?.let { med ->
                            Text(
                                text = "Medical/Access note: $med",
                                style = MaterialTheme.typography.bodySmall,
                            )
                        }
                    }
                }

                // Honest Trusted Contact Delivery Status
                Surface(
                    color = Color(0xFFF8FAFC),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "Trusted contacts delivery (Demo)",
                                style = MaterialTheme.typography.labelLarge,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                            TextButton(onClick = onOpenTrustedContacts) {
                                Text("Manage")
                            }
                        }
                        if (activeSos.contactDeliveries.isEmpty()) {
                            Text(
                                text = "No trusted contacts selected yet. Open Contacts to choose family or friends.",
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFF475569),
                            )
                        } else {
                            activeSos.contactDeliveries.forEach { record ->
                                Column(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(Color.White, RoundedCornerShape(8.dp))
                                        .padding(8.dp),
                                ) {
                                    Text(
                                        text = "${record.contactLabel} (${record.relationship})",
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.Bold,
                                    )
                                    Text(
                                        text = "Status: ${SosLogic.getDeliveryStatusLabel(record.deliveryStatus, activeSos.backendConfigured, language)} · ${if (record.receivesExactLocation) "Exact location ON" else "Exact location OFF"}",
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = WarningAmberText,
                                    )
                                    Text(
                                        text = record.statusDetail,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Color(0xFF475569),
                                    )
                                }
                            }
                        }
                    }
                }

                // Cancel / Mark Resolved Controls (stops location sharing & clears exact location)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OutlinedButton(
                        onClick = { confirmAction = "cancel" },
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp),
                    ) {
                        Icon(Icons.Default.Close, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Cancel SOS")
                    }
                    Button(
                        onClick = { confirmAction = "resolve" },
                        colors = ButtonDefaults.buttonColors(containerColor = SafeGreen),
                        modifier = Modifier
                            .weight(1f)
                            .heightIn(min = 48.dp),
                    ) {
                        Icon(Icons.Default.CheckCircle, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(4.dp))
                        Text("Mark Resolved")
                    }
                }
            }
        }
    }

    // Past resident SOS history (never stores exact coordinates)
    val pastHistory = residentHistory.filter { !SosLogic.isSosActiveStatus(it.status) }
    if (pastHistory.isNotEmpty()) {
        Card(
            colors = CardDefaults.cardColors(containerColor = Color.White),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = "Recent SOS History (exact location cleared)",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                pastHistory.take(4).forEach { past ->
                    Text(
                        text = "${past.sosCode} · ${SosLogic.getLifecycleLabel(past.status, language)} · ${past.createdDateLabel} ${past.createdAtLabel} (Location sharing stopped)",
                        style = MaterialTheme.typography.bodySmall,
                        color = Color(0xFF475569),
                    )
                }
            }
        }
    }

    if (confirmAction != null) {
        val isCancel = confirmAction == "cancel"
        AlertDialog(
            onDismissRequest = { confirmAction = null },
            title = { Text(if (isCancel) "Cancel active SOS?" else "Mark SOS resolved?") },
            text = {
                Text("This immediately stops location sharing and clears your exact coordinates from saved SOS data.")
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (isCancel) onCancelActiveSos() else onResolveActiveSos()
                        confirmAction = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = if (isCancel) DangerRed else SafeGreen),
                ) {
                    Text(if (isCancel) "Yes, cancel SOS" else "Yes, mark resolved")
                }
            },
            dismissButton = {
                TextButton(onClick = { confirmAction = null }) {
                    Text("Keep active")
                }
            },
        )
    }
}

@Composable
private fun TrustedContactsAndProfilePane(
    language: AppLanguage,
    profile: ResidentSosProfile,
    contacts: List<EmergencyContact>,
    onSaveProfile: (ResidentSosProfile) -> Unit,
    onSaveContact: (EmergencyContact) -> Unit,
    onAddTrustedContact: (String, String, String, Boolean) -> Unit,
    onDeleteContact: (String) -> Unit,
) {
    var fullName by remember(profile.fullName) { mutableStateOf(profile.fullName) }
    var callbackNumber by remember(profile.callbackNumber) { mutableStateOf(profile.callbackNumber) }
    var medicalNote by remember(profile.medicalOrAccessibilityNote) { mutableStateOf(profile.medicalOrAccessibilityNote) }
    var shareName by remember(profile.shareNameInSos) { mutableStateOf(profile.shareNameInSos) }
    var shareCallback by remember(profile.shareCallbackNumberInSos) { mutableStateOf(profile.shareCallbackNumberInSos) }
    var shareMedical by remember(profile.shareMedicalNoteInSos) { mutableStateOf(profile.shareMedicalNoteInSos) }

    var newName by remember { mutableStateOf("") }
    var newRel by remember { mutableStateOf("") }
    var newPhone by remember { mutableStateOf("") }
    var newShareExact by remember { mutableStateOf(true) }

    // Resident Profile Sharing Controls
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text(
                text = "Your Profile & SOS Sharing Preferences",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = NavyPrimary,
            )
            Text(
                text = "Only details switched ON below are included when you tap SOS.",
                style = MaterialTheme.typography.bodySmall,
                color = Color(0xFF475569),
            )
            OutlinedTextField(
                value = fullName,
                onValueChange = { fullName = it },
                label = { Text("Your name (optional)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Share my name in SOS", style = MaterialTheme.typography.bodySmall)
                Switch(checked = shareName, onCheckedChange = { shareName = it })
            }

            OutlinedTextField(
                value = callbackNumber,
                onValueChange = { callbackNumber = it },
                label = { Text("Callback phone number (optional)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Share callback number in SOS", style = MaterialTheme.typography.bodySmall)
                Switch(checked = shareCallback, onCheckedChange = { shareCallback = it })
            }

            OutlinedTextField(
                value = medicalNote,
                onValueChange = { medicalNote = it },
                label = { Text("Medical or accessibility note (optional)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Share medical note in SOS", style = MaterialTheme.typography.bodySmall)
                Switch(checked = shareMedical, onCheckedChange = { shareMedical = it })
            }

            Button(
                onClick = {
                    onSaveProfile(
                        ResidentSosProfile(
                            fullName = fullName.trim(),
                            callbackNumber = callbackNumber.trim(),
                            medicalOrAccessibilityNote = medicalNote.trim(),
                            shareNameInSos = shareName,
                            shareCallbackNumberInSos = shareCallback,
                            shareMedicalNoteInSos = shareMedical,
                        )
                    )
                },
                colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp),
            ) {
                Text("Save profile sharing preferences", fontWeight = FontWeight.Bold)
            }
        }
    }

    // Trusted Contacts (Reusing Existing EmergencyContact Directory)
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "Trusted Contacts (Family & Friends)",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = NavyPrimary,
            )
            Text(
                text = "Synced with your Saved Emergency Contacts. Choose who receives your SOS and exact location.",
                style = MaterialTheme.typography.bodySmall,
                color = Color(0xFF475569),
            )

            contacts.forEach { contact ->
                Surface(
                    color = Color(0xFFF8FAFC),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
                ) {
                    Column(
                        modifier = Modifier.padding(10.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = contact.label,
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.Bold,
                                )
                                Text(
                                    text = "${contact.phoneNumber} · ${contact.relationship.ifBlank { contact.role }}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = Color(0xFF475569),
                                )
                            }
                            if (contact.id.startsWith("contact-custom-") || contact.id.startsWith("trusted-")) {
                                IconButton(onClick = { onDeleteContact(contact.id) }) {
                                    Icon(Icons.Default.Delete, contentDescription = "Remove contact")
                                }
                            }
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text("Receive SOS", style = MaterialTheme.typography.bodySmall)
                            Switch(
                                checked = contact.isTrustedSosContact,
                                onCheckedChange = { checked ->
                                    onSaveContact(
                                        contact.copy(
                                            isTrustedSosContact = checked,
                                            shareExactLocationOnSos = if (checked) contact.shareExactLocationOnSos else false,
                                        )
                                    )
                                },
                            )
                        }
                        if (contact.isTrustedSosContact) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text("Share exact location during SOS", style = MaterialTheme.typography.bodySmall)
                                Switch(
                                    checked = contact.shareExactLocationOnSos,
                                    onCheckedChange = { checked ->
                                        onSaveContact(contact.copy(shareExactLocationOnSos = checked))
                                    },
                                )
                            }
                        }
                    }
                }
            }

            // Add New Trusted Contact Form
            Text(
                text = "Add family member or trusted friend",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = NavyPrimary,
            )
            OutlinedTextField(
                value = newName,
                onValueChange = { newName = it },
                label = { Text("Name") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = newRel,
                onValueChange = { newRel = it },
                label = { Text("Relationship (e.g., Sister, Neighbor)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = newPhone,
                onValueChange = { newPhone = it },
                label = { Text("Phone number") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Share exact location during active SOS", style = MaterialTheme.typography.bodySmall)
                Switch(checked = newShareExact, onCheckedChange = { newShareExact = it })
            }
            Button(
                onClick = {
                    if (newName.isNotBlank() && newPhone.isNotBlank()) {
                        onAddTrustedContact(newName.trim(), newRel.trim(), newPhone.trim(), newShareExact)
                        newName = ""
                        newRel = ""
                        newPhone = ""
                    }
                },
                enabled = newName.isNotBlank() && newPhone.isNotBlank(),
                colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 48.dp),
            ) {
                Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Add trusted contact", fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
private fun ResponderSosDeskPane(
    language: AppLanguage,
    allRequests: List<SosRequest>,
    intersections: List<RoadIntersection>,
    roads: List<RoadSegment>,
    isVolunteerOptedIn: Boolean,
    onToggleVolunteerOptIn: (Boolean) -> Unit,
    onAcknowledgeSos: (String, String, String, String) -> Unit,
    onAcceptSos: (String, String, String, SosResponderRole, String) -> Unit,
    onResolveSos: (String) -> Unit,
    onCall112Click: () -> Unit,
) {
    var viewerRole by remember { mutableStateOf(SosResponderRole.AUTHORIZED_RESPONDER) }
    var selectedSosId by remember { mutableStateOf<String?>(null) }
    var responderName by remember(viewerRole) {
        mutableStateOf(
            if (viewerRole == SosResponderRole.VERIFIED_VOLUNTEER) {
                SosLogic.DEFAULT_VOLUNTEER_NAME
            } else {
                SosLogic.DEFAULT_RESPONDER_NAME
            }
        )
    }
    var responderNote by remember { mutableStateOf("") }

    val visibleItems = remember(allRequests, viewerRole, isVolunteerOptedIn) {
        SosLogic.getVisibleSosForViewer(
            requests = allRequests,
            viewerRole = viewerRole,
            isVolunteerOptedIn = isVolunteerOptedIn,
        )
    }
    val selectedItem = visibleItems.firstOrNull { it.request.id == selectedSosId } ?: visibleItems.firstOrNull()
    val nodeLookup = remember(intersections) { intersections.associateBy { it.id } }

    // Prototype & Government Integration Disclaimer
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text(
                text = "Authorized ResQ Responder & Volunteer Desk (Demo Prototype)",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = NavyPrimary,
            )
            Text(
                text = "${SosLogic.GOVERNMENT_NOT_CONFIGURED_EN}. No real SOS messages, SMS, cell broadcasts, or ERSS requests are sent. Personal details are never broadcast to general app users.",
                style = MaterialTheme.typography.bodySmall,
                color = Color(0xFF475569),
            )

            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                SegmentedButton(
                    selected = viewerRole == SosResponderRole.AUTHORIZED_RESPONDER,
                    onClick = { viewerRole = SosResponderRole.AUTHORIZED_RESPONDER },
                    shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                ) {
                    Text("ResQ Responder", maxLines = 1)
                }
                SegmentedButton(
                    selected = viewerRole == SosResponderRole.VERIFIED_VOLUNTEER,
                    onClick = { viewerRole = SosResponderRole.VERIFIED_VOLUNTEER },
                    shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                ) {
                    Text("Nearby Volunteer", maxLines = 1)
                }
            }

            if (viewerRole == SosResponderRole.VERIFIED_VOLUNTEER) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(WarningAmberBg, RoundedCornerShape(10.dp))
                        .padding(10.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Opt in to nearby SOS alerts",
                            style = MaterialTheme.typography.labelLarge,
                            fontWeight = FontWeight.Bold,
                            color = WarningAmberText,
                        )
                        Text(
                            text = "Exact pin & personal details stay hidden until you accept.",
                            style = MaterialTheme.typography.labelSmall,
                            color = WarningAmberText,
                        )
                    }
                    Switch(
                        checked = isVolunteerOptedIn,
                        onCheckedChange = onToggleVolunteerOptIn,
                    )
                }
            }
        }
    }

    if (viewerRole == SosResponderRole.VERIFIED_VOLUNTEER && !isVolunteerOptedIn) {
        Card(
            colors = CardDefaults.cardColors(containerColor = Color.White),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(Icons.Default.Lock, contentDescription = null, tint = NavyPrimary)
                    Text(
                        text = "Volunteer SOS alerts are OFF",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                    )
                }
                Text(
                    text = "Nearby volunteers receive requests only when explicitly opted in. Turn ON the switch above to preview nearby demo requests.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Color(0xFF475569),
                )
            }
        }
        return
    }

    // Mini Responder SOS Map Canvas (hides exact pin for volunteers before accepting)
    Card(
        colors = CardDefaults.cardColors(containerColor = Color.White),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(
                text = "Incoming SOS Map (Demo)",
                style = MaterialTheme.typography.labelLarge,
                fontWeight = FontWeight.Bold,
                color = NavyPrimary,
            )
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(170.dp)
                    .background(Color(0xFFEAF1F6), RoundedCornerShape(12.dp))
                    .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
            ) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    roads.forEach { seg ->
                        val from = nodeLookup[seg.fromNodeId] ?: return@forEach
                        val to = nodeLookup[seg.toNodeId] ?: return@forEach
                        drawLine(
                            color = Color.White,
                            start = Offset(from.coordinate.schematicX * size.width, from.coordinate.schematicY * size.height),
                            end = Offset(to.coordinate.schematicX * size.width, to.coordinate.schematicY * size.height),
                            strokeWidth = 8f,
                            cap = StrokeCap.Round,
                        )
                    }
                    visibleItems.forEach { item ->
                        if (item.canViewExactLocation && item.request.exactLocation != null) {
                            val pt = item.request.exactLocation.coordinate
                            val cx = pt.schematicX * size.width
                            val cy = pt.schematicY * size.height
                            drawCircle(
                                color = if (item.request.helpIsOnTheWay) SafeGreen else DangerRed,
                                radius = if (selectedItem?.request?.id == item.request.id) 14f else 10f,
                                center = Offset(cx, cy),
                            )
                        }
                    }
                }
                if (selectedItem != null && selectedItem.requiresVolunteerAcceptanceFirst) {
                    Surface(
                        color = NavyPrimary.copy(alpha = 0.9f),
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier
                            .align(Alignment.Center)
                            .padding(12.dp),
                    ) {
                        Text(
                            text = "Exact pin hidden — accept request to unlock exact location",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
                        )
                    }
                }
            }
        }
    }

    // Incoming SOS Queue
    visibleItems.forEach { item ->
        val req = item.request
        val isSelected = selectedItem?.request?.id == req.id
        Card(
            colors = CardDefaults.cardColors(containerColor = if (isSelected) Color(0xFFFFFBEB) else Color.White),
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(
                    width = if (isSelected) 2.dp else 1.dp,
                    color = if (isSelected) NavyPrimary else BorderOutline,
                    shape = RoundedCornerShape(12.dp),
                )
                .clickable { selectedSosId = req.id },
        ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = "${req.sosCode} · ${req.helpType?.labelEn ?: "General SOS"}",
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.Bold,
                    )
                    Text(
                        text = req.createdAtLabel,
                        style = MaterialTheme.typography.labelSmall,
                        color = Color(0xFF475569),
                    )
                }
                Text(
                    text = SosLogic.getLifecycleLabel(req.status, language),
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = if (req.helpIsOnTheWay) SafeGreen else DangerRed,
                )
                Text(
                    text = if (item.canViewExactLocation && req.exactLocation != null) {
                        "Exact pin: ${req.exactLocation.areaLabel}"
                    } else {
                        "Approx area: ${req.approximateAreaLabel} (Accept to unlock exact pin)"
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = Color(0xFF475569),
                )
            }
        }
    }

    // Selected SOS Inspector & Responder Actions
    selectedItem?.let { item ->
        val req = item.request
        Card(
            colors = CardDefaults.cardColors(containerColor = Color.White),
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = "Inspecting ${req.sosCode}",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                Text(text = "Message: ${req.message}", style = MaterialTheme.typography.bodyMedium)
                if (req.note.isNotBlank()) {
                    Text(text = "Note: ${req.note}", style = MaterialTheme.typography.bodySmall)
                }
                if (item.canViewPersonalDetails) {
                    Text(
                        text = "Resident: ${req.sharedProfile.name ?: "Not shared"} · Callback: ${req.sharedProfile.callbackNumber ?: "Not shared"}",
                        style = MaterialTheme.typography.bodySmall,
                        fontWeight = FontWeight.Bold,
                    )
                } else {
                    Text(
                        text = "Personal details & exact pin hidden until volunteer accepts.",
                        style = MaterialTheme.typography.bodySmall,
                        color = WarningAmberText,
                        fontWeight = FontWeight.Bold,
                    )
                }

                if (SosLogic.isSosActiveStatus(req.status)) {
                    OutlinedTextField(
                        value = responderName,
                        onValueChange = { responderName = it },
                        label = { Text("Responder / Volunteer name (demo)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    OutlinedTextField(
                        value = responderNote,
                        onValueChange = { responderNote = it },
                        label = { Text("Response note (optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                    val roleLabel = if (viewerRole == SosResponderRole.VERIFIED_VOLUNTEER) {
                        SosLogic.DEFAULT_VOLUNTEER_ROLE
                    } else {
                        SosLogic.DEFAULT_RESPONDER_ROLE
                    }
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        if (viewerRole == SosResponderRole.AUTHORIZED_RESPONDER) {
                            OutlinedButton(
                                onClick = {
                                    onAcknowledgeSos(req.id, responderName, roleLabel, responderNote)
                                    responderNote = ""
                                },
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp),
                            ) {
                                Text("Acknowledge")
                            }
                        }
                        Button(
                            onClick = {
                                onAcceptSos(req.id, responderName, roleLabel, viewerRole, responderNote)
                                responderNote = ""
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = SafeGreen),
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp),
                        ) {
                            Text(
                                text = if (viewerRole == SosResponderRole.VERIFIED_VOLUNTEER && item.requiresVolunteerAcceptanceFirst) {
                                    "Accept & Unlock Pin"
                                } else {
                                    "Accept (Help on the way)"
                                },
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                    OutlinedButton(
                        onClick = { onResolveSos(req.id) },
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 46.dp),
                    ) {
                        Text("Mark SOS Resolved (Stops location sharing)")
                    }
                }

                OutlinedButton(
                    onClick = onCall112Click,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Icon(Icons.Default.Phone, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("Call 112 (Government connection not configured)")
                }
            }
        }
    }
}

/**
 * Honest Simulated 112 Call Dialog used ONLY in demo/emulator mode so no real call is ever started.
 * On physical Android devices, Call 112 opens the native phone dialer with 112 via Intent.ACTION_DIAL.
 */
@Composable
fun SimulatedCall112Dialog(
    language: AppLanguage,
    onDismiss: () -> Unit,
) {
    var simulatedActive by remember { mutableStateOf(false) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Icon(Icons.Default.Phone, contentDescription = null, tint = DangerRed)
                Text(
                    text = if (language == AppLanguage.KN) "112 ತುರ್ತು ಕರೆ (ಪ್ರದರ್ಶನ)" else "Call 112 — Demo / Emulator Mode",
                    fontWeight = FontWeight.Bold,
                )
            }
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Demo / Emulator mode detected — no real emergency call is being placed.",
                    style = MaterialTheme.typography.bodyMedium,
                    fontWeight = FontWeight.Bold,
                    color = WarningAmberText,
                )
                Text(
                    text = "On a real Android phone, tapping Call 112 opens the device phone dialer pre-filled with 112 using ACTION_DIAL (never auto-calling).",
                    style = MaterialTheme.typography.bodySmall,
                    color = Color(0xFF475569),
                )
                if (simulatedActive) {
                    Surface(
                        color = DangerContainer,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(14.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(48.dp)
                                    .background(DangerRed, CircleShape),
                                contentAlignment = Alignment.Center,
                            ) {
                                Icon(Icons.Default.Phone, contentDescription = null, tint = Color.White)
                            }
                            Text(
                                text = "SIMULATED 112 CALL SCREEN (DEMO ONLY)",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.ExtraBold,
                                color = DangerOnContainer,
                            )
                            Text(
                                text = "112 · No real call placed",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = { simulatedActive = !simulatedActive },
                colors = ButtonDefaults.buttonColors(
                    containerColor = if (simulatedActive) NavyPrimary else DangerRed,
                ),
            ) {
                Text(if (simulatedActive) "End simulated call" else "Simulate 112 call screen")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Close")
            }
        },
    )
}
