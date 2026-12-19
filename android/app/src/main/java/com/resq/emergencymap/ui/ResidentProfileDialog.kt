package com.resq.emergencymap.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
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
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.EmergencyContact
import com.resq.emergencymap.data.ResidentSosProfile
import com.resq.emergencymap.data.VillagePanchayatArea
import com.resq.emergencymap.ui.theme.BorderOutline
import com.resq.emergencymap.ui.theme.DangerRed
import com.resq.emergencymap.ui.theme.NavyPrimary
import com.resq.emergencymap.ui.theme.SafeGreen
import com.resq.emergencymap.ui.theme.SafeGreenBg
import com.resq.emergencymap.ui.theme.SurfaceCanvas
import com.resq.emergencymap.ui.theme.TealSecondary
import com.resq.emergencymap.ui.theme.WarningAmberBg
import com.resq.emergencymap.ui.theme.WarningAmberText

/**
 * Unified Resident Profile, Preferences & Permissions Transparency Dialog.
 * Covers:
 * - Preferred language (English / Kannada, persisted across restarts)
 * - Default Village / Gram Panchayat (used by Alerts inbox by default)
 * - Name, callback number & optional medical/accessibility note with explicit SOS sharing toggles
 * - Trusted SOS contacts & per-contact exact-location toggle
 * - Plain-language explanation of when ResQ asks for Location, Contacts, Photos, and Videos
 */
