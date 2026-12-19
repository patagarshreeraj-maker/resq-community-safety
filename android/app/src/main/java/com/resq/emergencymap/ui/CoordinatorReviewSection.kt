package com.resq.emergencymap.ui

import android.graphics.BitmapFactory
import android.net.Uri
import android.widget.MediaController
import android.widget.VideoView
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ContentCopy
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Map
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.CoordinatorReviewDecision
import com.resq.emergencymap.data.HazardReportLogic
import com.resq.emergencymap.data.HazardReportStatus
import com.resq.emergencymap.data.ResidentHazardReport
import com.resq.emergencymap.data.RoadIntersection
import com.resq.emergencymap.data.RoadSegment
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
import java.util.Locale
import kotlin.math.roundToInt

private enum class CoordinatorFilterTab(val label: String) {
    ALL("All"),
    NEEDS_REVIEW("Needs review"),
    VERIFIED("Verified"),
    NOT_CONFIRMED("Not confirmed"),
    DUPLICATE("Duplicate"),
    RESOLVED("Resolved"),
}

/**
 * Separate prototype Coordinator Review screen for Panchayat / disaster-response staff.
 * Clearly labeled as a local prototype with NO hard-coded passwords or fake authentication,
 * and NEVER sends public alerts, SMS, cell broadcasts, or emergency-service requests.
 */
