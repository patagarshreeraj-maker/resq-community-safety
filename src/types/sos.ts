import type { GeoPoint } from './emergencyMap';

export type SosHelpType = 'medical' | 'trapped' | 'evacuation' | 'other';

export interface SosHelpTypeOption {
  id: SosHelpType;
  labelEn: string;
  labelKn: string;
  helperEn: string;
  helperKn: string;
}

export type SosLifecycleStatus =
  | 'active'
  | 'acknowledged'
  | 'help_on_the_way'
  | 'resolved'
  | 'cancelled';

/**
 * Honest delivery states for trusted contacts and responder channels.
 * 'sent' and 'received' MUST ONLY be set when a real configured backend confirms receipt.
 */
export type SosDeliveryStatus =
  | 'saved'
  | 'sending'
  | 'sent'
  | 'received'
  | 'unable_to_send'
  | 'not_selected';

export type SosLocationSource = 'gps' | 'manual_pin';

export interface SosLocationCapture {
  point: GeoPoint;
  accuracyMeters: number | null;
  capturedAtIso: string;
  capturedAtLabel: string;
  source: SosLocationSource;
  areaLabel: string;
}

/**
 * Resident's locally saved profile & explicit per-field sharing consent.
 * Unchecked fields are NEVER included in an SOS request payload.
 */
export interface ResidentSosProfile {
  fullName: string;
  callbackNumber: string;
  medicalOrAccessibilityNote: string;
  shareNameInSos: boolean;
  shareCallbackNumberInSos: boolean;
  shareMedicalNoteInSos: boolean;
}

/** Snapshot of ONLY the profile fields the resident explicitly chose to share in a given SOS. */
export interface SharedSosProfileSnapshot {
  name: string | null;
  callbackNumber: string | null;
  medicalOrAccessibilityNote: string | null;
}

export interface SosContactDeliveryRecord {
  contactId: string;
  contactLabel: string;
  relationship: string;
  phoneNumber: string;
  isPlaceholderPhone: boolean;
  receivesExactLocation: boolean;
  deliveryStatus: SosDeliveryStatus;
  /** Only populated when an actual backend service confirms delivery. */
  serverConfirmedAtIso: string | null;
  statusDetail: string;
}

export type SosResponderRole = 'authorized_responder' | 'verified_volunteer';

export interface SosResponderEvent {
  id: string;
  action: 'acknowledged' | 'accepted_dispatch' | 'resolved';
  responderName: string;
  responderRoleLabel: string;
  responderKind: SosResponderRole;
  timestampIso: string;
  timestampLabel: string;
  note: string;
}

export type SosRequestSource = 'resident_device' | 'sample_incoming_demo';

export interface SosRequest {
  id: string;
  sosCode: string;
  source: SosRequestSource;
  message: string;
  helpType: SosHelpType | null;
  note: string;
  status: SosLifecycleStatus;
  createdAtIso: string;
  createdAtLabel: string;
  createdDateLabel: string;
  updatedAtIso: string;
  /** True ONLY while status is active / acknowledged / help_on_the_way. Always false once cancelled or resolved. */
  isSharingLocation: boolean;
  /**
   * Exact coordinates captured ONLY during an active SOS.
   * Cleared to null immediately when cancelled or resolved so exact location is never stored outside an active SOS.
   */
  exactLocation: SosLocationCapture | null;
  /** Coarse non-exact neighborhood/landmark label safe for opted-in nearby volunteers before acceptance and local history. */
  approximateAreaLabel: string;
  /** Coarse distance note for nearby volunteer preview before accepting. */
  approximateDistanceLabel: string;
  sharedProfile: SharedSosProfileSnapshot;
  contactDeliveries: SosContactDeliveryRecord[];
  /** Strictly true ONLY after an authorized responder or verified volunteer confirms/accepts the SOS. */
  helpIsOnTheWay: boolean;
  assignedResponderName: string | null;
  assignedResponderRole: string | null;
  acceptedByVolunteerId: string | null;
  responderEvents: SosResponderEvent[];
  /** Honest backend/integration flags — never fabricate server delivery or ERSS dispatch. */
  isDemoLocalOnly: boolean;
  backendConfigured: boolean;
  governmentConnectionConfigured: boolean;
}

export interface ResponderViewableSosItem {
  request: SosRequest;
  canViewExactLocation: boolean;
  canViewPersonalDetails: boolean;
  requiresVolunteerAcceptanceFirst: boolean;
}

export interface PersistedSosState {
  profile: ResidentSosProfile;
  requests: SosRequest[];
  isVolunteerOptedIn: boolean;
}
