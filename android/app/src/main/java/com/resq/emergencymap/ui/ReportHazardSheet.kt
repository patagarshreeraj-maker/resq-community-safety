package com.resq.emergencymap.ui

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.core.content.FileProvider
import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.HazardReportCategory
import com.resq.emergencymap.data.HazardReportDraft
import com.resq.emergencymap.data.HazardReportFlowStep
import com.resq.emergencymap.data.HazardReportLogic
import com.resq.emergencymap.data.HazardReportStatus
import com.resq.emergencymap.data.HazardReportValidationErrors
import com.resq.emergencymap.data.PrivateReportMedia
import com.resq.emergencymap.data.PublicPendingReportPin
import com.resq.emergencymap.data.ResidentHazardReport
import com.resq.emergencymap.data.RoadIntersection
import com.resq.emergencymap.ui.theme.BorderOutline
import com.resq.emergencymap.ui.theme.DangerContainer
import com.resq.emergencymap.ui.theme.DangerOnContainer
import com.resq.emergencymap.ui.theme.DangerRed
import com.resq.emergencymap.ui.theme.NavyPrimary
import com.resq.emergencymap.ui.theme.SafeGreen
import com.resq.emergencymap.ui.theme.SafeGreenBg
import com.resq.emergencymap.ui.theme.SurfaceCanvas
import com.resq.emergencymap.ui.theme.TealSecondary
import com.resq.emergencymap.ui.theme.WarningAmberBg
import com.resq.emergencymap.ui.theme.WarningAmberText
import java.io.File
import java.util.Locale

private fun createPrivateReportFileUri(context: Context, prefix: String, extension: String): Pair<Uri, String> {
    val dir = File(context.filesDir, "private_reports").apply { mkdirs() }
    val fileName = "${prefix}_${System.currentTimeMillis()}.$extension"
    val file = File(dir, fileName)
    val uri = FileProvider.getUriForFile(
        context,
        "${context.packageName}.fileprovider",
        file,
    )
    return uri to fileName
}

private fun copyUriToPrivateReportFile(
    context: Context,
    sourceUri: Uri,
    prefix: String,
    fallbackExtension: String,
): Pair<Uri, String> {
    val displayName = resolveDisplayName(context, sourceUri, "${prefix}_${System.currentTimeMillis()}.$fallbackExtension")
    val ext = displayName.substringAfterLast('.', fallbackExtension).ifBlank { fallbackExtension }
    return runCatching {
        val dir = File(context.filesDir, "private_reports").apply { mkdirs() }
        val file = File(dir, "${prefix}_${System.currentTimeMillis()}.$ext")
        context.contentResolver.openInputStream(sourceUri)?.use { input ->
            file.outputStream().use { output -> input.copyTo(output) }
        }
        val privateUri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file,
        )
        privateUri to displayName
    }.getOrDefault(sourceUri to displayName)
}

private fun resolveDisplayName(context: Context, uri: Uri, fallback: String): String {
    return runCatching {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { cursor ->
            if (cursor.moveToFirst()) {
                val idx = cursor.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                if (idx >= 0) cursor.getString(idx) else fallback
            } else {
                fallback
            }
        } ?: fallback
    }.getOrDefault(fallback)
}

