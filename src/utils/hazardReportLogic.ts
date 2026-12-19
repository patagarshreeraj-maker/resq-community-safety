import type { AppLanguage, GeoPoint, RoadIntersection } from '../types/emergencyMap';
import type {
  CoordinatorReviewDecision,
  HazardReportCategoryId,
  HazardReportCategoryOption,
  HazardReportDraft,
  HazardReportStatus,
  HazardReportStatusMeta,
  HazardReportValidationErrors,
  PublicPendingReportMapPin,
  ReportReviewAuditEntry,
  ReportSourceKind,
  ResidentHazardReport,
} from '../types/hazardReport';
import { calculateDistanceKm, formatDistance } from './mapLogic';

export const RESIDENT_REPORTS_STORAGE_KEY = 'resq_resident_hazard_reports_demo_v1';

export const MAX_REPORT_DESCRIPTION_LENGTH = 240;
export const MAX_REVIEW_REASON_LENGTH = 240;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_VIDEO_DURATION_SECONDS = 30;

export const DEFAULT_PROTOTYPE_REVIEWER_NAME = 'A. Kulkarni (Prototype Staff)';
export const DEFAULT_PROTOTYPE_REVIEWER_ROLE = 'Gram Panchayat Response Desk';

export const COORDINATOR_REVIEW_DECISIONS: CoordinatorReviewDecision[] = [
  'verified',
  'not_confirmed',
  'duplicate',
  'resolved',
];

export const VALID_COORDINATOR_DECISION_SET = new Set<CoordinatorReviewDecision>(
  COORDINATOR_REVIEW_DECISIONS
);

// Coordinate projection bounds matching the existing sample neighborhood map
const MAP_MIN_LAT = 15.354;
const MAP_MAX_LAT = 15.381;
const MAP_MIN_LNG = 75.11;
const MAP_MAX_LNG = 75.144;

export const HAZARD_REPORT_CATEGORIES: HazardReportCategoryOption[] = [
  {
    id: 'flooding_rising_water',
    labelEn: 'Flooding or rising water',
    labelKn: 'ಪ್ರವಾಹ ಅಥವಾ ಏರುತ್ತಿರುವ ನೀರು',
    helperEn: 'Deep water on roads, overflowing drains, or rising river water',
    helperKn: 'ರಸ್ತೆಯಲ್ಲಿ ನಿಂತ ನೀರು, ತುಂಬಿದ ಚರಂಡಿ ಅಥವಾ ಏರುತ್ತಿರುವ ನೀರು',
  },
  {
    id: 'blocked_damaged_road_bridge',
    labelEn: 'Blocked or damaged road/bridge',
    labelKn: 'ಮುಚ್ಚಿದ ಅಥವಾ ಹಾನಿಗೊಳಗಾದ ರಸ್ತೆ/ಸೇತುವೆ',
    helperEn: 'Fallen tree, downed wires, broken culvert, or washed-out bridge',
    helperKn: 'ಬಿದ್ದ ಮರ, ವಿದ್ಯುತ್ ತಂತಿ, ಮುರಿದ ಸೇತುವೆ ಅಥವಾ ರಸ್ತೆ ತಡೆ',
  },
  {
    id: 'landslide_debris',
    labelEn: 'Landslide or debris',
    labelKn: 'ಭೂಕುಸಿತ ಅಥವಾ ಅವಶೇಷಗಳು',
    helperEn: 'Mudslide, fallen rocks, or heavy debris blocking access',
    helperKn: 'ಮಣ್ಣು ಕುಸಿತ, ಬಂಡೆಗಳು ಅಥವಾ ರಸ್ತೆಯಲ್ಲಿ ಬಿದ್ದ ಅವಶೇಷಗಳು',
  },
  {
    id: 'earthquake_damage',
    labelEn: 'Earthquake damage to a building or road',
    labelKn: 'ಭೂಕಂಪದಿಂದ ಕಟ್ಟಡ ಅಥವಾ ರಸ್ತೆಗೆ ಹಾನಿ',
    helperEn: 'Cracked walls, collapsed structure, or buckled pavement',
    helperKn: 'ಬಿರುಕು ಬಿಟ್ಟ ಗೋಡೆ, ಕುಸಿದ ಕಟ್ಟಡ ಅಥವಾ ಹಾನಿಗೊಳಗಾದ ರಸ್ತೆ',
  },
  {
    id: 'shelter_full_supplies_unavailable',
    labelEn: 'Shelter full/closed or supplies unavailable',
    labelKn: 'ಆಶ್ರಯ ತುಂಬಿದೆ/ಮುಚ್ಚಿದೆ ಅಥವಾ ಸಾಮಗ್ರಿ ಇಲ್ಲ',
    helperEn: 'No space left, locked shelter gate, or missing water/medicine',
    helperKn: 'ಸ್ಥಳವಿಲ್ಲ, ಬಾಗಿಲು ಮುಚ್ಚಿದೆ ಅಥವಾ ನೀರು/ಔಷಧಿ ಲಭ್ಯವಿಲ್ಲ',
  },
  {
    id: 'other',
    labelEn: 'Other',
    labelKn: 'ಇತರೆ',
    helperEn: 'Any other local safety issue residents should know about',
    helperKn: 'ಇತರ ಯಾವುದೇ ಸ್ಥಳೀಯ ಸುರಕ್ಷತಾ ಸಮಸ್ಯೆ',
  },
];

