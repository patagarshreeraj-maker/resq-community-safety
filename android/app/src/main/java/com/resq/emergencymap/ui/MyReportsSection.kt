package com.resq.emergencymap.ui

import android.graphics.BitmapFactory
import android.net.Uri
import android.widget.MediaController
import android.widget.VideoView
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.LocationOn
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.ReportProblem
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Videocam
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.HazardReportLogic
import com.resq.emergencymap.data.HazardReportStatus
import com.resq.emergencymap.data.ResidentHazardReport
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
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.util.Locale

@Composable
fun MyReportsSection(
    language: AppLanguage,
    reports: List<ResidentHazardReport>,
    allReportsCount: Int,
    selectedReport: ResidentHazardReport?,
    statusFilter: HazardReportStatus?,
    isOnline: Boolean,
    lastUploadErrorMessage: String? = null,
    onSelectStatusFilter: (HazardReportStatus?) -> Unit,
    onSelectReport: (ResidentHazardReport) -> Unit,
    onBackFromDetail: () -> Unit,
    onOpenNewReport: () -> Unit,
    onViewOnMap: (ResidentHazardReport) -> Unit,
    onResumeDraft: (ResidentHazardReport) -> Unit,
    onTryUploadReport: (ResidentHazardReport) -> Unit = {},
    onChangeDemoStatus: (String, HazardReportStatus) -> Unit,
    onDeleteReport: (ResidentHazardReport) -> Unit,
) {
    if (selectedReport != null) {
        MyReportDetailView(
            report = selectedReport,
            language = language,
            isOnline = isOnline,
            lastUploadErrorMessage = lastUploadErrorMessage,
            onBack = onBackFromDetail,
            onViewOnMap = { onViewOnMap(selectedReport) },
            onResumeDraft = { onResumeDraft(selectedReport) },
            onTryUploadReport = { onTryUploadReport(selectedReport) },
            onChangeDemoStatus = { nextStatus -> onChangeDemoStatus(selectedReport.id, nextStatus) },
            onDeleteReport = { onDeleteReport(selectedReport) },
        )
        return
    }

    val isKn = language == AppLanguage.KN

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceCanvas),
        contentPadding = PaddingValues(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White),
                elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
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
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = if (isKn) "ನನ್ನ ವರದಿಗಳು" else "My Reports",
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                            Text(
                                text = if (isKn) {
                                    "ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಿದ ನಿಮ್ಮ ವರದಿಗಳು — ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆಯೂ ಲಭ್ಯ."
                                } else {
                                    "Locally saved reports on this device — available without internet."
                                },
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFF475569),
                            )
                        }
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = SurfaceCanvas,
                        ) {
                            Text(
                                text = allReportsCount.toString(),
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                            )
                        }
                    }

                    Button(
                        onClick = onOpenNewReport,
                        colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .heightIn(min = 48.dp),
                    ) {
                        Icon(Icons.Default.ReportProblem, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(
                            text = if (isKn) "ಹೊಸ ಅಪಾಯ ವರದಿ ಮಾಡಿ" else "Report a hazard",
                            fontWeight = FontWeight.Bold,
                        )
                    }

                    // Honest offline & device-only demo banner
                    Surface(
                        color = if (!isOnline) DangerContainer else WarningAmberBg,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.Top,
                        ) {
                            Icon(
                                imageVector = if (!isOnline) Icons.Default.CloudOff else Icons.Default.Warning,
                                contentDescription = null,
                                tint = if (!isOnline) DangerRed else WarningAmberText,
                                modifier = Modifier.size(18.dp),
                            )
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text(
                                    text = if (!isOnline) {
                                        "Offline — locally saved reports remain available"
                                    } else {
                                        "Demo mode — saved on this device only (no server connected)"
                                    },
                                    style = MaterialTheme.typography.labelLarge,
                                    fontWeight = FontWeight.Bold,
                                    color = if (!isOnline) DangerOnContainer else WarningAmberText,
                                )
                                Text(
                                    text = "Reports have not been sent to local authorities, Panchayat, or emergency services, and are never marked \"Submitted\" without server confirmation.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = if (!isOnline) DangerOnContainer else WarningAmberText,
                                )
                            }
                        }
                    }
                }
            }
        }

        // Status Filter Row covering all 7 clear statuses
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                FilterChip(
                    selected = statusFilter == null,
                    onClick = { onSelectStatusFilter(null) },
                    label = { Text(if (isKn) "ಎಲ್ಲಾ ($allReportsCount)" else "All ($allReportsCount)") },
                )
                HazardReportStatus.entries.forEach { status ->
                    FilterChip(
                        selected = statusFilter == status,
                        onClick = { onSelectStatusFilter(status) },
                        label = { Text(status.labelFor(language)) },
                    )
                }
            }
        }

        if (reports.isEmpty()) {
            item {
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Default.PhoneAndroid,
                            contentDescription = null,
                            tint = Color(0xFF64748B),
                            modifier = Modifier.size(36.dp),
                        )
                        Text(
                            text = if (allReportsCount == 0) {
                                if (isKn) "ಇನ್ನೂ ಯಾವುದೇ ವರದಿ ಉಳಿಸಿಲ್ಲ" else "No saved reports yet"
                            } else {
                                "No reports match this status"
                            },
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )
                        Text(
                            text = if (allReportsCount == 0) {
                                "Saved hazard reports and drafts will appear here with their report code, date, status, and private photo or video — even offline."
                            } else {
                                "Select All above to view all reports saved on this device."
                            },
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFF475569),
                        )
                    }
                }
            }
        } else {
            items(reports, key = { it.id }) { report ->
                val isServerReceived = HazardReportLogic.canShowSubmittedLabel(report)
                Card(
                    shape = RoundedCornerShape(16.dp),
                    colors = CardDefaults.cardColors(containerColor = Color.White),
                    elevation = CardDefaults.cardElevation(defaultElevation = 2.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { onSelectReport(report) },
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            ReportStatusChip(status = report.status, language = language)
                            Surface(
                                shape = RoundedCornerShape(8.dp),
                                color = SurfaceCanvas,
                            ) {
                                Text(
                                    text = report.reportCode,
                                    style = MaterialTheme.typography.labelMedium,
                                    fontFamily = FontFamily.Monospace,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                                )
                            }
                        }

                        Text(
                            text = report.category.labelFor(language),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )

                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(
                                imageVector = Icons.Default.LocationOn,
                                contentDescription = null,
                                tint = Color(0xFF64748B),
                                modifier = Modifier.size(16.dp),
                            )
                            Text(
                                text = report.incidentLocationLabel,
                                style = MaterialTheme.typography.bodySmall,
                                color = Color(0xFF475569),
                            )
                        }

                        HorizontalDivider(color = BorderOutline.copy(alpha = 0.6f))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "${report.createdDateLabel} · ${report.createdAtLabel}",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFF475569),
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                if (report.privatePhoto != null) {
                                    Text(
                                        text = if (isKn) "ಫೋಟೋ" else "Photo",
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = TealSecondary,
                                    )
                                }
                                if (report.privateVideoClip != null) {
                                    Text(
                                        text = if (isKn) "ವೀಡಿಯೊ" else "Video",
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = TealSecondary,
                                    )
                                }
                            }
                        }

                        Surface(
                            color = if (isServerReceived) SafeGreenBg else SurfaceCanvas,
                            shape = RoundedCornerShape(8.dp),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(
                                text = HazardReportLogic.deliveryBadgeLabel(report, language),
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = if (isServerReceived) SafeGreen else NavyPrimary,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ReportStatusChip(
    status: HazardReportStatus,
    language: AppLanguage,
) {
    val bg = when (status) {
        HazardReportStatus.VERIFIED, HazardReportStatus.RESOLVED -> SafeGreenBg
        HazardReportStatus.PENDING_REVIEW, HazardReportStatus.WAITING_TO_SEND -> WarningAmberBg
        HazardReportStatus.NOT_CONFIRMED -> DangerContainer
        HazardReportStatus.DUPLICATE -> Color(0xFFEFF6FF)
        HazardReportStatus.DRAFT -> SurfaceCanvas
    }
    val fg = when (status) {
        HazardReportStatus.VERIFIED, HazardReportStatus.RESOLVED -> SafeGreen
        HazardReportStatus.PENDING_REVIEW, HazardReportStatus.WAITING_TO_SEND -> WarningAmberText
        HazardReportStatus.NOT_CONFIRMED -> DangerOnContainer
        HazardReportStatus.DUPLICATE -> Color(0xFF1D4ED8)
        HazardReportStatus.DRAFT -> NavyPrimary
    }
    Surface(
        color = bg,
        shape = RoundedCornerShape(8.dp),
    ) {
        Text(
            text = status.labelFor(language),
            style = MaterialTheme.typography.labelMedium,
            fontWeight = FontWeight.Bold,
            color = fg,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
        )
    }
}

@Composable
private fun MyReportDetailView(
    report: ResidentHazardReport,
    language: AppLanguage,
    isOnline: Boolean,
    lastUploadErrorMessage: String?,
    onBack: () -> Unit,
    onViewOnMap: () -> Unit,
    onResumeDraft: () -> Unit,
    onTryUploadReport: () -> Unit,
    onChangeDemoStatus: (HazardReportStatus) -> Unit,
    onDeleteReport: () -> Unit,
) {
    val isKn = language == AppLanguage.KN
    val context = LocalContext.current
    val isServerReceived = HazardReportLogic.canShowSubmittedLabel(report)
    var showDemoStatuses by remember(report.id) { mutableStateOf(false) }
    var confirmDelete by remember(report.id) { mutableStateOf(false) }

    // Decode resident's local private photo off the main thread so it displays smoothly offline
    val photoBitmap: ImageBitmap? by produceState<ImageBitmap?>(
        initialValue = null,
        key1 = report.privatePhoto?.localUriString,
    ) {
        val uriStr = report.privatePhoto?.localUriString
        if (uriStr.isNullOrBlank()) {
            value = null
            return@produceState
        }
        value = withContext(Dispatchers.IO) {
            runCatching {
                context.contentResolver.openInputStream(Uri.parse(uriStr))?.use { stream ->
                    BitmapFactory.decodeStream(stream)?.asImageBitmap()
                }
            }.getOrNull()
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceCanvas)
            .verticalScroll(rememberScrollState())
            .padding(14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Header Row
        Surface(
            color = NavyPrimary,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Row(
                modifier = Modifier.padding(12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                IconButton(onClick = onBack) {
                    Icon(
                        imageVector = Icons.Default.ArrowBack,
                        contentDescription = "Back to My Reports",
                        tint = Color.White,
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = report.reportCode,
                        style = MaterialTheme.typography.labelMedium,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFFDE68A),
                    )
                    Text(
                        text = report.category.labelFor(language),
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = Color.White,
                    )
                }
                ReportStatusChip(status = report.status, language = language)
            }
        }

        // Explicit Device-Only vs Server Receipt Banner + Honest Upload Attempt
        Surface(
            color = if (isServerReceived) SafeGreenBg else WarningAmberBg,
            shape = RoundedCornerShape(14.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Top,
                ) {
                    Icon(
                        imageVector = if (isServerReceived) Icons.Default.CheckCircle else Icons.Default.PhoneAndroid,
                        contentDescription = null,
                        tint = if (isServerReceived) SafeGreen else WarningAmberText,
                        modifier = Modifier.size(20.dp),
                    )
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = HazardReportLogic.deliveryBadgeLabel(report, language),
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = if (isServerReceived) SafeGreen else WarningAmberText,
                        )
                        Text(
                            text = HazardReportLogic.deliveryExplanation(report, language),
                            style = MaterialTheme.typography.bodySmall,
                            color = if (isServerReceived) SafeGreen else WarningAmberText,
                        )
                    }
                }

                if (!isServerReceived && report.status != HazardReportStatus.DRAFT) {
                    OutlinedButton(
                        onClick = onTryUploadReport,
                        shape = RoundedCornerShape(10.dp),
                        modifier = Modifier.heightIn(min = 46.dp),
                    ) {
                        Text(
                            text = if (!isOnline) {
                                "Try sending report now (offline)"
                            } else {
                                "Try sending report now"
                            },
                            fontWeight = FontWeight.Bold,
                            color = WarningAmberText,
                        )
                    }
                    if (!lastUploadErrorMessage.isNullOrBlank()) {
                        Surface(
                            color = DangerContainer,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(
                                text = lastUploadErrorMessage,
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.SemiBold,
                                color = DangerOnContainer,
                                modifier = Modifier.padding(10.dp),
                            )
                        }
                    }
                }
            }
        }

        // Status Explanation Card
        Card(
            shape = RoundedCornerShape(14.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = if (isKn) "ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ" else "Current status",
                        style = MaterialTheme.typography.labelMedium,
                        color = Color(0xFF64748B),
                    )
                    ReportStatusChip(status = report.status, language = language)
                }
                Text(
                    text = report.status.explanationFor(language),
                    style = MaterialTheme.typography.bodySmall,
                    color = NavyPrimary,
                )
                report.latestReview?.let { review ->
                    HorizontalDivider(color = BorderOutline.copy(alpha = 0.6f))
                    Text(
                        text = buildString {
                            append("Reviewed by ${review.reviewerName}")
                            if (review.reviewerRole.isNotBlank()) {
                                append(" (${review.reviewerRole})")
                            }
                            append(" · ${review.reviewedDateLabel} · ${review.reviewedAtLabel}")
                        },
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.SemiBold,
                        color = TealSecondary,
                    )
                    if (review.reason.isNotBlank()) {
                        Text(
                            text = "Note: ${review.reason}",
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFF334155),
                        )
                    }
                }
            }
        }

        // Metadata Card: Report Code, Date, Category, Location, Description
        Card(
            shape = RoundedCornerShape(14.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column {
                        Text("Report code", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                        Text(
                            text = report.reportCode,
                            style = MaterialTheme.typography.titleSmall,
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text("Date saved", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                        Text(
                            text = "${report.createdDateLabel} · ${report.createdAtLabel}",
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.SemiBold,
                            color = NavyPrimary,
                        )
                    }
                }

                HorizontalDivider(color = BorderOutline.copy(alpha = 0.6f))

                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text("Incident location", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                    Text(
                        text = report.incidentLocationLabel,
                        style = MaterialTheme.typography.bodyMedium,
                        fontWeight = FontWeight.Bold,
                        color = NavyPrimary,
                    )
                    report.incidentLocation?.let { loc ->
                        Text(
                            text = String.format(Locale.US, "%.5f, %.5f", loc.lat, loc.lng),
                            style = MaterialTheme.typography.labelSmall,
                            color = Color(0xFF64748B),
                        )
                    }
                }

                if (report.incidentLocation != null && report.status != HazardReportStatus.DRAFT) {
                    OutlinedButton(
                        onClick = onViewOnMap,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.heightIn(min = 48.dp),
                    ) {
                        Icon(Icons.Default.LocationOn, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("View incident pin on map", fontWeight = FontWeight.Bold)
                    }
                }

                HorizontalDivider(color = BorderOutline.copy(alpha = 0.6f))

                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text("Short description", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                    Text(
                        text = report.description.ifBlank { "No short description added." },
                        style = MaterialTheme.typography.bodyMedium,
                        color = NavyPrimary,
                    )
                }
            }
        }

        // Private Resident Photo & Recorded Video Clip Viewer (Resident-only, never shown on public map)
        Card(
            shape = RoundedCornerShape(14.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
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
                        text = if (isKn) "ನಿಮ್ಮ ಫೋಟೋ ಮತ್ತು ವೀಡಿಯೊ" else "Your attached photo & video",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = NavyPrimary,
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Default.Lock, contentDescription = null, tint = TealSecondary, modifier = Modifier.size(14.dp))
                        Text(
                            text = "Private",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = TealSecondary,
                        )
                    }
                }

                if (report.privatePhoto == null && report.privateVideoClip == null) {
                    Text(
                        text = "No photo or recorded video clip was attached to this report.",
                        style = MaterialTheme.typography.bodySmall,
                        color = Color(0xFF64748B),
                    )
                }

                report.privatePhoto?.let { photo ->
                    Surface(
                        color = SurfaceCanvas,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
                    ) {
                        Column(
                            modifier = Modifier.padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Default.CameraAlt, contentDescription = null, tint = TealSecondary, modifier = Modifier.size(16.dp))
                                Text(
                                    text = photo.displayName,
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                )
                            }
                            val bmp = photoBitmap
                            if (bmp != null) {
                                Image(
                                    bitmap = bmp,
                                    contentDescription = "Attached hazard photo for ${report.reportCode}",
                                    contentScale = ContentScale.Fit,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .heightIn(max = 260.dp)
                                        .background(Color.Black.copy(alpha = 0.05f), RoundedCornerShape(10.dp)),
                                )
                            } else {
                                Text(
                                    text = "Saved photo URI: ${photo.localUriString.take(64)} (preview unavailable on this device)",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color(0xFF64748B),
                                )
                            }
                        }
                    }
                }

                report.privateVideoClip?.let { video ->
                    Surface(
                        color = SurfaceCanvas,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
                    ) {
                        Column(
                            modifier = Modifier.padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Default.Videocam, contentDescription = null, tint = TealSecondary, modifier = Modifier.size(16.dp))
                                Text(
                                    text = "${video.displayName} (Recorded clip)",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                )
                            }
                            if (video.localUriString.isNotBlank()) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(220.dp)
                                        .background(Color.Black, RoundedCornerShape(10.dp)),
                                ) {
                                    AndroidView(
                                        factory = { ctx ->
                                            VideoView(ctx).apply {
                                                val controller = MediaController(ctx)
                                                controller.setAnchorView(this)
                                                setMediaController(controller)
                                                setVideoURI(Uri.parse(video.localUriString))
                                                seekTo(1)
                                            }
                                        },
                                        modifier = Modifier.fillMaxSize(),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Draft Resume CTA
        if (report.status == HazardReportStatus.DRAFT) {
            Button(
                onClick = onResumeDraft,
                colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .heightIn(min = 50.dp),
            ) {
                Icon(Icons.Default.Edit, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text(
                    text = if (isKn) "ಕರಡು ವರದಿಯನ್ನು ಮುಂದುವರಿಸಿ" else "Continue editing draft",
                    fontWeight = FontWeight.Bold,
                )
            }
        }

        // Clearly labeled Demo Status Preview Panel (no server connection pretended)
        Card(
            shape = RoundedCornerShape(14.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White),
        ) {
            Column(
                modifier = Modifier.padding(12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { showDemoStatuses = !showDemoStatuses },
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Demo status preview (practice only — no server)",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = NavyPrimary,
                        modifier = Modifier.weight(1f),
                    )
                    Text(
                        text = if (showDemoStatuses) "Hide" else "Preview",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFF1D4ED8),
                    )
                }

                if (showDemoStatuses) {
                    Text(
                        text = "Preview how each status displays locally. This never sends your report to a server or marks it Submitted.",
                        style = MaterialTheme.typography.bodySmall,
                        color = Color(0xFF475569),
                    )
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        HazardReportStatus.entries.forEach { st ->
                            FilterChip(
                                selected = report.status == st,
                                onClick = { onChangeDemoStatus(st) },
                                label = { Text(st.labelFor(language)) },
                            )
                        }
                    }
                }
            }
        }

        // Inline two-tap local delete
        if (!confirmDelete) {
            TextButton(
                onClick = { confirmDelete = true },
                colors = ButtonDefaults.textButtonColors(contentColor = DangerRed),
            ) {
                Icon(Icons.Default.Delete, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Delete local demo report", fontWeight = FontWeight.Bold)
            }
        } else {
            Surface(
                color = DangerContainer,
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = "Remove ${report.reportCode}?",
                        style = MaterialTheme.typography.labelLarge,
                        fontWeight = FontWeight.Bold,
                        color = DangerOnContainer,
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        TextButton(onClick = { confirmDelete = false }) { Text("Cancel") }
                        Button(
                            onClick = onDeleteReport,
                            colors = ButtonDefaults.buttonColors(containerColor = DangerRed),
                        ) { Text("Delete") }
                    }
                }
            }
        }
    }
}
