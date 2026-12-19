package com.resq.emergencymap.data

enum class BackendSyncOutcome {
    CONFIRMED,
    OFFLINE,
    NOT_CONFIGURED,
    UPLOAD_FAILED,
}

data class BackendReportUploadResult(
    val outcome: BackendSyncOutcome,
    val receivedByServer: Boolean,
    val serverReceiptId: String? = null,
    val attemptedAtEpochMs: Long = System.currentTimeMillis(),
    val messageEn: String,
    val messageKn: String,
) {
    fun messageFor(language: AppLanguage): String =
        if (language == AppLanguage.KN) messageKn else messageEn
}

data class BackendSosDispatchResult(
    val outcome: BackendSyncOutcome,
    val confirmedByServer: Boolean,
    val attemptedAtEpochMs: Long = System.currentTimeMillis(),
    val messageEn: String,
    val messageKn: String,
) {
    fun messageFor(language: AppLanguage): String =
        if (language == AppLanguage.KN) messageKn else messageEn
}

/**
 * Clean backend-ready service interface for the ResQ resident mobile app.
 *
 * Intentionally contains NO invented server URLs, API keys, or hard-coded credentials.
 * Replace [LocalDemoResqBackend] with an authenticated network client once a real ResQ
 * backend or authorized government/telecom integration is provisioned.
 */
interface ResqResidentBackend {
    val isConfigured: Boolean
    val modeLabelEn: String
    val modeLabelKn: String

    fun submitHazardReport(
        report: ResidentHazardReport,
        isOnline: Boolean,
    ): BackendReportUploadResult

    fun sendSosRequest(
        request: SosRequest,
        isOnline: Boolean,
    ): BackendSosDispatchResult
}

/**
 * Default local demo implementation used until a real ResQ backend is connected.
 * Never claims a report or SOS was received by a server, Panchayat, or authority.
 */
class LocalDemoResqBackend : ResqResidentBackend {
    override val isConfigured: Boolean = false
    override val modeLabelEn: String = "Local demo mode — no ResQ server connected"
    override val modeLabelKn: String = "ಸ್ಥಳೀಯ ಪ್ರದರ್ಶನ ಮೋಡ್ — ಯಾವುದೇ ResQ ಸರ್ವರ್ ಸಂಪರ್ಕವಿಲ್ಲ"

    override fun submitHazardReport(
        report: ResidentHazardReport,
        isOnline: Boolean,
    ): BackendReportUploadResult {
        val now = System.currentTimeMillis()
        if (!isOnline) {
            return BackendReportUploadResult(
                outcome = BackendSyncOutcome.OFFLINE,
                receivedByServer = false,
                attemptedAtEpochMs = now,
                messageEn = "Upload could not start for ${report.reportCode} because there is no internet connection. Your report stays safely saved on this device as \"Waiting to send\".",
                messageKn = "ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದ ಕಾರಣ ${report.reportCode} ವರದಿಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ವರದಿ ಈ ಸಾಧನದಲ್ಲಿ \"ಕಳುಹಿಸಲು ಕಾಯುತ್ತಿದೆ\" ಎಂದು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿದಿದೆ.",
            )
        }
        return BackendReportUploadResult(
            outcome = BackendSyncOutcome.NOT_CONFIGURED,
            receivedByServer = false,
            attemptedAtEpochMs = now,
            messageEn = "Report upload failed for ${report.reportCode} — no ResQ server is connected yet. Your report and private media stay safely saved on this device and have NOT been sent to authorities.",
            messageKn = "${report.reportCode} ವರದಿ ಅಪ್‌ಲೋಡ್ ವಿಫಲವಾಗಿದೆ — ಇನ್ನೂ ಯಾವುದೇ ResQ ಸರ್ವರ್ ಸಂಪರ್ಕಿಸಲಾಗಿಲ್ಲ. ನಿಮ್ಮ ವರದಿ ಮತ್ತು ಖಾಸಗಿ ಮಾಧ್ಯಮ ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿದಿವೆ ಮತ್ತು ಅಧಿಕಾರಿಗಳಿಗೆ ಕಳುಹಿಸಲಾಗಿಲ್ಲ.",
        )
    }

    override fun sendSosRequest(
        request: SosRequest,
        isOnline: Boolean,
    ): BackendSosDispatchResult {
        val now = System.currentTimeMillis()
        if (!isOnline) {
            return BackendSosDispatchResult(
                outcome = BackendSyncOutcome.OFFLINE,
                confirmedByServer = false,
                attemptedAtEpochMs = now,
                messageEn = "Unable to send ${request.sosCode} while offline. Use \"Call 112\" in a real emergency.",
                messageKn = "ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ${request.sosCode} ಕಳುಹಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಜವಾದ ತುರ್ತುಸ್ಥಿತಿಯಲ್ಲಿ \"112 ಗೆ ಕರೆ ಮಾಡಿ\" ಬಳಸಿ.",
            )
        }
        return BackendSosDispatchResult(
            outcome = BackendSyncOutcome.NOT_CONFIGURED,
            confirmedByServer = false,
            attemptedAtEpochMs = now,
            messageEn = "Demo mode — no ResQ SOS server or SMS gateway is configured. ${request.sosCode} is saved locally only; no real contacts or authorities were notified.",
            messageKn = "ಪ್ರದರ್ಶನ ಮೋಡ್ — ಯಾವುದೇ ResQ SOS ಸರ್ವರ್ ಅಥವಾ SMS ಸೇವೆ ಕಾನ್ಫಿಗರ್ ಮಾಡಿಲ್ಲ. ${request.sosCode} ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗಿದೆ; ನಿಜವಾದ ಸಂಪರ್ಕಗಳು ಅಥವಾ ಅಧಿಕಾರಿಗಳಿಗೆ ತಿಳಿಸಲಾಗಿಲ್ಲ.",
        )
    }
}