@Composable
fun CoordinatorReviewSection(
    language: AppLanguage,
    reports: List<ResidentHazardReport>,
    selectedReportId: String?,
    intersections: List<RoadIntersection>,
    roads: List<RoadSegment>,
    onSelectReport: (String) -> Unit,
    onSubmitReviewDecision: (
        reportId: String,
        decision: CoordinatorReviewDecision,
        reviewerName: String,
        reviewerRole: String,
        reason: String,
    ) -> Unit,
    onViewReportOnMap: (ResidentHazardReport) -> Unit,
) {
    val context = LocalContext.current
    var activeFilter by remember { mutableStateOf(CoordinatorFilterTab.ALL) }
    var reviewerName by remember { mutableStateOf(HazardReportLogic.DEFAULT_PROTOTYPE_REVIEWER_NAME) }
    var reviewerRole by remember { mutableStateOf(HazardReportLogic.DEFAULT_PROTOTYPE_REVIEWER_ROLE) }
    var reasonText by remember { mutableStateOf("") }
    var validationError by remember { mutableStateOf<String?>(null) }
    var confirmationNote by remember { mutableStateOf<String?>(null) }

    val filteredReports = remember(reports, activeFilter) {
        reports.filter { report ->
            when (activeFilter) {
                CoordinatorFilterTab.ALL -> true
                CoordinatorFilterTab.NEEDS_REVIEW ->
                    report.status == HazardReportStatus.PENDING_REVIEW ||
                        report.status == HazardReportStatus.WAITING_TO_SEND
                CoordinatorFilterTab.VERIFIED -> report.status == HazardReportStatus.VERIFIED
                CoordinatorFilterTab.NOT_CONFIRMED -> report.status == HazardReportStatus.NOT_CONFIRMED
                CoordinatorFilterTab.DUPLICATE -> report.status == HazardReportStatus.DUPLICATE
                CoordinatorFilterTab.RESOLVED -> report.status == HazardReportStatus.RESOLVED
            }
        }
    }

    val selectedReport = remember(filteredReports, reports, selectedReportId) {
        selectedReportId?.let { id ->
            filteredReports.firstOrNull { it.id == id } ?: reports.firstOrNull { it.id == id }
        } ?: filteredReports.firstOrNull() ?: reports.firstOrNull()
    }

    LaunchedEffect(selectedReport?.id) {
        reasonText = ""
        validationError = null
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(SurfaceCanvas)
            .verticalScroll(rememberScrollState())
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Honest Prototype Banner (no hard-coded passwords, no fake auth security claims)
        Surface(
            color = NavyPrimary,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text(
                    text = "PROTOTYPE STAFF SCREEN · NO SIGN-IN OR SERVER",
                    style = MaterialTheme.typography.labelSmall,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFFFDE68A),
                )
                Text(
                    text = if (language == AppLanguage.KN) {
                        "ಸಮನ್ವಯಕಾರರ ವರದಿ ಪರಿಶೀಲನೆ"
                    } else {
                        "Coordinator Hazard Report Review"
                    },
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                )
                Text(
                    text = "For Panchayat / disaster-response workflow demonstration only. No staff authentication or server is connected; not secure for real deployments. Verifying updates status and map markers locally and never sends public alerts, SMS, cell broadcasts, or emergency requests.",
                    style = MaterialTheme.typography.bodySmall,
                    color = Color(0xFFCBD5E1),
                )
            }
        }

        // Queue Filter Row
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            CoordinatorFilterTab.entries.forEach { tab ->
                FilterChip(
                    selected = activeFilter == tab,
                    onClick = { activeFilter = tab },
                    label = { Text(tab.label) },
                )
            }
        }

        // Incoming Reports Interactive Map
        Surface(
            color = Color.White,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, BorderOutline, RoundedCornerShape(16.dp)),
        ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "Incoming reports map (${filteredReports.size} pinned)",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                Text(
                    text = "Amber = Unverified · Red = Verified · Green = Resolved · Grey = Not confirmed / Duplicate",
                    style = MaterialTheme.typography.labelSmall,
                    color = Color(0xFF475569),
                )

                BoxWithConstraints(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(210.dp)
                        .background(Color(0xFFEEF3F8), RoundedCornerShape(12.dp))
                        .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
                ) {
                    val widthPx = with(LocalDensity.current) { maxWidth.toPx() }
                    val heightPx = with(LocalDensity.current) { maxHeight.toPx() }
                    val nodeMap = remember(intersections) { intersections.associateBy { it.id } }

                    Canvas(modifier = Modifier.fillMaxSize()) {
                        roads.forEach { road ->
                            val from = nodeMap[road.fromNodeId] ?: return@forEach
                            val to = nodeMap[road.toNodeId] ?: return@forEach
                            drawLine(
                                color = if (road.isArterial) Color(0xFFCBD5E1) else Color(0xFFDBE3EC),
                                start = Offset(from.coordinate.schematicX * size.width, from.coordinate.schematicY * size.height),
                                end = Offset(to.coordinate.schematicX * size.width, to.coordinate.schematicY * size.height),
                                strokeWidth = if (road.isArterial) 6f else 3.5f,
                            )
                        }
                    }

                    filteredReports.forEach { report ->
                        val loc = report.incidentLocation ?: return@forEach
                        val isSelected = selectedReport?.id == report.id
                        val px = (loc.schematicX * widthPx).roundToInt()
                        val py = (loc.schematicY * heightPx).roundToInt()
                        val pinBg = when (report.status) {
                            HazardReportStatus.VERIFIED -> DangerRed
                            HazardReportStatus.RESOLVED -> TealSecondary
                            HazardReportStatus.NOT_CONFIRMED, HazardReportStatus.DUPLICATE -> Color(0xFFF1F5F9)
                            else -> WarningAmberBg
                        }
                        val pinFg = when (report.status) {
                            HazardReportStatus.VERIFIED, HazardReportStatus.RESOLVED -> Color.White
                            HazardReportStatus.NOT_CONFIRMED, HazardReportStatus.DUPLICATE -> Color(0xFF334155)
                            else -> WarningAmberText
                        }
                        val pinBorder = if (isSelected) NavyPrimary else pinFg
                        val shortLabel = when (report.status) {
                            HazardReportStatus.VERIFIED -> "Verified"
                            HazardReportStatus.RESOLVED -> "Resolved"
                            HazardReportStatus.NOT_CONFIRMED -> "Not conf."
                            HazardReportStatus.DUPLICATE -> "Duplicate"
                            else -> "Unverified"
                        }

                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = pinBg,
                            shadowElevation = if (isSelected) 5.dp else 2.dp,
                            modifier = Modifier
                                .offset {
                                    IntOffset(
                                        (px - 62).coerceIn(8, (widthPx - 135).roundToInt().coerceAtLeast(8)),
                                        (py - 18).coerceIn(8, (heightPx - 44).roundToInt().coerceAtLeast(8)),
                                    )
                                }
                                .border(if (isSelected) 2.5.dp else 1.5.dp, pinBorder, RoundedCornerShape(10.dp))
                                .clickable { onSelectReport(report.id) },
                        ) {
                            Text(
                                text = "$shortLabel · #${report.reportCode.takeLast(4)}",
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold,
                                color = pinFg,
                                modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp),
                            )
                        }
                    }
                }
            }
        }

        // Incoming Reports List
        Surface(
            color = Color.White,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier
                .fillMaxWidth()
                .border(1.dp, BorderOutline, RoundedCornerShape(16.dp)),
        ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "Incoming reports list (${filteredReports.size})",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = NavyPrimary,
                )
                if (filteredReports.isEmpty()) {
                    Text(
                        text = "No incoming reports match this filter.",
                        style = MaterialTheme.typography.bodySmall,
                        color = Color(0xFF64748B),
                    )
                } else {
                    filteredReports.forEach { report ->
                        val isSelected = selectedReport?.id == report.id
                        Surface(
                            color = if (isSelected) Color(0xFFF8FAFC) else Color.White,
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .border(
                                    if (isSelected) 2.dp else 1.dp,
                                    if (isSelected) NavyPrimary else BorderOutline,
                                    RoundedCornerShape(12.dp),
                                )
                                .clickable { onSelectReport(report.id) },
                        ) {
                            Column(
                                modifier = Modifier.padding(10.dp),
                                verticalArrangement = Arrangement.spacedBy(3.dp),
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    Text(
                                        text = report.reportCode,
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = NavyPrimary,
                                    )
                                    Text(
                                        text = if (report.status == HazardReportStatus.PENDING_REVIEW ||
                                            report.status == HazardReportStatus.WAITING_TO_SEND
                                        ) {
                                            "Unverified · ${report.status.labelEn}"
                                        } else {
                                            report.status.labelEn
                                        },
                                        style = MaterialTheme.typography.labelSmall,
                                        fontWeight = FontWeight.Bold,
                                        color = when (report.status) {
                                            HazardReportStatus.VERIFIED -> DangerRed
                                            HazardReportStatus.RESOLVED -> SafeGreen
                                            HazardReportStatus.NOT_CONFIRMED, HazardReportStatus.DUPLICATE -> Color(0xFF475569)
                                            else -> WarningAmberText
                                        },
                                    )
                                }
                                Text(
                                    text = report.category.labelFor(language),
                                    style = MaterialTheme.typography.bodyMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                )
                                Text(
                                    text = "${report.incidentLocationLabel} · ${report.createdDateLabel} ${report.createdAtLabel}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = Color(0xFF475569),
                                )
                            }
                        }
                    }
                }
            }
        }

        // Selected Report Detail, Media Preview, Review Actions & Traceable Audit Trail
        selectedReport?.let { report ->
            Surface(
                color = Color.White,
                shape = RoundedCornerShape(16.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, BorderOutline, RoundedCornerShape(16.dp)),
            ) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "${report.reportCode} · Reported ${report.createdDateLabel} at ${report.createdAtLabel}",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFF475569),
                            )
                            Text(
                                text = report.category.labelFor(language),
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                                color = NavyPrimary,
                            )
                        }
                        if (report.status != HazardReportStatus.NOT_CONFIRMED &&
                            report.status != HazardReportStatus.DUPLICATE &&
                            report.incidentLocation != null
                        ) {
                            OutlinedButton(onClick = { onViewReportOnMap(report) }) {
                                Icon(Icons.Default.Map, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Map")
                            }
                        }
                    }

                    Row(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Default.Place, contentDescription = null, tint = WarningAmberText, modifier = Modifier.size(18.dp))
                        val coordText = report.incidentLocation?.let {
                            String.format(Locale.US, " (%.4f, %.4f)", it.lat, it.lng)
                        } ?: ""
                        Text(
                            text = "${report.incidentLocationLabel}$coordText",
                            style = MaterialTheme.typography.bodySmall,
                            color = NavyPrimary,
                        )
                    }

                    Surface(color = SurfaceCanvas, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(12.dp)) {
                            Text("Description", style = MaterialTheme.typography.labelSmall, color = Color(0xFF64748B))
                            Text(
                                text = report.description.ifBlank { "No written description provided." },
                                style = MaterialTheme.typography.bodyMedium,
                                color = NavyPrimary,
                            )
                        }
                    }

                    // Attached Private Media (Photo & Recorded Video Clip)
                    Surface(
                        color = SurfaceCanvas,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.dp, BorderOutline, RoundedCornerShape(12.dp)),
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Row(
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Default.Lock, contentDescription = null, tint = TealSecondary, modifier = Modifier.size(16.dp))
                                Text(
                                    text = "Attached media (Private to report & coordinator review)",
                                    style = MaterialTheme.typography.labelMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                )
                            }

                            if (report.privatePhoto == null && report.privateVideoClip == null) {
                                Text(
                                    text = "No photo or recorded video clip attached.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = Color(0xFF64748B),
                                )
                            }

                            report.privatePhoto?.let { photo ->
                                val bitmap = remember(photo.localUriString) {
                                    runCatching {
                                        context.contentResolver.openInputStream(Uri.parse(photo.localUriString))
                                            ?.use { BitmapFactory.decodeStream(it) }
                                    }.getOrNull()
                                }
                                Text(
                                    text = "Photo: ${photo.displayName}",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                )
                                if (bitmap != null) {
                                    Image(
                                        bitmap = bitmap.asImageBitmap(),
                                        contentDescription = "Attached report photo",
                                        contentScale = ContentScale.Fit,
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .heightIn(max = 220.dp),
                                    )
                                } else {
                                    Text(
                                        text = "Local photo file is unavailable on this device.",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = WarningAmberText,
                                    )
                                }
                            }

                            report.privateVideoClip?.let { video ->
                                Text(
                                    text = "Video clip: ${video.displayName}",
                                    style = MaterialTheme.typography.labelSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = NavyPrimary,
                                )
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
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(200.dp),
                                )
                            }
                        }
                    }

                    HorizontalDivider(color = BorderOutline)

                    // Reviewer Identity & Optional Reason
                    Text(
                        text = "Record review decision (traceable audit)",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = NavyPrimary,
                    )

                    OutlinedTextField(
                        value = reviewerName,
                        onValueChange = {
                            reviewerName = it
                            validationError = null
                        },
                        label = { Text("Reviewer name (recorded for audit) *") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )

                    OutlinedTextField(
                        value = reviewerRole,
                        onValueChange = { reviewerRole = it },
                        label = { Text("Office / Panchayat desk") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )

                    OutlinedTextField(
                        value = reasonText,
                        onValueChange = {
                            if (it.length <= HazardReportLogic.MAX_REVIEW_REASON_LENGTH) {
                                reasonText = it
                            }
                        },
                        label = { Text("Optional reason / verification note") },
                        minLines = 2,
                        maxLines = 3,
                        modifier = Modifier.fillMaxWidth(),
                    )

                    validationError?.let { err ->
                        Text(
                            text = err,
                            style = MaterialTheme.typography.bodySmall,
                            fontWeight = FontWeight.Bold,
                            color = DangerRed,
                        )
                    }

                    val submitAction: (CoordinatorReviewDecision) -> Unit = { decision ->
                        val err = HazardReportLogic.validateReviewInput(reviewerName, reasonText)
                        if (err != null) {
                            validationError = err
                        } else {
                            validationError = null
                            onSubmitReviewDecision(
                                report.id,
                                decision,
                                reviewerName.trim(),
                                reviewerRole.trim(),
                                reasonText.trim(),
                            )
                            confirmationNote =
                                "${report.reportCode} marked ${decision.status.labelEn} by ${reviewerName.trim()}. Updated locally only — no alerts, SMS, or emergency requests sent."
                            reasonText = ""
                        }
                    }

                    // 4 Coordinator Review Actions
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Button(
                            onClick = { submitAction(CoordinatorReviewDecision.VERIFIED) },
                            colors = ButtonDefaults.buttonColors(containerColor = DangerRed),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp),
                        ) {
                            Icon(Icons.Default.VerifiedUser, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Verified", fontWeight = FontWeight.Bold)
                        }
                        OutlinedButton(
                            onClick = { submitAction(CoordinatorReviewDecision.NOT_CONFIRMED) },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp),
                        ) {
                            Text("Not confirmed", fontWeight = FontWeight.Bold)
                        }
                    }

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedButton(
                            onClick = { submitAction(CoordinatorReviewDecision.DUPLICATE) },
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp),
                        ) {
                            Icon(Icons.Default.ContentCopy, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Duplicate", fontWeight = FontWeight.Bold)
                        }
                        Button(
                            onClick = { submitAction(CoordinatorReviewDecision.RESOLVED) },
                            colors = ButtonDefaults.buttonColors(containerColor = TealSecondary),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 48.dp),
                        ) {
                            Icon(Icons.Default.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.width(4.dp))
                            Text("Resolved", fontWeight = FontWeight.Bold)
                        }
                    }

                    confirmationNote?.let { msg ->
                        Surface(
                            color = SafeGreenBg,
                            shape = RoundedCornerShape(10.dp),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text(
                                text = msg,
                                style = MaterialTheme.typography.bodySmall,
                                fontWeight = FontWeight.SemiBold,
                                color = SafeGreen,
                                modifier = Modifier.padding(10.dp),
                            )
                        }
                    }

                    HorizontalDivider(color = BorderOutline)

                    // Traceable Review Audit Trail
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(Icons.Default.History, contentDescription = null, tint = NavyPrimary, modifier = Modifier.size(18.dp))
                        Text(
                            text = "Review audit trail (${report.reviewHistory.size})",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = NavyPrimary,
                        )
                    }

                    if (report.reviewHistory.isEmpty()) {
                        Text(
                            text = "Not reviewed yet. Review actions record reviewer name, desk, timestamp, and optional reason.",
                            style = MaterialTheme.typography.bodySmall,
                            color = Color(0xFF64748B),
                        )
                    } else {
                        report.reviewHistory.forEach { entry ->
                            Surface(
                                color = SurfaceCanvas,
                                shape = RoundedCornerShape(10.dp),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .border(1.dp, BorderOutline, RoundedCornerShape(10.dp)),
                            ) {
                                Column(
                                    modifier = Modifier.padding(10.dp),
                                    verticalArrangement = Arrangement.spacedBy(2.dp),
                                ) {
                                    Text(
                                        text = "${entry.previousStatus.labelEn} → ${entry.newStatus.labelEn} · ${entry.reviewedDateLabel} ${entry.reviewedAtLabel}",
                                        style = MaterialTheme.typography.labelMedium,
                                        fontWeight = FontWeight.Bold,
                                        color = NavyPrimary,
                                    )
                                    Text(
                                        text = "Reviewed by ${entry.reviewerName} (${entry.reviewerRole})",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = Color(0xFF334155),
                                    )
                                    if (entry.reason.isNotBlank()) {
                                        Text(
                                            text = "Reason: ${entry.reason}",
                                            style = MaterialTheme.typography.bodySmall,
                                            color = Color(0xFF475569),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
