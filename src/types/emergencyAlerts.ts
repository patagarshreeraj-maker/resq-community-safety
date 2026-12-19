import type { AppLanguage, GeoPoint } from './emergencyMap';

export type AlertSeverity = 'high' | 'medium' | 'low';

/**
 * 4 distinct trust & verification tiers.
 * In v1, built-in sample alerts strictly use fictional demo / demo-preview tiers.
 * `official_partner_only` is reserved exclusively for future authorized government feeds
 * and is never populated with invented agencies in v1.
 */
export type AlertTrustTier =
  | 'fictional_demo'
  | 'official_partner_only'
  | 'verified_local_demo'
  | 'unverified_local_demo';

export type AlertLifecycleStatus = 'active' | 'updated' | 'expired';

export type AlertHazardType =
  | 'flooded_road'
  | 'rising_water'
  | 'fallen_tree_wires'
  | 'heavy_rain_watch'
  | 'all_clear_update';

export type AlertFilterMode = 'all' | 'my_area' | 'high_risk' | 'active_only';

export interface LocalizedAlertCopy {
  title: string;
  plainSummary: string;
  spokenScript: string;
  areaLandmarkNote: string;
  placeholderSteps: string[];
}

export interface VillagePanchayatArea {
  id: string;
  nameEn: string;
  nameKn: string;
  panchayatEn: string;
  panchayatKn: string;
  descriptionEn: string;
  descriptionKn: string;
  center: GeoPoint;
  defaultZoom: number;
}

export interface EmergencyAlert {
  id: string;
  hazardType: AlertHazardType;
  severity: AlertSeverity;
  trustTier: AlertTrustTier;
  lifecycleStatus: AlertLifecycleStatus;
  areaId: string;
  affectedRadiusPercent: number;
  mapFocusPoint: GeoPoint;
  issuedAtEpochMs: number;
  updatedAtEpochMs: number;
  expiresAtEpochMs: number;
  issuedLabel: string;
  updatedLabel: string;
  expiresLabel: string;
  sourceNameEn: string;
  sourceNameKn: string;
  verificationNoteEn: string;
  verificationNoteKn: string;
  linkedPlaceId?: string;
  linkedRoadSegmentIds: string[];
  linkedShelterId?: string;
  copy: Record<AppLanguage, LocalizedAlertCopy>;
}

export interface AlertAreaSelection {
  primaryAreaId: string;
  watchedAreaIds: string[];
  selectionSource: 'manual' | 'gps';
  savedAtIso: string;
}

export interface CachedAlertsBundle {
  alerts: EmergencyAlert[];
  readAlertIds: string[];
  lastCheckedIso: string;
  sourceNote: string;
}

export interface AlertFreshnessState {
  isStale: boolean;
  ageMinutes: number;
  formattedTime: string;
  ageLabel: string;
  warningMessageEn: string | null;
  warningMessageKn: string | null;
}