@Composable
fun ReportHazardDialog(
    language: AppLanguage,
    step: HazardReportFlowStep,
    draft: HazardReportDraft,
    savedReport: ResidentHazardReport?,
    manualLandmarks: List<RoadIntersection>,
    gpsFeedbackMessage: String?,
    onSelectCategory: (HazardReportCategory) -> Unit,
    onUpdateDescription: (String) -> Unit,
    onSetPrivatePhoto: (PrivateReportMedia?) -> Unit,
    onSetPrivateVideoClip: (PrivateReportMedia?) -> Unit,
    onPickLocationOnMap: () -> Unit,
    onRequestMyLocationForIncident: () -> Unit,
    onSelectManualLandmark: (RoadIntersection) -> Unit,
    onSaveDraft: () -> Unit,
    onProceedToReview: () -> Unit,
    onBackToEdit: () -> Unit,
    onSaveDemoReport: () -> Unit,
    onViewPinOnMap: (ResidentHazardReport) -> Unit,
    onOpenInMyReports: (ResidentHazardReport) -> Unit,
    onReportAnother: () -> Unit,
    onDismiss: () -> Unit,
) {
    val isKn = language == AppLanguage.KN
    val context = LocalContext.current
    var validationErrors by remember { mutableStateOf(HazardReportValidationErrors()) }
    var mediaError by remember { mutableStateOf<String?>(null) }
    var showLandmarks by remember { mutableStateOf(false) }

    var pendingPhotoTarget by remember { mutableStateOf<Pair<Uri, String>?>(null) }
    var pendingVideoTarget by remember { mutableStateOf<Pair<Uri, String>?>(null) }

    val takePhotoLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.TakePicture(),
    ) { success ->
        val target = pendingPhotoTarget
        pendingPhotoTarget = null
        if (success && target != null) {
            mediaError = null
            onSetPrivatePhoto(
                PrivateReportMedia(
                    isVideoClip = false,
                    displayName = target.second,
                    localUriString = target.first.toString(),
                    isPrivateToReport = true,
                )
            )
        }
    }

    val pickPhotoLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia(),
    ) { uri ->
        if (uri != null) {
            mediaError = null
            val (privateUri, displayName) = copyUriToPrivateReportFile(context, uri, "hazard_photo", "jpg")
            onSetPrivatePhoto(
                PrivateReportMedia(
                    isVideoClip = false,
                    displayName = displayName,
                    localUriString = privateUri.toString(),
                    isPrivateToReport = true,
                )
            )
        }
    }

    val captureVideoLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CaptureVideo(),
    ) { success ->
        val target = pendingVideoTarget
        pendingVideoTarget = null
        if (success && target != null) {
            mediaError = null
            onSetPrivateVideoClip(
                PrivateReportMedia(
                    isVideoClip = true,
                    displayName = target.second,
                    localUriString = target.first.toString(),
                    durationLimitNote = "Short recorded clip (not live streaming)",
                    isPrivateToReport = true,
                )
            )
        }
    }

    val pickVideoLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia(),
    ) { uri ->
        if (uri != null) {
            mediaError = null
            val (privateUri, displayName) = copyUriToPrivateReportFile(context, uri, "hazard_clip", "mp4")
            onSetPrivateVideoClip(
                PrivateReportMedia(
                    isVideoClip = true,
                    displayName = displayName,
                    localUriString = privateUri.toString(),
                    durationLimitNote = "Short recorded clip (not live streaming)",
                    isPrivateToReport = true,
                )
            )
        }
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.95f)
                .heightIn(max = 720.dp),
            shape = RoundedCornerShape(20.dp),
            color = Color.White,
            shadowElevation = 8.dp,
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(NavyPrimary)
                        .padding(horizontal = 16.dp, vertical = 14.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (isKn) {
                                "ಪ್ರದರ್ಶನ ವರದಿ — ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗುತ್ತದೆ"
                            } else {
                                "DEMO REPORT — saved locally on this device only"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFFFDE68A),
                        )
                        Text(
                            text = when (step) {
                                HazardReportFlowStep.FORM ->
                                    if (isKn) "ಅಪಾಯವನ್ನು ವರದಿ ಮಾಡಿ" else "Report a hazard"
                                HazardReportFlowStep.REVIEW ->
                                    if (isKn) "ನಿಮ್ಮ ವರದಿ ಪರಿಶೀಲಿಸಿ" else "Review your hazard report"
                                HazardReportFlowStep.CONFIRMED ->
                                    if (isKn) "ವರದಿ ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗಿದೆ (ಪ್ರದರ್ಶನ)" else "Report saved locally (Demo)"
                            },
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = Color.White,
                        )
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = Color.White)
                    }
                }

                // Body
                Column(
                    modifier = Modifier
                        .weight(1f, fill = false)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    when (step) {
                        HazardReportFlowStep.FORM -> {
                            if (validationErrors.hasErrors) {
                                Surface(
                                    color = DangerContainer,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Column(
                                        modifier = Modifier.padding(12.dp),
                                        verticalArrangement = Arrangement.spacedBy(4.dp),
                                    ) {
                                        Text(
                                            text = "Please fix these items before reviewing:",
                                            style = MaterialTheme.typography.labelLarge,
                                            fontWeight = FontWeight.Bold,
                                            color = DangerOnContainer,
                                        )
                                        validationErrors.categoryError?.let {
                                            Text("• $it", style = MaterialTheme.typography.bodySmall, color = DangerOnContainer)
                                        }
                                        validationErrors.locationError?.let {
                                            Text("• $it", style = MaterialTheme.typography.bodySmall, color = DangerOnContainer)
                                        }
                                        validationErrors.descriptionError?.let {
                                            Text("• $it", style = MaterialTheme.typography.bodySmall, color = DangerOnContainer)
                                        }
                                    }
                                }
                            }

                            // 1. Categories
                            Text(
                                text = if (isKn) "1. ಯಾವ ಅಪಾಯವನ್ನು ವರದಿ ಮಾಡುತ್ತಿದ್ದೀರಿ? *" else "1. What hazard are you reporting? *",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                HazardReportCategory.entries.forEach { category ->
                                    val selected = draft.category == category
                                    Surface(
                                        shape = RoundedCornerShape(12.dp),
                                        color = if (selected) Color(0xFFEFF6FF) else SurfaceCanvas,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .border(
                                                width = if (selected) 2.dp else 1.dp,
                                                color = if (selected) NavyPrimary else BorderOutline,
                                                shape = RoundedCornerShape(12.dp),
                                            )
                                            .clickable {
                                                onSelectCategory(category)
                                                validationErrors = validationErrors.copy(categoryError = null)
                                            },
                                    ) {
                                        Column(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .heightIn(min = 54.dp)
                                                .padding(horizontal = 14.dp, vertical = 10.dp),
                                            verticalArrangement = Arrangement.Center,
                                        ) {
                                            Text(
                                                text = category.labelFor(language),
                                                style = MaterialTheme.typography.bodyMedium,
                                                fontWeight = FontWeight.Bold,
                                                color = NavyPrimary,
                                            )
                                            Text(
                                                text = category.helperFor(language),
                                                style = MaterialTheme.typography.bodySmall,
                                                color = Color(0xFF475569),
                                            )
                                        }
                                    }
                                }
                            }

                            HorizontalDivider()

                            // 2. Incident Location
                            Text(
                                text = if (isKn) "2. ಅಪಾಯದ ಸ್ಥಳವನ್ನು ನಕ್ಷೆಯಲ್ಲಿ ಗುರುತಿಸಿ *" else "2. Incident location on the map *",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )

                            Surface(
                                color = WarningAmberBg,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text(
                                    text = if (isKn) {
                                        "ಇದು ಅಪಾಯ ನಡೆದ ಸ್ಥಳ — ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳಕ್ಕಿಂತ ಭಿನ್ನವಾಗಿರಬಹುದು. ನಕ್ಷೆಯಲ್ಲಿ ಪಿನ್ ಇರಿಸಿ ಅಥವಾ ಸರಿಹೊಂದಿಸಿ."
                                    } else {
                                        "This is the incident location — it may differ from where you are standing. Place or adjust the pin on the existing map."
                                    },
                                    style = MaterialTheme.typography.bodySmall,
                                    fontWeight = FontWeight.SemiBold,
                                    color = WarningAmberText,
                                    modifier = Modifier.padding(12.dp),
                                )
                            }

                            if (draft.incidentLocation != null) {
                                Surface(
                                    color = SurfaceCanvas,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
                                ) {
                                    Row(
                                        modifier = Modifier.padding(12.dp),
                                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                    ) {
                                        Icon(
                                            Icons.Default.LocationOn,
                                            contentDescription = null,
                                            tint = WarningAmberText,
                                        )
                                        Column {
                                            Text(
                                                text = draft.incidentLocationLabel,
                                                style = MaterialTheme.typography.bodyMedium,
                                                fontWeight = FontWeight.Bold,
                                                color = NavyPrimary,
                                            )
                                            Text(
                                                text = String.format(
                                                    Locale.US,
                                                    "%.4f, %.4f",
                                                    draft.incidentLocation.lat,
                                                    draft.incidentLocation.lng,
                                                ),
                                                style = MaterialTheme.typography.labelSmall,
                                                color = Color(0xFF475569),
                                            )
                                        }
                                    }
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Button(
                                    onClick = {
                                        validationErrors = validationErrors.copy(locationError = null)
                                        onPickLocationOnMap()
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = NavyPrimary),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .weight(1f)
                                        .heightIn(min = 48.dp),
                                ) {
                                    Icon(Icons.Default.LocationOn, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text(
                                        if (draft.incidentLocation != null) "Adjust pin" else "Place pin on map",
                                        fontWeight = FontWeight.Bold,
                                    )
                                }

                                OutlinedButton(
                                    onClick = onRequestMyLocationForIncident,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.heightIn(min = 48.dp),
                                ) {
                                    Icon(Icons.Default.MyLocation, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Use my location", fontWeight = FontWeight.Bold)
                                }
                            }

                            if (!gpsFeedbackMessage.isNullOrBlank()) {
                                Text(
                                    text = gpsFeedbackMessage,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = WarningAmberText,
                                    fontWeight = FontWeight.SemiBold,
                                )
                            }

                            TextButton(onClick = { showLandmarks = !showLandmarks }) {
                                Text(
                                    if (showLandmarks) "Hide nearby landmarks" else "Or choose a nearby landmark manually",
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                            if (showLandmarks) {
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    manualLandmarks.forEach { landmark ->
                                        OutlinedButton(
                                            onClick = {
                                                onSelectManualLandmark(landmark)
                                                validationErrors = validationErrors.copy(locationError = null)
                                                showLandmarks = false
                                            },
                                            shape = RoundedCornerShape(10.dp),
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .heightIn(min = 46.dp),
                                        ) {
                                            Text(landmark.name, modifier = Modifier.fillMaxWidth())
                                        }
                                    }
                                }
                            }

                            HorizontalDivider()

                            // 3. Optional Short Description
                            Text(
                                text = if (isKn) "3. ಚಿಕ್ಕ ವಿವರಣೆ (ಐಚ್ಛಿಕ)" else "3. Short description (optional)",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                            OutlinedTextField(
                                value = draft.description,
                                onValueChange = {
                                    onUpdateDescription(it)
                                    validationErrors = validationErrors.copy(descriptionError = null)
                                },
                                placeholder = { Text("Example: Knee-deep water across the road near bus stop") },
                                supportingText = {
                                    Text("${draft.description.length} / ${HazardReportLogic.MAX_DESCRIPTION_LENGTH}")
                                },
                                minLines = 2,
                                maxLines = 4,
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(12.dp),
                            )

                            HorizontalDivider()

                            // 4. Optional Private Photo & Short Recorded Video Clip (NOT live streaming)
                            Text(
                                text = if (isKn) "4. ಫೋಟೋ ಮತ್ತು ಚಿಕ್ಕ ರೆಕಾರ್ಡ್ ವೀಡಿಯೊ (ಐಚ್ಛಿಕ)" else "4. Photo & short recorded video clip (optional)",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Default.Lock, contentDescription = null, tint = TealSecondary, modifier = Modifier.size(16.dp))
                                Text(
                                    text = "Private to this report — never shown publicly on the map. Video is a short recorded clip (not live streaming).",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color(0xFF475569),
                                )
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                OutlinedButton(
                                    onClick = {
                                        runCatching {
                                            val target = createPrivateReportFileUri(context, "hazard_photo", "jpg")
                                            pendingPhotoTarget = target
                                            takePhotoLauncher.launch(target.first)
                                        }.onFailure {
                                            mediaError = "Could not open camera. You can choose an existing photo instead."
                                        }
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .weight(1f)
                                        .heightIn(min = 48.dp),
                                ) {
                                    Icon(Icons.Default.CameraAlt, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Take photo", fontWeight = FontWeight.Bold)
                                }

                                OutlinedButton(
                                    onClick = {
                                        pickPhotoLauncher.launch(
                                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                        )
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .weight(1f)
                                        .heightIn(min = 48.dp),
                                ) {
                                    Text("Pick photo", fontWeight = FontWeight.Bold)
                                }
                            }

                            draft.privatePhoto?.let { photo ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(SurfaceCanvas, RoundedCornerShape(10.dp))
                                        .padding(horizontal = 12.dp, vertical = 8.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = "Photo: ${photo.displayName} (Private)",
                                        style = MaterialTheme.typography.bodySmall,
                                        fontWeight = FontWeight.SemiBold,
                                        modifier = Modifier.weight(1f),
                                    )
                                    IconButton(onClick = { onSetPrivatePhoto(null) }) {
                                        Icon(Icons.Default.Delete, contentDescription = "Remove photo", tint = DangerRed)
                                    }
                                }
                            }

                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                OutlinedButton(
                                    onClick = {
                                        runCatching {
                                            val target = createPrivateReportFileUri(context, "hazard_clip", "mp4")
                                            pendingVideoTarget = target
                                            captureVideoLauncher.launch(target.first)
                                        }.onFailure {
                                            mediaError = "Could not open video recorder. You can attach a short saved clip instead."
                                        }
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .weight(1f)
                                        .heightIn(min = 48.dp),
                                ) {
                                    Icon(Icons.Default.Videocam, contentDescription = null, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Record clip", fontWeight = FontWeight.Bold)
                                }

                                OutlinedButton(
                                    onClick = {
                                        pickVideoLauncher.launch(
                                            PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.VideoOnly)
                                        )
                                    },
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .weight(1f)
                                        .heightIn(min = 48.dp),
                                ) {
                                    Text("Attach clip", fontWeight = FontWeight.Bold)
                                }
                            }

                            draft.privateVideoClip?.let { video ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(SurfaceCanvas, RoundedCornerShape(10.dp))
                                        .padding(horizontal = 12.dp, vertical = 8.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = "Recorded clip: ${video.displayName} (Private, not live)",
                                        style = MaterialTheme.typography.bodySmall,
                                        fontWeight = FontWeight.SemiBold,
                                        modifier = Modifier.weight(1f),
                                    )
                                    IconButton(onClick = { onSetPrivateVideoClip(null) }) {
                                        Icon(Icons.Default.Delete, contentDescription = "Remove video clip", tint = DangerRed)
                                    }
                                }
                            }

                            mediaError?.let {
                                Text(it, style = MaterialTheme.typography.bodySmall, color = DangerRed, fontWeight = FontWeight.SemiBold)
                            }
                        }

                        HazardReportFlowStep.REVIEW -> {
                            Surface(
                                color = WarningAmberBg,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    Icon(Icons.Default.Warning, contentDescription = null, tint = WarningAmberText)
                                    Text(
                                        text = "Local demo save only — this will NOT be sent to a server, Panchayat, or emergency service, and will NOT automatically trigger an alert or block a road.",
                                        style = MaterialTheme.typography.bodySmall,
                                        fontWeight = FontWeight.Bold,
                                        color = WarningAmberText,
                                    )
                                }
                            }

                            Card(
                                colors = CardDefaults.cardColors(containerColor = SurfaceCanvas),
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Column(
                                    modifier = Modifier.padding(14.dp),
                                    verticalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Text("Category", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                                    Text(
                                        text = draft.category?.labelFor(language) ?: "Not selected",
                                        style = MaterialTheme.typography.titleSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = NavyPrimary,
                                    )
                                    HorizontalDivider()
                                    Text("Incident location (may differ from your location)", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                                    Text(
                                        text = draft.incidentLocationLabel,
                                        style = MaterialTheme.typography.bodyMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = NavyPrimary,
                                    )
                                    HorizontalDivider()
                                    Text("Short description", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                                    Text(
                                        text = draft.description.ifBlank { "No description added." },
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = NavyPrimary,
                                    )
                                    HorizontalDivider()
                                    Text("Private media (never shown publicly on map)", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                                    Text(
                                        text = buildList {
                                            draft.privatePhoto?.let { add("Photo: ${it.displayName}") }
                                            draft.privateVideoClip?.let { add("Recorded clip: ${it.displayName} (not live)") }
                                        }.ifEmpty { listOf("No photo or video clip attached.") }.joinToString("\n"),
                                        style = MaterialTheme.typography.bodySmall,
                                        color = NavyPrimary,
                                    )
                                }
                            }
                        }

                        HazardReportFlowStep.CONFIRMED -> {
                            if (savedReport != null) {
                                Surface(
                                    color = SafeGreenBg,
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Row(
                                        modifier = Modifier.padding(14.dp),
                                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    ) {
                                        Icon(Icons.Default.CheckCircle, contentDescription = null, tint = SafeGreen)
                                        Column {
                                            Text(
                                                text = "Saved locally as demo data",
                                                style = MaterialTheme.typography.titleSmall,
                                                fontWeight = FontWeight.Bold,
                                                color = Color(0xFF14532D),
                                            )
                                            Spacer(Modifier.height(4.dp))
                                            Text(
                                                text = "Not sent to authorities. This report was saved only on this device and has not been sent to any server, Panchayat, or emergency service.",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = Color(0xFF166534),
                                            )
                                        }
                                    }
                                }

                                Surface(
                                    color = NavyPrimary,
                                    shape = RoundedCornerShape(14.dp),
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Column(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(16.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                    ) {
                                        Text(
                                            text = "Local report code",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = Color(0xFFCBD5E1),
                                        )
                                        Text(
                                            text = savedReport.reportCode,
                                            style = MaterialTheme.typography.headlineSmall,
                                            fontFamily = FontFamily.Monospace,
                                            fontWeight = FontWeight.Bold,
                                            color = Color(0xFFFDE68A),
                                        )
                                        Text(
                                            text = "Map pin status: Pending review",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = Color.White,
                                        )
                                    }
                                }

                                Text(
                                    text = "• Marked \"Pending review\" on the map.\n• Does not automatically trigger an alert or block a road.\n• Attached media stays private to this report and is not shown publicly on the map.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = NavyPrimary,
                                )
                            }
                        }
                    }
                }

                HorizontalDivider()

                // Footer Actions
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(14.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    when (step) {
                        HazardReportFlowStep.FORM -> {
                            OutlinedButton(
                                onClick = onSaveDraft,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.heightIn(min = 48.dp),
                            ) {
                                Text(if (isKn) "ಕರಡು ಉಳಿಸಿ" else "Save draft", fontWeight = FontWeight.Bold)
                            }
                            Button(
                                onClick = {
                                    val nextErrors = HazardReportLogic.validateDraft(draft)
                                    validationErrors = nextErrors
                                    if (!nextErrors.hasErrors) {
                                        onProceedToReview()
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp),
                            ) {
                                Text("Review report", fontWeight = FontWeight.Bold)
                            }
                        }

                        HazardReportFlowStep.REVIEW -> {
                            OutlinedButton(
                                onClick = onBackToEdit,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.heightIn(min = 48.dp),
                            ) {
                                Text("Edit", fontWeight = FontWeight.Bold)
                            }
                            Button(
                                onClick = onSaveDemoReport,
                                colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .heightIn(min = 48.dp),
                            ) {
                                Text("Save demo report", fontWeight = FontWeight.Bold)
                            }
                        }

                        HazardReportFlowStep.CONFIRMED -> {
                            if (savedReport != null) {
                                OutlinedButton(
                                    onClick = { onOpenInMyReports(savedReport) },
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.heightIn(min = 48.dp),
                                ) {
                                    Text(if (isKn) "ನನ್ನ ವರದಿಗಳು" else "My Reports", fontWeight = FontWeight.Bold)
                                }
                                Button(
                                    onClick = { onViewPinOnMap(savedReport) },
                                    colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier
                                        .weight(1f)
                                        .heightIn(min = 48.dp),
                                ) {
                                    Text("View pin on map", fontWeight = FontWeight.Bold)
                                }
                            } else {
                                OutlinedButton(
                                    onClick = onReportAnother,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.heightIn(min = 48.dp),
                                ) {
                                    Text("Report another", fontWeight = FontWeight.Bold)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/**
 * Public map detail bottom sheet for a resident report pin (Unverified, Verified, or Resolved).
 * Strictly consumes PublicPendingReportPin so submitted photos/videos are NEVER rendered on the map.
 */
@Composable
fun PendingReviewPinDetailContent(
    pin: PublicPendingReportPin,
    language: AppLanguage,
    onClose: () -> Unit,
) {
    val isVerified = pin.isVerified || pin.status == HazardReportStatus.VERIFIED
    val isResolved = pin.status == HazardReportStatus.RESOLVED
    val accentColor = when {
        isVerified -> DangerRed
        isResolved -> TealSecondary
        else -> WarningAmberText
    }
    val statusHeading = when {
        isVerified -> if (language == AppLanguage.KN) "ದೃಢೀಕರಿಸಿದ ವರದಿ" else "Verified report"
        isResolved -> if (language == AppLanguage.KN) "ಪರಿಹರಿಸಲಾಗಿದೆ" else "Resolved"
        else -> if (language == AppLanguage.KN) "ದೃಢೀಕರಿಸಿಲ್ಲ · ${pin.statusLabelKn}" else "Unverified · ${pin.statusLabelEn}"
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 20.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(6.dp),
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f),
            ) {
                Icon(
                    imageVector = if (isVerified || isResolved) Icons.Default.CheckCircle else Icons.Default.Schedule,
                    contentDescription = null,
                    tint = accentColor,
                    modifier = Modifier.size(18.dp),
                )
                Text(
                    text = "$statusHeading · ${pin.reportCode} · ${pin.createdAtLabel}",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight.Bold,
                    color = accentColor,
                )
            }
            IconButton(onClick = onClose) {
                Icon(Icons.Default.Close, contentDescription = "Close")
            }
        }

        Text(
            text = pin.category.labelFor(language),
            style = MaterialTheme.typography.titleLarge,
            fontWeight = FontWeight.Bold,
            color = NavyPrimary,
        )
        Text(
            text = pin.incidentLocationLabel,
            style = MaterialTheme.typography.bodyMedium,
            color = Color(0xFF475569),
        )

        Surface(
            color = when {
                isVerified -> DangerContainer
                isResolved -> SafeGreenBg
                else -> WarningAmberBg
            },
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                Text(
                    text = when {
                        isVerified -> buildString {
                            append("Verified in local coordinator prototype")
                            pin.reviewedByLabel?.let { append(" by $it") }
                            pin.reviewedAtLabel?.let { append(" ($it)") }
                            append(". Does not automatically send public alerts, SMS, cell broadcasts, or emergency-service requests.")
                        }
                        isResolved -> buildString {
                            append("Marked Resolved in local prototype")
                            pin.reviewedByLabel?.let { append(" by $it") }
                            pin.reviewedAtLabel?.let { append(" ($it)") }
                            append(".")
                        }
                        else -> "Unverified · Pending review (Local demo only) — not sent to authorities, Panchayat, or emergency services. Does not automatically trigger alerts or block roads."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    fontWeight = FontWeight.SemiBold,
                    color = when {
                        isVerified -> DangerOnContainer
                        isResolved -> SafeGreen
                        else -> WarningAmberText
                    },
                )
                pin.reviewReason?.let { note ->
                    Text(
                        text = "Review note: $note",
                        style = MaterialTheme.typography.labelSmall,
                        color = NavyPrimary,
                    )
                }
            }
        }

        if (pin.description.isNotBlank()) {
            Surface(
                color = SurfaceCanvas,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Column(modifier = Modifier.padding(12.dp)) {
                    Text("Resident note", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                    Text(pin.description, style = MaterialTheme.typography.bodyMedium, color = NavyPrimary)
                }
            }
        }

        Surface(
            color = SurfaceCanvas,
            shape = RoundedCornerShape(12.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
        ) {
            Row(
                modifier = Modifier.padding(12.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(Icons.Default.Lock, contentDescription = null, tint = TealSecondary, modifier = Modifier.size(18.dp))
                Text(
                    text = if (pin.hasPrivatePhoto || pin.hasPrivateVideoClip) {
                        "Submitted photo/video media is kept private to this report and authorized coordinator review — never shown publicly on the map."
                    } else {
                        "No media attached. Any submitted media stays private to the report."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = Color(0xFF475569),
                )
            }
        }

        Spacer(Modifier.height(10.dp))
    }
}