export const HAZARD_REPORT_STATUSES: HazardReportStatusMeta[] = [
  {
    id: 'draft',
    labelEn: 'Draft',
    labelKn: 'ಕರಡು',
    explanationEn:
      'Saved unfinished on this device. You can reopen and edit it anytime, even offline.',
    explanationKn:
      'ಈ ಸಾಧನದಲ್ಲಿ ಅಪೂರ್ಣವಾಗಿ ಉಳಿಸಲಾಗಿದೆ. ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆಯೂ ಯಾವಾಗ ಬೇಕಾದರೂ ತಿದ್ದುಪಡಿ ಮಾಡಬಹುದು.',
    tone: 'slate',
  },
  {
    id: 'waiting_to_send',
    labelEn: 'Waiting to send',
    labelKn: 'ಕಳುಹಿಸಲು ಕಾಯುತ್ತಿದೆ',
    explanationEn:
      'Saved on this device while offline or without a server connection. Not yet received by any server.',
    explanationKn:
      'ಆಫ್‌ಲೈನ್ ಅಥವಾ ಸರ್ವರ್ ಸಂಪರ್ಕವಿಲ್ಲದ ಕಾರಣ ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗಿದೆ. ಯಾವುದೇ ಸರ್ವರ್‌ಗೆ ತಲುಪಿಲ್ಲ.',
    tone: 'amber',
  },
  {
    id: 'pending_review',
    labelEn: 'Pending review',
    labelKn: 'ಪರಿಶೀಲನೆ ಬಾಕಿ ಇದೆ',
    explanationEn:
      'Saved as a local demo report awaiting review. Does not automatically trigger alerts or block roads.',
    explanationKn:
      'ಪರಿಶೀಲನೆಗೆ ಬಾಕಿ ಇರುವ ಸ್ಥಳೀಯ ಪ್ರದರ್ಶನ ವರದಿ. ಇದು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಎಚ್ಚರಿಕೆ ಅಥವಾ ರಸ್ತೆ ತಡೆ ಮಾಡುವುದಿಲ್ಲ.',
    tone: 'amber',
  },
  {
    id: 'verified',
    labelEn: 'Verified',
    labelKn: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ',
    explanationEn:
      'Demo status example showing a report confirmed by a reviewer. No real server or authority was contacted.',
    explanationKn:
      'ಪರಿಶೀಲಕರಿಂದ ದೃಢೀಕರಿಸಲ್ಪಟ್ಟ ಸ್ಥಿತಿಯ ಪ್ರದರ್ಶನ. ಯಾವುದೇ ನಿಜವಾದ ಅಧಿಕಾರಿಗೆ ಕಳುಹಿಸಿಲ್ಲ.',
    tone: 'emerald',
  },
  {
    id: 'not_confirmed',
    labelEn: 'Not confirmed',
    labelKn: 'ದೃಢೀಕರಿಸಲಾಗಿಲ್ಲ',
    explanationEn:
      'Demo status example showing reviewers could not verify the hazard at the marked location.',
    explanationKn:
      'ಗುರುತಿಸಿದ ಸ್ಥಳದಲ್ಲಿ ಅಪಾಯವನ್ನು ದೃಢೀಕರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ ಎಂಬ ಸ್ಥಿತಿಯ ಪ್ರದರ್ಶನ.',
    tone: 'rose',
  },
  {
    id: 'duplicate',
    labelEn: 'Duplicate',
    labelKn: 'ನಕಲು ವರದಿ',
    explanationEn:
      'Demo status example showing another report already covers the same incident location.',
    explanationKn:
      'ಇದೇ ಘಟನೆಯ ಬಗ್ಗೆ ಈಗಾಗಲೇ ಇನ್ನೊಂದು ವರದಿ ಇದೆ ಎಂಬ ಸ್ಥಿತಿಯ ಪ್ರದರ್ಶನ.',
    tone: 'blue',
  },
  {
    id: 'resolved',
    labelEn: 'Resolved',
    labelKn: 'ಪರಿಹರಿಸಲಾಗಿದೆ',
    explanationEn:
      'Demo status example showing the reported issue has been cleared or closed.',
    explanationKn:
      'ವರದಿ ಮಾಡಿದ ಸಮಸ್ಯೆ ಪರಿಹಾರವಾಗಿದೆ ಅಥವಾ ಮುಕ್ತಾಯವಾಗಿದೆ ಎಂಬ ಸ್ಥಿತಿಯ ಪ್ರದರ್ಶನ.',
    tone: 'emerald',
  },
];

export const VALID_REPORT_STATUS_SET = new Set<HazardReportStatus>(
  HAZARD_REPORT_STATUSES.map((s) => s.id)
);

export function getHazardCategoryOption(
  categoryId: HazardReportCategoryId
): HazardReportCategoryOption {
  return (
    HAZARD_REPORT_CATEGORIES.find((c) => c.id === categoryId) ??
    HAZARD_REPORT_CATEGORIES[HAZARD_REPORT_CATEGORIES.length - 1]
  );
}

export function getHazardReportStatusMeta(
  status: HazardReportStatus
): HazardReportStatusMeta {
  return (
    HAZARD_REPORT_STATUSES.find((s) => s.id === status) ??
    HAZARD_REPORT_STATUSES[2] // pending_review
  );
}

