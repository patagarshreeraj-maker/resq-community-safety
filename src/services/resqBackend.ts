import type { AppLanguage, ShelterPlace } from '../types/emergencyMap';
import type { EmergencyAlert } from '../types/emergencyAlerts';
import type { ResidentHazardReport } from '../types/hazardReport';
import type { SosRequest } from '../types/sos';

export type BackendSyncOutcome =
  | 'confirmed'
  | 'offline'
  | 'not_configured'
  | 'upload_failed';

export interface BackendReportUploadResult {
  outcome: BackendSyncOutcome;
  receivedByServer: boolean;
  serverReceiptId: string | null;
  attemptedAtIso: string;
  messageEn: string;
  messageKn: string;
}

export interface BackendSosDispatchResult {
  outcome: BackendSyncOutcome;
  confirmedByServer: boolean;
  attemptedAtIso: string;
  messageEn: string;
  messageKn: string;
}

export interface BackendFetchResult<T> {
  outcome: BackendSyncOutcome;
  items: T[];
  fetchedAtIso: string;
  sourceLabel: string;
}

/**
 * Backend-ready resident service contract for ResQ.
 *
 * No endpoints, API keys, or government credentials are invented here.
 * When a real ResQ server or authorized Panchayat/ERSS service is ready,
 * provide a concrete implementation of this interface without changing resident UI flows.
 */
export interface ResqResidentBackend {
  readonly isConfigured: boolean;
  readonly modeLabelEn: string;
  readonly modeLabelKn: string;

  submitHazardReport(
    report: ResidentHazardReport,
    options: { isOffline: boolean; language: AppLanguage }
  ): Promise<BackendReportUploadResult>;

  sendSosRequest(
    request: SosRequest,
    options: { isOffline: boolean; language: AppLanguage }
  ): Promise<BackendSosDispatchResult>;

  fetchAlertsForArea(
    areaIds: string[],
    fallbackAlerts: EmergencyAlert[]
  ): Promise<BackendFetchResult<EmergencyAlert>>;

  fetchShelters(
    fallbackShelters: ShelterPlace[]
  ): Promise<BackendFetchResult<ShelterPlace>>;
}

/**
 * Default local demo implementation.
 * Always reports `isConfigured = false` and never claims a report or SOS was received by a server.
 */
export class LocalDemoResqBackend implements ResqResidentBackend {
  readonly isConfigured = false;
  readonly modeLabelEn = 'Local demo mode — no ResQ server connected';
  readonly modeLabelKn = 'ಸ್ಥಳೀಯ ಪ್ರದರ್ಶನ ಮೋಡ್ — ಯಾವುದೇ ResQ ಸರ್ವರ್ ಸಂಪರ್ಕವಿಲ್ಲ';

  async submitHazardReport(
    report: ResidentHazardReport,
    options: { isOffline: boolean; language: AppLanguage }
  ): Promise<BackendReportUploadResult> {
    const attemptedAtIso = new Date().toISOString();

    if (options.isOffline) {
      return {
        outcome: 'offline',
        receivedByServer: false,
        serverReceiptId: null,
        attemptedAtIso,
        messageEn: `Upload could not start for ${report.reportCode} because there is no internet connection. Your report stays safely saved on this device as "Waiting to send".`,
        messageKn: `ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದ ಕಾರಣ ${report.reportCode} ವರದಿಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ವರದಿ ಈ ಸಾಧನದಲ್ಲಿ "ಕಳುಹಿಸಲು ಕಾಯುತ್ತಿದೆ" ಎಂದು ಸುರಕ್ಷಿತವಾಗಿ ಉಳಿದಿದೆ.`,
      };
    }

    return {
      outcome: 'not_configured',
      receivedByServer: false,
      serverReceiptId: null,
      attemptedAtIso,
      messageEn: `Report upload failed for ${report.reportCode} — no ResQ server is connected yet. Your report and private media stay safely saved on this device and have NOT been sent to authorities.`,
      messageKn: `${report.reportCode} ವರದಿ ಅಪ್‌ಲೋಡ್ ವಿಫಲವಾಗಿದೆ — ಇನ್ನೂ ಯಾವುದೇ ResQ ಸರ್ವರ್ ಸಂಪರ್ಕಿಸಲಾಗಿಲ್ಲ. ನಿಮ್ಮ ವರದಿ ಮತ್ತು ಖಾಸಗಿ ಫೋಟೋ/ವೀಡಿಯೊ ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿದಿವೆ ಮತ್ತು ಅಧಿಕಾರಿಗಳಿಗೆ ಕಳುಹಿಸಲಾಗಿಲ್ಲ.`,
    };
  }

  async sendSosRequest(
    request: SosRequest,
    options: { isOffline: boolean; language: AppLanguage }
  ): Promise<BackendSosDispatchResult> {
    const attemptedAtIso = new Date().toISOString();

    if (options.isOffline) {
      return {
        outcome: 'offline',
        confirmedByServer: false,
        attemptedAtIso,
        messageEn: `Unable to send ${request.sosCode} while offline. Use "Call 112" in a real emergency.`,
        messageKn: `ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ${request.sosCode} ಕಳುಹಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ನಿಜವಾದ ತುರ್ತುಸ್ಥಿತಿಯಲ್ಲಿ "112 ಗೆ ಕರೆ ಮಾಡಿ" ಬಳಸಿ.`,
      };
    }

    return {
      outcome: 'not_configured',
      confirmedByServer: false,
      attemptedAtIso,
      messageEn: `Demo mode — no ResQ SOS server or SMS gateway is configured. ${request.sosCode} is saved locally only; no real contacts or authorities were notified.`,
      messageKn: `ಪ್ರದರ್ಶನ ಮೋಡ್ — ಯಾವುದೇ ResQ SOS ಸರ್ವರ್ ಅಥವಾ SMS ಸೇವೆ ಕಾನ್ಫಿಗರ್ ಮಾಡಿಲ್ಲ. ${request.sosCode} ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗಿದೆ; ನಿಜವಾದ ಸಂಪರ್ಕಗಳು ಅಥವಾ ಅಧಿಕಾರಿಗಳಿಗೆ ತಿಳಿಸಲಾಗಿಲ್ಲ.`,
    };
  }

  async fetchAlertsForArea(
    _areaIds: string[],
    fallbackAlerts: EmergencyAlert[]
  ): Promise<BackendFetchResult<EmergencyAlert>> {
    return {
      outcome: 'not_configured',
      items: fallbackAlerts,
      fetchedAtIso: new Date().toISOString(),
      sourceLabel: 'DEMO DATA — local sample alerts only (no live feed connected)',
    };
  }

  async fetchShelters(
    fallbackShelters: ShelterPlace[]
  ): Promise<BackendFetchResult<ShelterPlace>> {
    return {
      outcome: 'not_configured',
      items: fallbackShelters,
      fetchedAtIso: new Date().toISOString(),
      sourceLabel: 'DEMO DATA — local sample shelter directory (no live server connected)',
    };
  }
}

export const defaultResqBackend: ResqResidentBackend =
  new LocalDemoResqBackend();
