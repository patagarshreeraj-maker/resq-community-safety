import type { GeoPoint } from './emergencyMap';

export type HazardReportCategoryId =
  | 'flooding_rising_water'
  | 'blocked_damaged_road_bridge'
  | 'landslide_debris'
  | 'earthquake_damage'
  | 'shelter_full_supplies_unavailable'
  | 'other';

export type HazardReportStatus =
  | 'draft'
  | 'waiting_to_send'
  | 'pending_review'
  | 'verified'
  | 'not_confirmed'
  | 'duplicate'
  | 'resolved';

/**
 * Explicit delivery/sync truth for a report.
 * "Submitted" is NEVER shown unless deliveryState === 'received_by_server' with a serverReceiptId.
 */
export type ReportDeliveryState = 'saved_on_device_only' | 'received_by_server';

export interface HazardReportStatusMeta {
  id: HazardReportStatus;
  labelEn: string;
  labelKn: string;
  explanationEn: string;
  explanationKn: string;
  tone: 'slate' | 'amber' | 'blue' | 'emerald' | 'rose';
}

export interface HazardReportCategoryOption {
  id: HazardReportCategoryId;
  labelEn: string;
  labelKn: string;
  helperEn: string;
  helperKn: string;
}

export interface PrivateReportMedia {
  kind: 'photo' | 'video';
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  /** Optional clip length in seconds for recorded video clips (max 30s). */
  durationSeconds?: number;
  /** Local IndexedDB media key so residents can view their own photo/video offline after reload. */
  localMediaKey?: string;
  /** Session-local object URL or data URL kept strictly private to the resident's own report views. */
  localPreviewUrl?: string;
  /** Explicit privacy flag enforced across views. */
  isPrivateToReport: true;
}

export type CoordinatorReviewDecision =
  | 'verified'
  | 'not_confirmed'
  | 'duplicate'
  | 'resolved';

export type ReportSourceKind = 'resident_device' | 'sample_incoming_demo';

export interface ReportReviewAuditEntry {
  id: string;
  previousStatus: HazardReportStatus;
  newStatus: CoordinatorReviewDecision;
  reviewerName: string;
  reviewerRole: string;
  reason: string;
  reviewedAtIso: string;
  reviewedAtLabel: string;
  reviewedDateLabel: string;
  isPrototypeLocalOnly: true;
}

export interface ResidentHazardReport {
  id: string;
  reportCode: string;
  category: HazardReportCategoryId;
  incidentLocation: GeoPoint | null;
  incidentLocationLabel: string;
  locationChosenBy: 'map_pin' | 'gps_then_map';
  description: string;
  /** Kept strictly private to the resident's report & coordinator review; never shown publicly on the map. */
  privatePhoto: PrivateReportMedia | null;
  /** Short recorded clip only (not live streaming); kept strictly private to the report & coordinator review. */
  privateVideoClip: PrivateReportMedia | null;
  status: HazardReportStatus;
  /** Distinguishes reports created by the resident on this device vs prototype incoming demo reports. */
  sourceKind?: ReportSourceKind;
  /** Most recent coordinator review decision for traceability. */
  latestReview: ReportReviewAuditEntry | null;
  /** Full chronological trace of coordinator review status changes. */
  reviewHistory: ReportReviewAuditEntry[];
  /** Explicit server receipt status — always 'saved_on_device_only' while no server exists. */
  deliveryState: ReportDeliveryState;
  /** Only populated when a real backend confirms receipt. Always null in local demo mode. */
  serverReceiptId: string | null;
  /** Only populated when a real backend confirms receipt. Always null in local demo mode. */
  serverReceivedAtIso: string | null;
  isDemoLocalOnly: boolean;
  sentToAuthorities: boolean;
  createdAtIso: string;
  createdAtLabel: string;
  createdDateLabel: string;
  updatedAtIso: string;
}

export interface HazardReportDraft {
  /** When resuming an existing Draft report from My Reports, holds its id so saving updates it in place. */
  editingReportId?: string;
  category: HazardReportCategoryId | null;
  incidentLocation: GeoPoint | null;
  incidentLocationLabel: string;
  locationChosenBy: 'map_pin' | 'gps_then_map';
  description: string;
  privatePhoto: PrivateReportMedia | null;
  privateVideoClip: PrivateReportMedia | null;
}

export interface HazardReportValidationErrors {
  category?: string;
  incidentLocation?: string;
  description?: string;
  photo?: string;
  video?: string;
}

/**
 * Sanitized map-pin view model for a resident hazard report on the public Emergency Map.
 * Intentionally omits private photo/video media so public map overlays can never render it.
 * Visually distinguishes verified vs unverified reports.
 */
export interface PublicPendingReportMapPin {
  id: string;
  reportCode: string;
  category: HazardReportCategoryId;
  categoryLabelEn: string;
  categoryLabelKn: string;
  incidentLocation: GeoPoint;
  incidentLocationLabel: string;
  description: string;
  status: HazardReportStatus;
  isVerified: boolean;
  statusLabelEn: string;
  statusLabelKn: string;
  createdAtLabel: string;
  reviewedByLabel?: string;
  reviewedAtLabel?: string;
  reviewReason?: string;
  hasPrivatePhoto: boolean;
  hasPrivateVideoClip: boolean;
  isDemoLocalOnly: true;
  sentToAuthorities: false;
}