/**
 * Enforces the safety rule: NEVER show "Submitted" unless a real server confirms receipt.
 */
export function canShowSubmittedLabel(report: ResidentHazardReport): boolean {
  return (
    report.deliveryState === 'received_by_server' &&
    typeof report.serverReceiptId === 'string' &&
    report.serverReceiptId.trim().length > 0 &&
    !report.isDemoLocalOnly
  );
}

export function getDeliveryStateLabel(
  report: ResidentHazardReport,
  language: AppLanguage = 'en'
): {
  badgeText: string;
  detailText: string;
  isReceivedByServer: boolean;
} {
  if (canShowSubmittedLabel(report)) {
    return {
      badgeText:
        language === 'kn'
          ? 'ಸರ್ವರ್ ಸ್ವೀಕರಿಸಿದೆ (ಸಲ್ಲಿಸಲಾಗಿದೆ)'
          : 'Received by server (Submitted)',
      detailText:
        language === 'kn'
          ? `ಸರ್ವರ್ ರಸೀದಿ ಸಂಖ್ಯೆ: ${report.serverReceiptId}`
          : `Server confirmed receipt (Receipt ID: ${report.serverReceiptId}).`,
      isReceivedByServer: true,
    };
  }

  return {
    badgeText:
      language === 'kn'
        ? 'ಈ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗಿದೆ (ಪ್ರದರ್ಶನ)'
        : 'Saved on this device only (Demo)',
    detailText:
      language === 'kn'
        ? 'ಯಾವುದೇ ಸರ್ವರ್, ಪಂಚಾಯತ್ ಅಥವಾ ತುರ್ತು ಸೇವೆಗೆ ಕಳುಹಿಸಲಾಗಿಲ್ಲ. ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆಯೂ ಇಲ್ಲಿ ನೋಡಬಹುದು.'
        : 'Not received by a server and not sent to local authorities, Panchayat, or emergency services. Available offline on this device.',
    isReceivedByServer: false,
  };
}

/**
 * Projects a schematic map percentage coordinate (x, y in 0..100) into sample lat/lng coordinates.
 */
export function projectSchematicPercentToGeoPoint(xPercent: number, yPercent: number): GeoPoint {
  const clampedX = Math.max(8, Math.min(92, xPercent));
  const clampedY = Math.max(8, Math.min(92, yPercent));
  const lat = MAP_MAX_LAT - (clampedY / 100) * (MAP_MAX_LAT - MAP_MIN_LAT);
  const lng = MAP_MIN_LNG + (clampedX / 100) * (MAP_MAX_LNG - MAP_MIN_LNG);
  return {
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    x: Number(clampedX.toFixed(2)),
    y: Number(clampedY.toFixed(2)),
  };
}

/**
 * Projects a real GPS lat/lng coordinate onto the existing schematic map bounds (12..88).
 */
export function projectLatLngToGeoPoint(lat: number, lng: number): GeoPoint {
  const rawX = ((lng - MAP_MIN_LNG) / (MAP_MAX_LNG - MAP_MIN_LNG)) * 100;
  const rawY = (1 - (lat - MAP_MIN_LAT) / (MAP_MAX_LAT - MAP_MIN_LAT)) * 100;
  return {
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    x: Number(Math.max(12, Math.min(88, rawX)).toFixed(2)),
    y: Number(Math.max(12, Math.min(88, rawY)).toFixed(2)),
  };
}

/**
 * Generates a plain-language incident location description relative to the nearest known intersection.
 */
export function describeIncidentLocation(
  point: GeoPoint,
  intersections: RoadIntersection[]
): string {
  if (intersections.length === 0) {
    return `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}`;
  }

  let nearest = intersections[0];
  let bestDist = Infinity;

  for (const node of intersections) {
    const d = Math.hypot(node.location.x - point.x, node.location.y - point.y);
    if (d < bestDist) {
      bestDist = d;
      nearest = node;
    }
  }

  const distKm = calculateDistanceKm(point, nearest.location);
  if (distKm < 0.08) {
    return `At ${nearest.name}`;
  }
  return `Near ${nearest.name} (~${formatDistance(distKm)})`;
}

/**
 * Generates a human-friendly local demo report code (e.g., RESQ-RPT-4821).
 */
export function generateReportCode(
  existingCodes: string[] = [],
  randomFn: () => number = Math.random
): string {
  const existing = new Set(existingCodes);
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const num = Math.floor(1000 + randomFn() * 9000);
    const code = `RESQ-RPT-${num}`;
    if (!existing.has(code)) {
      return code;
    }
  }
  const fallback = String(Date.now()).slice(-4);
  return `RESQ-RPT-${fallback}`;
}