@Composable
fun ResidentProfileDialog(
    language: AppLanguage,
    profile: ResidentSosProfile,
    contacts: List<EmergencyContact>,
    areas: List<VillagePanchayatArea>,
    areaSelection: AlertAreaSelection,
    onSelectLanguage: (AppLanguage) -> Unit,
    onSelectDefaultVillage: (String) -> Unit,
    onSaveProfile: (ResidentSosProfile) -> Unit,
    onSaveContact: (EmergencyContact) -> Unit,
    onAddTrustedContact: (name: String, relationship: String, phone: String, shareExact: Boolean) -> Unit,
    onDeleteContact: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    val isKn = language == AppLanguage.KN

    var fullName by remember(profile) { mutableStateOf(profile.fullName) }
    var callbackNumber by remember(profile) { mutableStateOf(profile.callbackNumber) }
    var medicalNote by remember(profile) { mutableStateOf(profile.medicalOrAccessibilityNote) }
    var shareName by remember(profile) { mutableStateOf(profile.shareNameInSos) }
    var sharePhone by remember(profile) { mutableStateOf(profile.shareCallbackNumberInSos) }
    var shareMedical by remember(profile) { mutableStateOf(profile.shareMedicalNoteInSos) }
    var savedNotice by remember { mutableStateOf(false) }

    var showAddContact by remember { mutableStateOf(false) }
    var newName by remember { mutableStateOf("") }
    var newRelation by remember { mutableStateOf("Family") }
    var newPhone by remember { mutableStateOf("") }
    var newShareExact by remember { mutableStateOf(true) }

    val trustedContacts = remember(contacts) { contacts.filter { it.isTrustedSosContact } }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Column {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(Icons.Default.Person, contentDescription = null, tint = TealSecondary)
                    Text(
                        text = if (isKn) "ನನ್ನ ವಿವರಗಳು ಮತ್ತು ಆದ್ಯತೆಗಳು" else "Resident Profile & Preferences",
                        fontWeight = FontWeight.Bold,
                    )
                }
                Text(
                    text = if (isKn) {
                        "ಈ ಫೋನ್‌ನಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗಿದೆ · ಆಫ್‌ಲೈನ್ ಲಭ್ಯ"
                    } else {
                        "Saved locally on this phone · Always available offline"
                    },
                    style = MaterialTheme.typography.labelSmall,
                    color = TealSecondary,
                )
            }
        },
        text = {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(max = 540.dp)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                // 1. Preferred Language
                Text(
                    text = if (isKn) "ಆದ್ಯತೆಯ ಭಾಷೆ" else "Preferred language",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    FilterChip(
                        selected = language == AppLanguage.EN,
                        onClick = { onSelectLanguage(AppLanguage.EN) },
                        label = { Text("English", fontWeight = FontWeight.Bold) },
                        modifier = Modifier.weight(1f),
                    )
                    FilterChip(
                        selected = language == AppLanguage.KN,
                        onClick = { onSelectLanguage(AppLanguage.KN) },
                        label = { Text("ಕನ್ನಡ", fontWeight = FontWeight.Bold) },
                        modifier = Modifier.weight(1f),
                    )
                }

                // 2. Default Village / Gram Panchayat
                HorizontalDivider(color = BorderOutline)
                Text(
                    text = if (isKn) "ಮುಖ್ಯ ಗ್ರಾಮ / ಗ್ರಾಮ ಪಂಚಾಯತ್" else "Default Village / Gram Panchayat",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                Text(
                    text = if (isKn) {
                        "ತುರ್ತು ಎಚ್ಚರಿಕೆಗಳ ಇನ್‌ಬಾಕ್ಸ್ ಪೂರ್ವನಿಯೋಜಿತವಾಗಿ ಈ ಗ್ರಾಮದ ಎಚ್ಚರಿಕೆಗಳನ್ನು ತೋರಿಸುತ್ತದೆ."
                    } else {
                        "Emergency Alerts open to this village/Panchayat by default — works even if location permission is denied."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = Color(0xFF475569),
                )
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    areas.forEach { area ->
                        val isSelected = areaSelection.primaryAreaId == area.id
                        Surface(
                            onClick = { onSelectDefaultVillage(area.id) },
                            color = if (isSelected) SafeGreenBg else SurfaceCanvas,
                            shape = RoundedCornerShape(10.dp),
                            border = BorderStroke(
                                width = if (isSelected) 2.dp else 1.dp,
                                color = if (isSelected) TealSecondary else BorderOutline,
                            ),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = area.displayName(language),
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = NavyPrimary,
                                    )
                                    Text(
                                        text = area.displayPanchayat(language),
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Color(0xFF475569),
                                    )
                                }
                                if (isSelected) {
                                    Icon(
                                        imageVector = Icons.Default.LocationOn,
                                        contentDescription = "Selected village",
                                        tint = TealSecondary,
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                            }
                        }
                    }
                }

                // 3. Name, Callback Number & Opt-In SOS Sharing
                HorizontalDivider(color = BorderOutline)
                Text(
                    text = if (isKn) "ನಿಮ್ಮ ಹೆಸರು ಮತ್ತು ಕರೆ ಸಂಖ್ಯೆ" else "Name & Callback Number",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                OutlinedTextField(
                    value = fullName,
                    onValueChange = {
                        fullName = it
                        savedNotice = false
                    },
                    label = { Text(if (isKn) "ನಿಮ್ಮ ಹೆಸರು" else "Your name") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = callbackNumber,
                    onValueChange = {
                        callbackNumber = it
                        savedNotice = false
                    },
                    label = { Text(if (isKn) "ಮರಳಿ ಕರೆ ಮಾಡುವ ಸಂಖ್ಯೆ" else "Callback phone number") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                OutlinedTextField(
                    value = medicalNote,
                    onValueChange = {
                        medicalNote = it
                        savedNotice = false
                    },
                    label = { Text(if (isKn) "ವೈದ್ಯಕೀಯ / ಸಹಾಯ ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ)" else "Medical / accessibility note (Optional)") },
                    modifier = Modifier.fillMaxWidth(),
                )

                Text(
                    text = "Only checked items below are included when you start SOS:",
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(
                        checked = shareName,
                        onCheckedChange = {
                            shareName = it
                            savedNotice = false
                        },
                    )
                    Text("Share my name in SOS", style = MaterialTheme.typography.bodySmall)
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(
                        checked = sharePhone,
                        onCheckedChange = {
                            sharePhone = it
                            savedNotice = false
                        },
                    )
                    Text("Share my callback number in SOS", style = MaterialTheme.typography.bodySmall)
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(
                        checked = shareMedical,
                        onCheckedChange = {
                            shareMedical = it
                            savedNotice = false
                        },
                    )
                    Text("Share medical/accessibility note in SOS", style = MaterialTheme.typography.bodySmall)
                }

                Button(
                    onClick = {
                        onSaveProfile(
                            ResidentSosProfile(
                                fullName = fullName.trim(),
                                callbackNumber = callbackNumber.trim(),
                                medicalOrAccessibilityNote = medicalNote.trim(),
                                shareNameInSos = shareName,
                                shareCallbackNumberInSos = sharePhone,
                                shareMedicalNoteInSos = shareMedical,
                            )
                        )
                        savedNotice = true
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp),
                ) {
                    Icon(Icons.Default.Check, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(if (isKn) "ವಿವರಗಳನ್ನು ಉಳಿಸಿ" else "Save my details", fontWeight = FontWeight.Bold)
                }
                if (savedNotice) {
                    Text(
                        text = "Saved locally on this phone.",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = SafeGreen,
                    )
                }

                // 4. Trusted SOS Contacts
                HorizontalDivider(color = BorderOutline)
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Trusted SOS Contacts (${trustedContacts.size})",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = NavyPrimary,
                    )
                    TextButton(onClick = { showAddContact = !showAddContact }) {
                        Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.width(4.dp))
                        Text(if (showAddContact) "Cancel" else "Add")
                    }
                }

                if (trustedContacts.isEmpty()) {
                    Surface(color = WarningAmberBg, shape = RoundedCornerShape(10.dp)) {
                        Text(
                            text = "No trusted SOS contacts chosen yet. You can still use SOS and Call 112, or add a family member or neighbor here.",
                            style = MaterialTheme.typography.bodySmall,
                            color = WarningAmberText,
                            modifier = Modifier.padding(10.dp),
                        )
                    }
                }

                if (showAddContact) {
                    Card(colors = CardDefaults.cardColors(containerColor = SurfaceCanvas)) {
                        Column(
                            modifier = Modifier.padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            OutlinedTextField(
                                value = newName,
                                onValueChange = { newName = it },
                                label = { Text("Name") },
                                singleLine = true,
                                modifier = Modifier.fillMaxWidth(),
                            )
                            OutlinedTextField(
                                value = newRelation,
                                onValueChange = { newRelation = it },
                                label = { Text("Relationship (e.g., Family)") },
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
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Checkbox(
                                    checked = newShareExact,
                                    onCheckedChange = { newShareExact = it },
                                )
                                Text("Share exact SOS pin with this contact", style = MaterialTheme.typography.bodySmall)
                            }
                            Button(
                                onClick = {
                                    onAddTrustedContact(newName, newRelation, newPhone, newShareExact)
                                    newName = ""
                                    newRelation = "Family"
                                    newPhone = ""
                                    showAddContact = false
                                },
                                enabled = newName.isNotBlank() && newPhone.trim().length >= 3,
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text("Save trusted contact")
                            }
                        }
                    }
                }

                contacts.forEach { contact ->
                    Card(
                        colors = CardDefaults.cardColors(
                            containerColor = if (contact.isTrustedSosContact) SafeGreenBg.copy(alpha = 0.6f) else SurfaceCanvas,
                        ),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(contact.label, fontWeight = FontWeight.Bold, color = NavyPrimary)
                                    Text(contact.phoneNumber, style = MaterialTheme.typography.bodySmall, color = Color(0xFF475569))
                                }
                                if (!contact.id.startsWith("contact-local") && !contact.id.startsWith("contact-district") && !contact.id.startsWith("contact-shelter")) {
                                    IconButton(onClick = { onDeleteContact(contact.id) }) {
                                        Icon(Icons.Default.Delete, contentDescription = "Remove contact", tint = DangerRed, modifier = Modifier.size(18.dp))
                                    }
                                }
                            }
                            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                FilterChip(
                                    selected = contact.isTrustedSosContact,
                                    onClick = {
                                        val nextTrusted = !contact.isTrustedSosContact
                                        onSaveContact(
                                            contact.copy(
                                                isTrustedSosContact = nextTrusted,
                                                shareExactLocationOnSos = if (nextTrusted) true else false,
                                            )
                                        )
                                    },
                                    label = {
                                        Text(if (contact.isTrustedSosContact) "SOS: On" else "SOS: Off")
                                    },
                                )
                                if (contact.isTrustedSosContact) {
                                    FilterChip(
                                        selected = contact.shareExactLocationOnSos,
                                        onClick = {
                                            onSaveContact(
                                                contact.copy(shareExactLocationOnSos = !contact.shareExactLocationOnSos)
                                            )
                                        },
                                        label = {
                                            Text(if (contact.shareExactLocationOnSos) "Exact pin: On" else "Exact pin: Off")
                                        },
                                    )
                                }
                            }
                        }
                    }
                }

                // 5. Plain-Language Permissions Transparency Card
                HorizontalDivider(color = BorderOutline)
                Surface(
                    color = Color(0xFFEFF6FF),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(Icons.Default.VerifiedUser, contentDescription = null, tint = Color(0xFF1D4ED8), modifier = Modifier.size(18.dp))
                            Text(
                                text = "When ResQ asks for permissions",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFF1E3A8A),
                            )
                        }
                        Text(
                            text = "ResQ never asks for permissions at startup. It only asks when you tap a feature that needs it:",
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFF1E3A8A),
                        )
                        Text(
                            text = "• Location: Only when you tap My location, Start Navigation, Use my location on a hazard report, or start SOS. You can always pick your village or drop a pin manually. Exact SOS location stops immediately on Cancel or Resolve.",
                            style = MaterialTheme.typography.bodySmall,
                            color = NavyPrimary,
                        )
                        Text(
                            text = "• Contacts: ResQ does not read your phonebook automatically. You type trusted contacts here and choose who receives SOS.",
                            style = MaterialTheme.typography.bodySmall,
                            color = NavyPrimary,
                        )
                        Text(
                            text = "• Photos & short video clips: Only when you attach optional media in Report a hazard (clip upload, never live streaming). Kept private to your report until an authorized reviewer approves it.",
                            style = MaterialTheme.typography.bodySmall,
                            color = NavyPrimary,
                        )
                        Spacer(Modifier.height(2.dp))
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(Icons.Default.Lock, contentDescription = null, tint = Color(0xFF1D4ED8), modifier = Modifier.size(14.dp))
                            Text(
                                text = "Local demo mode — profile stays on this device only.",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = Color(0xFF1E3A8A),
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) {
                Text(if (isKn) "ಮುಚ್ಚಿ" else "Done", fontWeight = FontWeight.Bold)
            }
        },
    )
}
