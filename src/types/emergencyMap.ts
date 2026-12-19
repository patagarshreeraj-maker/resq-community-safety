export type PlaceCategory = 'shelters' | 'hazards' | 'safeAreas';

export type ShelterStatus = 'open' | 'full';

export type HazardSeverity = 'high' | 'medium' | 'low';

export type HazardConfirmationStatus = 'confirmed' | 'unconfirmed';

export type MapVisualStyle = 'normal' | 'satellite';

export type WorkspaceViewMode =
  | 'home'
  | 'map'
  | 'list'
  | 'alerts'
  | 'my_reports'
  | 'coordinator_review'
  | 'sos';

export type AppLanguage = 'en' | 'kn';

export interface GeoPoint {
  lat: number;
  lng: number;
  /** Schematic canvas percentage X (0–100) */
  x: number;
  /** Schematic canvas percentage Y (0–100) */
  y: number;
}

export interface BaseMapPlace {
  id: string;
  category: PlaceCategory;
  name: string;
  address: string;
  location: GeoPoint;
  nearestNodeId: string;
  lastUpdated: string;
}

export interface ShelterPlace extends BaseMapPlace {
  category: 'shelters';
  status: ShelterStatus;
  availableBeds: number;
  totalBeds: number;
  supplies: string[];
  accessibilityNote: string;
}

export interface RoadHazardPlace extends BaseMapPlace {
  category: 'hazards';
  hazardType: string;
  severity: HazardSeverity;
  confirmationStatus: HazardConfirmationStatus;
  reportedAt: string;
  advisory: string;
  affectedRoadId?: string;
}

export interface SafeAreaPlace extends BaseMapPlace {
  category: 'safeAreas';
  elevationNote: string;
  facilities: string[];
  capacityEstimate: string;
}

export type MapPlace = ShelterPlace | RoadHazardPlace | SafeAreaPlace;

export interface RoadIntersection {
  id: string;
  name: string;
  location: GeoPoint;
  isManualStartOption?: boolean;
  description?: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  fromNodeId: string;
  toNodeId: string;
  distanceMeters: number;
  isArterial: boolean;
  hazardId?: string;
}

export interface MapFilters {
  shelters: boolean;
  hazards: boolean;
  safeAreas: boolean;
}

export interface UserStartingLocation {
  label: string;
  source: 'gps' | 'manual';
  location: GeoPoint;
  nodeId?: string;
}

export type LocationPermissionState =
  | 'idle'
  | 'requesting'
  | 'granted'
  | 'denied'
  | 'manual';

export type TurnInstructionType =
  | 'start'
  | 'straight'
  | 'left'
  | 'right'
  | 'arrive';

export interface RouteDirectionStep {
  id: string;
  turn: TurnInstructionType;
  instruction: string;
  roadName: string;
  distanceMeters: number;
  cautionNote?: string;
}

export interface ComputedSafeRoute {
  id: string;
  label: string;
  isAlternate: boolean;
  originNodeId: string;
  originLabel: string;
  destinationShelter: ShelterPlace;
  nodeIds: string[];
  roadSegmentIds: string[];
  totalDistanceMeters: number;
  estimatedWalkMinutes: number;
  estimatedDriveMinutes: number;
  steps: RouteDirectionStep[];
  avoidedHazardNames: string[];
  cautionNotes: string[];
}

export type RoutePlanStatus =
  | 'ok'
  | 'shelter_full'
  | 'no_open_shelters'
  | 'no_safe_route';

export interface SafeRoutePlan {
  status: RoutePlanStatus;
  primaryRoute: ComputedSafeRoute | null;
  alternateRoute: ComputedSafeRoute | null;
  targetShelter: ShelterPlace | null;
  explanation: string;
  recalculatedReason?: string;
}

export type NavigationGuidanceMode = 'live_gps' | 'simulated_demo';

export type NavigationCameraMode =
  | 'follow_heading'
  | 'follow_north'
  | 'overview'
  | 'free';

export interface NavigationProgress {
  currentStepIndex: number;
  distanceFromRouteUnits: number;
  isOffRoute: boolean;
  nearestNodeId: string;
  distanceTraveledMeters: number;
  distanceToNextTurnMeters: number;
  headingDeg: number;
  remainingDistanceMeters: number;
  remainingWalkMinutes: number;
  remainingDriveMinutes: number;
  hasArrived: boolean;
  traveledPoints: GeoPoint[];
  remainingPoints: GeoPoint[];
}

export interface ActiveNavigationState {
  isActive: boolean;
  mode: NavigationGuidanceMode;
  currentStepIndex: number;
  currentPosition: GeoPoint;
  headingDeg: number;
  distanceTraveledMeters: number;
  distanceToNextTurnMeters: number;
  remainingDistanceMeters: number;
  remainingWalkMinutes: number;
  remainingDriveMinutes: number;
  traveledPoints: GeoPoint[];
  remainingPoints: GeoPoint[];
  isPaused: boolean;
  cameraMode: NavigationCameraMode;
  isMuted: boolean;
  hasArrived: boolean;
  rerouteNotice: string | null;
  lastSpokenText: string;
  speakCount: number;
}

export interface EmergencyContact {
  id: string;
  label: string;
  phoneNumber: string;
  notes: string;
  isPlaceholder: boolean;
  /** Reused for Resident SOS Trusted Contacts */
  isTrustedSosContact?: boolean;
  /** Whether this trusted contact may receive exact location during an active SOS */
  shareExactLocationOnSos?: boolean;
  /** Optional relationship label (e.g. Family, Neighbor, Friend) */
  relationship?: string;
}

export interface CachedShelterDirectory {
  shelters: ShelterPlace[];
  savedAtIso: string;
  sourceNote: string;
}

export interface CachedContactsDirectory {
  contacts: EmergencyContact[];
  savedAtIso: string;
}

export interface CacheFreshness {
  isStale: boolean;
  ageMinutes: number;
  formattedTime: string;
  ageLabel: string;
  warningMessage: string | null;
}

export type FailureStateKind =
  | 'no_internet'
  | 'missing_map_key'
  | 'denied_location'
  | 'stale_info'
  | 'no_safe_route'
  | 'no_open_shelters'
  | 'missing_backend'
  | 'no_trusted_contacts'
  | 'failed_report_upload';

export interface FailureStateNotice {
  kind: FailureStateKind;
  title: string;
  message: string;
  severity: 'warning' | 'danger' | 'info';
}