export function formatReportDateLabel(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatReportTimeLabel(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Validates photo metadata before attaching to a report.
 */
export function validatePhotoFileMeta(file: {
  name: string;
  type: string;
  sizeBytes: number;
}): string | null {
  if (!file.type || !file.type.startsWith('image/')) {
    return 'Please choose an image file (JPG, PNG, or WebP) for the photo.';
  }
  if (file.sizeBytes <= 0) {
    return 'This photo file appears empty. Please choose another photo.';
  }
  if (file.sizeBytes > MAX_PHOTO_BYTES) {
    return 'Photo is larger than 10 MB. Please choose a smaller photo.';
  }
  return null;
}

/**
 * Validates recorded short video clip metadata before attaching to a report.
 */
export function validateVideoClipMeta(file: {
  name: string;
  type: string;
  sizeBytes: number;
  durationSeconds?: number;
}): string | null {
  if (!file.type || !file.type.startsWith('video/')) {
    return 'Please choose or record a video file (MP4 or WebM) for the short clip.';
  }
  if (file.sizeBytes <= 0) {
    return 'This video clip appears empty. Please try recording or choosing another clip.';
  }
  if (file.sizeBytes > MAX_VIDEO_BYTES) {
    return 'Video clip is larger than 25 MB. Please record a shorter clip (up to 30 seconds).';
  }
  if (
    typeof file.durationSeconds === 'number' &&
    Number.isFinite(file.durationSeconds) &&
    file.durationSeconds > MAX_VIDEO_DURATION_SECONDS + 0.5
  ) {
    return `Video clip must be ${MAX_VIDEO_DURATION_SECONDS} seconds or shorter. Please record a shorter clip (not live streaming).`;
  }
  return null;
}

/**
 * Validates the resident hazard report draft before advancing to the Review screen or saving.
 */
export function validateHazardReportDraft(
  draft: HazardReportDraft
): HazardReportValidationErrors {
  const errors: HazardReportValidationErrors = {};

  if (!draft.category) {
    errors.category = 'Choose what kind of hazard you are reporting.';
  }

  if (!draft.incidentLocation) {
    errors.incidentLocation =
      'Place a pin on the map to mark where the incident is located.';
  }

  if (draft.description.trim().length > MAX_REPORT_DESCRIPTION_LENGTH) {
    errors.description = `Keep the description short (${MAX_REPORT_DESCRIPTION_LENGTH} characters or less).`;
  }

  if (draft.privatePhoto) {
    const photoErr = validatePhotoFileMeta({
      name: draft.privatePhoto.fileName,
      type: draft.privatePhoto.mimeType,
      sizeBytes: draft.privatePhoto.sizeBytes,
    });
    if (photoErr) errors.photo = photoErr;
  }

  if (draft.privateVideoClip) {
    const videoErr = validateVideoClipMeta({
      name: draft.privateVideoClip.fileName,
      type: draft.privateVideoClip.mimeType,
      sizeBytes: draft.privateVideoClip.sizeBytes,
      durationSeconds: draft.privateVideoClip.durationSeconds,
    });
    if (videoErr) errors.video = videoErr;
  }

  return errors;
}

export function hasValidationErrors(errors: HazardReportValidationErrors): boolean {
  return Object.keys(errors).length > 0;
}

/**
 * Saves an unfinished report locally as a Draft so residents can finish it later (even offline).
 */
export function buildDraftHazardReport(
  draft: HazardReportDraft,
  existingReports: ResidentHazardReport[],
  now: Date = new Date()
): ResidentHazardReport {
  const existing = draft.editingReportId
    ? existingReports.find((r) => r.id === draft.editingReportId)
    : undefined;
  const reportCode =
    existing?.reportCode ??
    generateReportCode(existingReports.map((r) => r.reportCode));
  const iso = now.toISOString();

  return {
    id:
      existing?.id ??
      `resident-report-${now.getTime()}-${reportCode.slice(-4)}`,
    reportCode,
    category: draft.category ?? 'other',
    incidentLocation: draft.incidentLocation,
    incidentLocationLabel:
      draft.incidentLocationLabel.trim() ||
      (draft.incidentLocation
        ? `${draft.incidentLocation.lat.toFixed(4)}, ${draft.incidentLocation.lng.toFixed(4)}`
        : 'Incident location not pinned yet'),
    locationChosenBy: draft.locationChosenBy,
    description: draft.description.trim(),
    privatePhoto: draft.privatePhoto
      ? { ...draft.privatePhoto, isPrivateToReport: true }
      : null,
    privateVideoClip: draft.privateVideoClip
      ? { ...draft.privateVideoClip, isPrivateToReport: true }
      : null,
    status: 'draft',
    sourceKind: existing?.sourceKind ?? 'resident_device',
    latestReview: existing?.latestReview ?? null,
    reviewHistory: existing?.reviewHistory ?? [],
    deliveryState: 'saved_on_device_only',
    serverReceiptId: null,
    serverReceivedAtIso: null,
    isDemoLocalOnly: true,
    sentToAuthorities: false,
    createdAtIso: existing?.createdAtIso ?? iso,
    createdAtLabel: existing?.createdAtLabel ?? formatReportTimeLabel(now),
    createdDateLabel: existing?.createdDateLabel ?? formatReportDateLabel(now),
    updatedAtIso: iso,
  };
}

/**
 * Creates a finalized local-only demo ResidentHazardReport from a validated draft.
 * If saved while offline, marks status as 'waiting_to_send' (still saved on device only).
 * Never marks a report as 'Submitted' or 'received_by_server' because no backend server exists.
 */
export function buildSavedHazardReport(
  draft: HazardReportDraft,
  existingReports: ResidentHazardReport[],
  now: Date = new Date(),
  options: { isOffline?: boolean } = {}
): ResidentHazardReport {
  if (!draft.category || !draft.incidentLocation) {
    throw new Error('Cannot save report without category and incident location.');
  }
  const existing = draft.editingReportId
    ? existingReports.find((r) => r.id === draft.editingReportId)
    : undefined;
  const reportCode =
    existing?.reportCode ??
    generateReportCode(existingReports.map((r) => r.reportCode));
  const iso = now.toISOString();

  return {
    id:
      existing?.id ??
      `resident-report-${now.getTime()}-${reportCode.slice(-4)}`,
    reportCode,
    category: draft.category,
    incidentLocation: draft.incidentLocation,
    incidentLocationLabel:
      draft.incidentLocationLabel.trim() ||
      `${draft.incidentLocation.lat.toFixed(4)}, ${draft.incidentLocation.lng.toFixed(4)}`,
    locationChosenBy: draft.locationChosenBy,
    description: draft.description.trim(),
    privatePhoto: draft.privatePhoto
      ? { ...draft.privatePhoto, isPrivateToReport: true }
      : null,
    privateVideoClip: draft.privateVideoClip
      ? { ...draft.privateVideoClip, isPrivateToReport: true }
      : null,
    status: options.isOffline ? 'waiting_to_send' : 'pending_review',
    sourceKind: existing?.sourceKind ?? 'resident_device',
    latestReview: existing?.latestReview ?? null,
    reviewHistory: existing?.reviewHistory ?? [],
    deliveryState: 'saved_on_device_only',
    serverReceiptId: null,
    serverReceivedAtIso: null,
    isDemoLocalOnly: true,
    sentToAuthorities: false,
    createdAtIso: existing?.createdAtIso ?? iso,
    createdAtLabel: existing?.createdAtLabel ?? formatReportTimeLabel(now),
    createdDateLabel: existing?.createdDateLabel ?? formatReportDateLabel(now),
    updatedAtIso: iso,
  };
}

/**
 * Offline-safe SVG data URL depicting a sample waterlogged road diagram for the prototype incoming queue.
 * Never depends on external image hosts and stays strictly inside resident/coordinator private views.
 */
function buildSampleDemoPhotoDataUrl(title: string, subtitle: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#cbd5e1"/>
        <stop offset="100%" stop-color="#94a3b8"/>
      </linearGradient>
    </defs>
    <rect width="640" height="210" fill="url(#sky)"/>
    <rect y="210" width="640" height="150" fill="#64748b"/>
    <path d="M0 248 Q160 232 320 248 T640 248 L640 360 L0 360 Z" fill="#1d4ed8" fill-opacity="0.45"/>
    <path d="M0 284 Q160 268 320 284 T640 284 L640 360 L0 360 Z" fill="#1e3a8a" fill-opacity="0.45"/>
    <rect x="44" y="138" width="96" height="72" rx="6" fill="#475569"/>
    <rect x="492" y="122" width="108" height="88" rx="6" fill="#334155"/>
    <rect x="24" y="24" width="330" height="36" rx="8" fill="#0f2438" fill-opacity="0.9"/>
    <text x="40" y="47" font-family="sans-serif" font-size="14" font-weight="700" fill="#fde68a">PROTOTYPE SAMPLE PHOTO · LOCAL DEMO</text>
    <text x="28" y="322" font-family="sans-serif" font-size="18" font-weight="700" fill="#ffffff">${title}</text>
    <text x="28" y="344" font-family="sans-serif" font-size="13" fill="#e2e8f0">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Prototype incoming sample reports so authorized Panchayat / disaster-response staff
 * can immediately inspect incoming pins, descriptions, and sample media on the
 * Coordinator Review screen without a backend server.
 */
export function buildSampleIncomingCoordinatorReports(
  now: Date = new Date()
): ResidentHazardReport[] {
  const tenMinAgo = new Date(now.getTime() - 12 * 60 * 1000);
  const twentyEightMinAgo = new Date(now.getTime() - 28 * 60 * 1000);

  return [
    {
      id: 'sample-incoming-report-1042',
      reportCode: 'RESQ-RPT-1042',
      category: 'flooding_rising_water',
      incidentLocation: { lat: 15.3638, lng: 75.1342, x: 71.2, y: 63.7 },
      incidentLocationLabel: 'Near Canal Bridge Rd (~120 m east)',
      locationChosenBy: 'map_pin',
      description:
        'Sample incoming report: Knee-deep runoff pooling across the low approach road east of Canal Bridge after heavy rain.',
      privatePhoto: {
        kind: 'photo',
        fileName: 'sample_canal_bridge_water.svg',
        mimeType: 'image/svg+xml',
        sizeBytes: 1840,
        localPreviewUrl: buildSampleDemoPhotoDataUrl(
          'Canal Bridge East Approach',
          'Sample attached photo for coordinator review prototype'
        ),
        isPrivateToReport: true,
      },
      privateVideoClip: null,
      status: 'pending_review',
      sourceKind: 'sample_incoming_demo',
      latestReview: null,
      reviewHistory: [],
      deliveryState: 'saved_on_device_only',
      serverReceiptId: null,
      serverReceivedAtIso: null,
      isDemoLocalOnly: true,
      sentToAuthorities: false,
      createdAtIso: tenMinAgo.toISOString(),
      createdAtLabel: formatReportTimeLabel(tenMinAgo),
      createdDateLabel: formatReportDateLabel(tenMinAgo),
      updatedAtIso: tenMinAgo.toISOString(),
    },
    {
      id: 'sample-incoming-report-1087',
      reportCode: 'RESQ-RPT-1087',
      category: 'landslide_debris',
      incidentLocation: { lat: 15.3746, lng: 75.1205, x: 30.9, y: 23.7 },
      incidentLocationLabel: 'Near North Main Rd & Relief Cross (~210 m west)',
      locationChosenBy: 'map_pin',
      description:
        'Sample incoming report: Mud and loose branches slipped onto the outer shoulder near the hill culvert; one lane still open.',
      privatePhoto: null,
      privateVideoClip: null,
      status: 'pending_review',
      sourceKind: 'sample_incoming_demo',
      latestReview: null,
      reviewHistory: [],
      deliveryState: 'saved_on_device_only',
      serverReceiptId: null,
      serverReceivedAtIso: null,
      isDemoLocalOnly: true,
      sentToAuthorities: false,
      createdAtIso: twentyEightMinAgo.toISOString(),
      createdAtLabel: formatReportTimeLabel(twentyEightMinAgo),
      createdDateLabel: formatReportDateLabel(twentyEightMinAgo),
      updatedAtIso: twentyEightMinAgo.toISOString(),
    },
  ];
}

/**
 * Ensures the prototype incoming sample reports are present alongside any resident-saved reports
 * without duplicating existing records.
 */
export function ensureSampleIncomingReports(
  existingReports: ResidentHazardReport[],
  now: Date = new Date()
): ResidentHazardReport[] {
  const existingIds = new Set(existingReports.map((r) => r.id));
  const missingSamples = buildSampleIncomingCoordinatorReports(now).filter(
    (sample) => !existingIds.has(sample.id)
  );
  if (missingSamples.length === 0) return existingReports;
  return sortResidentReportsNewestFirst([...existingReports, ...missingSamples]);
}

/**
 * Reports created by the resident on this device (shown in "My Reports").
 */
export function getResidentOwnReports(
  reports: ResidentHazardReport[]
): ResidentHazardReport[] {
  return sortResidentReportsNewestFirst(
    reports.filter((r) => r.sourceKind !== 'sample_incoming_demo')
  );
}

/**
 * Incoming non-draft reports with an incident pin (shown on the Coordinator Review map and list).
 */
export function getCoordinatorIncomingReports(
  reports: ResidentHazardReport[]
): ResidentHazardReport[] {
  return sortResidentReportsNewestFirst(
    reports.filter((r) => r.status !== 'draft' && r.incidentLocation !== null)
  );
}

export interface CoordinatorReviewInput {
  reportId: string;
  decision: CoordinatorReviewDecision;
  reviewerName: string;
  reviewerRole?: string;
  reason?: string;
  now?: Date;
}

export interface CoordinatorReviewValidationErrors {
  reviewerName?: string;
  reason?: string;
}

export function validateCoordinatorReviewInput(input: {
  reviewerName: string;
  reason?: string;
}): CoordinatorReviewValidationErrors {
  const errors: CoordinatorReviewValidationErrors = {};
  if (!input.reviewerName || input.reviewerName.trim().length < 2) {
    errors.reviewerName =
      'Enter the reviewer name so this status change can be traced.';
  }
  if (input.reason && input.reason.trim().length > MAX_REVIEW_REASON_LENGTH) {
    errors.reason = `Keep the optional review reason under ${MAX_REVIEW_REASON_LENGTH} characters.`;
  }
  return errors;
}

/**
 * Applies a coordinator review decision (Verified, Not confirmed, Duplicate, Resolved) locally,
 * recording reviewer identity, timestamp, and optional reason for traceability.
 * Never claims server receipt and never sends public alerts, SMS, cell broadcasts, or emergency dispatches.
 */
export function applyCoordinatorReviewDecision(
  reports: ResidentHazardReport[],
  input: CoordinatorReviewInput
): ResidentHazardReport[] {
  const trimmedName = input.reviewerName.trim();
  if (trimmedName.length < 2) {
    throw new Error('Reviewer name is required to trace status changes.');
  }
  const trimmedRole =
    input.reviewerRole?.trim() || DEFAULT_PROTOTYPE_REVIEWER_ROLE;
  const trimmedReason = (input.reason ?? '').trim().slice(0, MAX_REVIEW_REASON_LENGTH);
  const now = input.now ?? new Date();
  const iso = now.toISOString();

  return reports.map((report) => {
    if (report.id !== input.reportId) return report;

    const auditEntry: ReportReviewAuditEntry = {
      id: `review-${now.getTime()}-${report.reviewHistory.length + 1}`,
      previousStatus: report.status,
      newStatus: input.decision,
      reviewerName: trimmedName,
      reviewerRole: trimmedRole,
      reason: trimmedReason,
      reviewedAtIso: iso,
      reviewedAtLabel: formatReportTimeLabel(now),
      reviewedDateLabel: formatReportDateLabel(now),
      isPrototypeLocalOnly: true,
    };

    return {
      ...report,
      status: input.decision,
      latestReview: auditEntry,
      reviewHistory: [auditEntry, ...report.reviewHistory],
      deliveryState: 'saved_on_device_only',
      serverReceiptId: null,
      serverReceivedAtIso: null,
      isDemoLocalOnly: true,
      sentToAuthorities: false,
      updatedAtIso: iso,
    };
  });
}

/**
 * Updates a local demo report's preview status without ever claiming server receipt or sending to authorities.
 */
export function updateDemoReportStatus(
  reports: ResidentHazardReport[],
  reportId: string,
  nextStatus: HazardReportStatus,
  now: Date = new Date()
): ResidentHazardReport[] {
  return reports.map((report) => {
    if (report.id !== reportId) return report;
    return {
      ...report,
      status: nextStatus,
      deliveryState: 'saved_on_device_only',
      serverReceiptId: null,
      serverReceivedAtIso: null,
      isDemoLocalOnly: true,
      sentToAuthorities: false,
      updatedAtIso: now.toISOString(),
    };
  });
}

export function sortResidentReportsNewestFirst(
  reports: ResidentHazardReport[]
): ResidentHazardReport[] {
  return [...reports].sort((a, b) => {
    const timeA = Date.parse(a.updatedAtIso || a.createdAtIso) || 0;
    const timeB = Date.parse(b.updatedAtIso || b.createdAtIso) || 0;
    return timeB - timeA;
  });
}

export function filterResidentReportsByStatus(
  reports: ResidentHazardReport[],
  statusFilter: 'all' | HazardReportStatus
): ResidentHazardReport[] {
  const sorted = sortResidentReportsNewestFirst(reports);
  if (statusFilter === 'all') return sorted;
  return sorted.filter((r) => r.status === statusFilter);
}

/**
 * Converts a saved non-draft report into a privacy-safe public map pin for the Emergency Map.
 * - Excludes drafts, reports without a location, and reports marked Not confirmed or Duplicate.
 * - Clearly distinguishes Verified reports from Unverified (Pending review / Waiting to send) reports.
 * - Intentionally strips localPreviewUrl, localMediaKey, and file payloads so private media
 *   is NEVER shown publicly on the map.
 */
export function toPublicPendingMapPin(
  report: ResidentHazardReport
): PublicPendingReportMapPin | null {
  if (
    report.status === 'draft' ||
    report.status === 'not_confirmed' ||
    report.status === 'duplicate' ||
    !report.incidentLocation
  ) {
    return null;
  }
  const cat = getHazardCategoryOption(report.category);
  const statusMeta = getHazardReportStatusMeta(report.status);
  return {
    id: report.id,
    reportCode: report.reportCode,
    category: report.category,
    categoryLabelEn: cat.labelEn,
    categoryLabelKn: cat.labelKn,
    incidentLocation: report.incidentLocation,
    incidentLocationLabel: report.incidentLocationLabel,
    description: report.description,
    status: report.status,
    isVerified: report.status === 'verified',
    statusLabelEn: statusMeta.labelEn,
    statusLabelKn: statusMeta.labelKn,
    createdAtLabel: report.createdAtLabel,
    reviewedByLabel: report.latestReview
      ? `${report.latestReview.reviewerName} (${report.latestReview.reviewerRole})`
      : undefined,
    reviewedAtLabel: report.latestReview
      ? `${report.latestReview.reviewedDateLabel} · ${report.latestReview.reviewedAtLabel}`
      : undefined,
    reviewReason: report.latestReview?.reason || undefined,
    hasPrivatePhoto: Boolean(report.privatePhoto),
    hasPrivateVideoClip: Boolean(report.privateVideoClip),
    isDemoLocalOnly: true,
    sentToAuthorities: false,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// --- Local-only demo persistence (never sent to any server, Panchayat, or emergency service) ---

export interface SimpleStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function getSafeStorage(storage?: SimpleStorageLike | null): SimpleStorageLike | null {
  if (storage !== undefined) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeLoadedReport(raw: Record<string, unknown>): ResidentHazardReport | null {
  if (
    typeof raw.id !== 'string' ||
    typeof raw.reportCode !== 'string' ||
    typeof raw.category !== 'string'
  ) {
    return null;
  }

  const rawStatus = typeof raw.status === 'string' ? raw.status : 'pending_review';
  const status: HazardReportStatus = VALID_REPORT_STATUS_SET.has(
    rawStatus as HazardReportStatus
  )
    ? (rawStatus as HazardReportStatus)
    : 'pending_review';

  const createdAtIso =
    typeof raw.createdAtIso === 'string' ? raw.createdAtIso : new Date().toISOString();
  const parsedDate = new Date(createdAtIso);
  const validDate = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;

  const createdDateLabel =
    typeof raw.createdDateLabel === 'string' && raw.createdDateLabel.trim().length > 0
      ? raw.createdDateLabel
      : formatReportDateLabel(validDate);
  const createdAtLabel =
    typeof raw.createdAtLabel === 'string' && raw.createdAtLabel.trim().length > 0
      ? raw.createdAtLabel
      : formatReportTimeLabel(validDate);

  // Never trust a cached entry claiming server receipt unless it has a real serverReceiptId
  const serverReceiptId =
    typeof raw.serverReceiptId === 'string' && raw.serverReceiptId.trim().length > 0
      ? raw.serverReceiptId
      : null;
  const deliveryState =
    raw.deliveryState === 'received_by_server' && serverReceiptId
      ? 'received_by_server'
      : 'saved_on_device_only';

  const normalizeAuditEntry = (entry: unknown): ReportReviewAuditEntry | null => {
    if (!entry || typeof entry !== 'object') return null;
    const obj = entry as Record<string, unknown>;
    const newStatus = obj.newStatus as CoordinatorReviewDecision;
    if (!VALID_COORDINATOR_DECISION_SET.has(newStatus)) return null;
    if (typeof obj.reviewerName !== 'string' || !obj.reviewerName.trim()) return null;
    const prevRaw = typeof obj.previousStatus === 'string' ? obj.previousStatus : 'pending_review';
    const previousStatus: HazardReportStatus = VALID_REPORT_STATUS_SET.has(
      prevRaw as HazardReportStatus
    )
      ? (prevRaw as HazardReportStatus)
      : 'pending_review';
    const reviewedAtIso =
      typeof obj.reviewedAtIso === 'string' ? obj.reviewedAtIso : createdAtIso;
    const parsedRev = new Date(reviewedAtIso);
    const validRev = Number.isNaN(parsedRev.getTime()) ? validDate : parsedRev;
    return {
      id: typeof obj.id === 'string' ? obj.id : `review-${validRev.getTime()}`,
      previousStatus,
      newStatus,
      reviewerName: obj.reviewerName.trim(),
      reviewerRole:
        typeof obj.reviewerRole === 'string' && obj.reviewerRole.trim()
          ? obj.reviewerRole.trim()
          : DEFAULT_PROTOTYPE_REVIEWER_ROLE,
      reason: typeof obj.reason === 'string' ? obj.reason : '',
      reviewedAtIso,
      reviewedAtLabel:
        typeof obj.reviewedAtLabel === 'string' && obj.reviewedAtLabel.trim()
          ? obj.reviewedAtLabel
          : formatReportTimeLabel(validRev),
      reviewedDateLabel:
        typeof obj.reviewedDateLabel === 'string' && obj.reviewedDateLabel.trim()
          ? obj.reviewedDateLabel
          : formatReportDateLabel(validRev),
      isPrototypeLocalOnly: true,
    };
  };

  const reviewHistory = Array.isArray(raw.reviewHistory)
    ? raw.reviewHistory
        .map(normalizeAuditEntry)
        .filter((e): e is ReportReviewAuditEntry => e !== null)
    : [];
  const latestReview =
    normalizeAuditEntry(raw.latestReview) ?? reviewHistory[0] ?? null;
  const sourceKind: ReportSourceKind =
    raw.sourceKind === 'sample_incoming_demo'
      ? 'sample_incoming_demo'
      : 'resident_device';

  return {
    id: raw.id,
    reportCode: raw.reportCode,
    category: raw.category as HazardReportCategoryId,
    incidentLocation: (raw.incidentLocation as GeoPoint | null) ?? null,
    incidentLocationLabel:
      typeof raw.incidentLocationLabel === 'string'
        ? raw.incidentLocationLabel
        : 'Incident location not pinned yet',
    locationChosenBy:
      raw.locationChosenBy === 'gps_then_map' ? 'gps_then_map' : 'map_pin',
    description: typeof raw.description === 'string' ? raw.description : '',
    privatePhoto: (raw.privatePhoto as ResidentHazardReport['privatePhoto']) ?? null,
    privateVideoClip:
      (raw.privateVideoClip as ResidentHazardReport['privateVideoClip']) ?? null,
    status,
    sourceKind,
    latestReview,
    reviewHistory,
    deliveryState,
    serverReceiptId,
    serverReceivedAtIso:
      deliveryState === 'received_by_server' && typeof raw.serverReceivedAtIso === 'string'
        ? raw.serverReceivedAtIso
        : null,
    isDemoLocalOnly: deliveryState !== 'received_by_server',
    sentToAuthorities: deliveryState === 'received_by_server',
    createdAtIso,
    createdAtLabel,
    createdDateLabel,
    updatedAtIso:
      typeof raw.updatedAtIso === 'string' ? raw.updatedAtIso : createdAtIso,
  };
}

export function loadSavedHazardReports(
  storage?: SimpleStorageLike | null
): ResidentHazardReport[] {
  const store = getSafeStorage(storage);
  if (!store) return [];
  try {
    const raw = store.getItem(RESIDENT_REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item) =>
        item && typeof item === 'object'
          ? normalizeLoadedReport(item as Record<string, unknown>)
          : null
      )
      .filter((item): item is ResidentHazardReport => item !== null);
  } catch {
    return [];
  }
}

export function persistHazardReports(
  reports: ResidentHazardReport[],
  storage?: SimpleStorageLike | null
): void {
  const store = getSafeStorage(storage);
  if (!store) return;
  try {
    // Strip transient blob: URLs on persistence while retaining localMediaKey (IndexedDB) & data URLs
    const serializable = reports.map((report) => ({
      ...report,
      privatePhoto: report.privatePhoto
        ? {
            ...report.privatePhoto,
            localPreviewUrl: report.privatePhoto.localPreviewUrl?.startsWith('blob:')
              ? undefined
              : report.privatePhoto.localPreviewUrl,
          }
        : null,
      privateVideoClip: report.privateVideoClip
        ? {
            ...report.privateVideoClip,
            localPreviewUrl: report.privateVideoClip.localPreviewUrl?.startsWith('blob:')
              ? undefined
              : report.privateVideoClip.localPreviewUrl,
          }
        : null,
    }));
    store.setItem(RESIDENT_REPORTS_STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota errors cleanly in demo mode
  }
}
