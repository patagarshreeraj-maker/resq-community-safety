import type {
  EmergencyContact,
  GeoPoint,
  RoadIntersection,
} from '../types/emergencyMap';
import type {
  PersistedSosState,
  ResidentSosProfile,
  ResponderViewableSosItem,
  SharedSosProfileSnapshot,
  SosContactDeliveryRecord,
  SosDeliveryStatus,
  SosHelpType,
  SosHelpTypeOption,
  SosLifecycleStatus,
  SosLocationCapture,
  SosLocationSource,
  SosRequest,
  SosResponderEvent,
  SosResponderRole,
} from '../types/sos';
import {
  describeIncidentLocation,
  projectLatLngToGeoPoint,
} from './hazardReportLogic';
import { isPlaceholderPhoneNumber, type KeyValueStorage } from './offlineCache';

export const SOS_STATE_STORAGE_KEY = 'resq_sos_state_v1';
export const MAX_SOS_NOTE_LENGTH = 240;

export const DEFAULT_SOS_MESSAGE_EN = 'I need emergency help.';
export const DEFAULT_SOS_MESSAGE_KN = 'ನನಗೆ ತುರ್ತು ಸಹಾಯ ಬೇಕು.';

export const DEMO_NO_BACKEND_BANNER_EN =
  'Demo — no real contacts or authorities were notified.';
export const DEMO_NO_BACKEND_BANNER_KN =
  'ಪ್ರದರ್ಶನ — ಯಾವುದೇ ನಿಜವಾದ ಸಂಪರ್ಕಗಳು ಅಥವಾ ಅಧಿಕಾರಿಗಳಿಗೆ ತಿಳಿಸಲಾಗಿಲ್ಲ.';

export const GOVERNMENT_NOT_CONFIGURED_LABEL_EN =
  'Government connection not configured';
export const GOVERNMENT_NOT_CONFIGURED_LABEL_KN =
  'ಸರ್ಕಾರಿ ಸಂಪರ್ಕವನ್ನು ಕಾನ್ಫಿಗರ್ ಮಾಡಲಾಗಿಲ್ಲ';

export const DEFAULT_VOLUNTEER_ID = 'volunteer-demo-ward4';
export const DEFAULT_RESPONDER_NAME = 'Meera Rao';
export const DEFAULT_RESPONDER_ROLE_LABEL = 'Gram Panchayat ResQ Responder';
export const DEFAULT_VOLUNTEER_NAME = 'Suresh Naik';
export const DEFAULT_VOLUNTEER_ROLE_LABEL = 'Verified Nearby Volunteer (Ward 4)';

export const SOS_HELP_TYPES: SosHelpTypeOption[] = [
  {
    id: 'medical',
    labelEn: 'Medical help',
    labelKn: 'ವೈದ್ಯಕೀಯ ಸಹಾಯ',
    helperEn: 'Injury, illness, breathing trouble, or urgent medicine',
    helperKn: 'ಗಾಯ, ಅನಾರೋಗ್ಯ, ಉಸಿರಾಟದ ತೊಂದರೆ ಅಥವಾ ತುರ್ತು ಔಷಧಿ',
  },
  {
    id: 'trapped',
    labelEn: 'Trapped',
    labelKn: 'ಸಿಲುಕಿಕೊಂಡಿದ್ದೇನೆ',
    helperEn: 'Stuck by floodwater, collapsed debris, or blocked exit',
    helperKn: 'ಪ್ರವಾಹ ನೀರು, ಕುಸಿದ ಅವಶೇಷ ಅಥವಾ ಮುಚ್ಚಿದ ದಾರಿಯಲ್ಲಿ ಸಿಲುಕಿರುವುದು',
  },
  {
    id: 'evacuation',
    labelEn: 'Evacuation',
    labelKn: 'ಸ್ಥಳಾಂತರ ಸಹಾಯ',
    helperEn: 'Need safe transport or help reaching a relief shelter',
    helperKn: 'ಸುರಕ್ಷಿತ ಆಶ್ರಯ ಕೇಂದ್ರಕ್ಕೆ ತಲುಪಲು ಸಹಾಯ ಬೇಕು',
  },
  {
    id: 'other',
    labelEn: 'Other',
    labelKn: 'ಇತರೆ',
    helperEn: 'Any other urgent emergency assistance',
    helperKn: 'ಇತರ ಯಾವುದೇ ತುರ್ತು ಸಹಾಯ',
  },
];

export const DEFAULT_RESIDENT_SOS_PROFILE: ResidentSosProfile = {
  fullName: '',
  callbackNumber: '',
  medicalOrAccessibilityNote: '',
  shareNameInSos: true,
  shareCallbackNumberInSos: true,
  shareMedicalNoteInSos: false,
};

function getBrowserStorage(): KeyValueStorage | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage;
}

export function getSosHelpTypeOption(
  helpType: SosHelpType | null
): SosHelpTypeOption | null {
  if (!helpType) return null;
  return SOS_HELP_TYPES.find((item) => item.id === helpType) ?? null;
}

export function getSosHelpTypeLabel(
  helpType: SosHelpType | null,
  language: 'en' | 'kn' = 'en'
): string {
  const opt = getSosHelpTypeOption(helpType);
  if (!opt) {
    return language === 'kn' ? 'ಸಾಮಾನ್ಯ ತುರ್ತು ಸಹಾಯ' : 'General emergency help';
  }
  return language === 'kn' ? opt.labelKn : opt.labelEn;
}

export function getSosDeliveryStatusLabel(
  status: SosDeliveryStatus,
  backendConfigured: boolean,
  language: 'en' | 'kn' = 'en'
): string {
  // Honesty guardrail: never display Sent or Received unless a real backend confirmed it.
  if (!backendConfigured && (status === 'sent' || status === 'received')) {
    return language === 'kn'
      ? 'ಉಳಿಸಲಾಗಿದೆ (ಪ್ರದರ್ಶನ — ಕಳುಹಿಸಿಲ್ಲ)'
      : 'Saved (Demo — not sent)';
  }
  switch (status) {
    case 'saved':
      return language === 'kn'
        ? 'ಉಳಿಸಲಾಗಿದೆ (ಪ್ರದರ್ಶನ)'
        : backendConfigured
          ? 'Saved'
          : 'Saved (Demo — not sent)';
    case 'sending':
      return language === 'kn' ? 'ಕಳುಹಿಸಲಾಗುತ್ತಿದೆ' : 'Sending';
    case 'sent':
      return language === 'kn' ? 'ಕಳುಹಿಸಲಾಗಿದೆ' : 'Sent';
    case 'received':
      return language === 'kn' ? 'ತಲುಪಿದೆ' : 'Received';
    case 'unable_to_send':
      return language === 'kn' ? 'ಕಳುಹಿಸಲು ಸಾಧ್ಯವಾಗಿಲ್ಲ' : 'Unable to send';
    case 'not_selected':
      return language === 'kn' ? 'ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ' : 'Not selected';
  }
}

export function getSosLifecycleLabel(
  status: SosLifecycleStatus,
  language: 'en' | 'kn' = 'en'
): string {
  switch (status) {
    case 'active':
      return language === 'kn'
        ? 'ಸಕ್ರಿಯ SOS · ಪ್ರತಿಕ್ರಿಯೆಗಾಗಿ ಕಾಯಲಾಗುತ್ತಿದೆ'
        : 'Active SOS · Waiting for responder';
    case 'acknowledged':
      return language === 'kn'
        ? 'ಪ್ರತಿಕ್ರಿಯೆದಾರರು ನೋಡಿದ್ದಾರೆ'
        : 'Acknowledged by responder';
    case 'help_on_the_way':
      return language === 'kn'
        ? 'ಸ್ವೀಕರಿಸಲಾಗಿದೆ · ಸಹಾಯ ಬರುತ್ತಿದೆ'
        : 'Accepted · Help is on the way';
    case 'resolved':
      return language === 'kn' ? 'ಪರಿಹರಿಸಲಾಗಿದೆ' : 'Resolved';
    case 'cancelled':
      return language === 'kn' ? 'ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ' : 'Cancelled';
  }
}

export function isSosActiveStatus(status: SosLifecycleStatus): boolean {
  return (
    status === 'active' ||
    status === 'acknowledged' ||
    status === 'help_on_the_way'
  );
}

export function generateSosCode(
  existingCodes: Set<string>,
  randomFn: () => number = Math.random
): string {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const num = Math.floor(1000 + randomFn() * 9000);
    const candidate = `RESQ-SOS-${num}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `RESQ-SOS-${String(Date.now()).slice(-4)}`;
}

/**
 * Extracts ONLY the profile details the resident has explicitly chosen to share.
 * Unchecked or blank fields are strictly returned as null.
 */
export function extractSharedProfile(
  profile: ResidentSosProfile
): SharedSosProfileSnapshot {
  const cleanName = profile.fullName.trim();
  const cleanPhone = profile.callbackNumber.trim();
  const cleanMedical = profile.medicalOrAccessibilityNote.trim();
  return {
    name: profile.shareNameInSos && cleanName.length > 0 ? cleanName : null,
    callbackNumber:
      profile.shareCallbackNumberInSos && cleanPhone.length > 0
        ? cleanPhone
        : null,
    medicalOrAccessibilityNote:
      profile.shareMedicalNoteInSos && cleanMedical.length > 0
        ? cleanMedical
        : null,
  };
}

/**
 * Builds honest delivery records for trusted contacts chosen to receive SOS alerts.
 * Without a real notification server, status stays strictly 'saved' or 'unable_to_send'
 * (never falsely 'sent' or 'received').
 */
export function buildTrustedContactDeliveries(
  contacts: EmergencyContact[],
  options: {
    isOffline: boolean;
    backendConfigured?: boolean;
  }
): SosContactDeliveryRecord[] {
  const backendConfigured = options.backendConfigured ?? false;
  return contacts
    .filter((c) => Boolean(c.isTrustedSosContact))
    .map((contact) => {
      const isPlaceholder =
        contact.isPlaceholder || isPlaceholderPhoneNumber(contact.phoneNumber);
      let deliveryStatus: SosDeliveryStatus;
      let statusDetail: string;

      if (isPlaceholder) {
        deliveryStatus = 'unable_to_send';
        statusDetail =
          'No valid phone number saved yet — edit this trusted contact to add a real number.';
      } else if (options.isOffline) {
        deliveryStatus = 'unable_to_send';
        statusDetail =
          'Offline right now. Saved on this device only (demo — no notification server connected).';
      } else if (!backendConfigured) {
        deliveryStatus = 'saved';
        statusDetail =
          'Demo — saved locally only. No SMS or push notification backend is connected.';
      } else {
        deliveryStatus = 'sending';
        statusDetail = 'Queued for configured SOS notification service.';
      }

      return {
        contactId: contact.id,
        contactLabel: contact.label,
        relationship: contact.relationship?.trim() || 'Trusted contact',
        phoneNumber: contact.phoneNumber,
        isPlaceholderPhone: isPlaceholder,
        receivesExactLocation: Boolean(contact.shareExactLocationOnSos),
        deliveryStatus,
        serverConfirmedAtIso: null,
        statusDetail,
      };
    });
}

export function buildSosLocationCapture(params: {
  point: GeoPoint;
  accuracyMeters: number | null;
  source: SosLocationSource;
  intersections: RoadIntersection[];
  now?: Date;
}): SosLocationCapture {
  const now = params.now ?? new Date();
  const capturedAtLabel = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const areaLabel = describeIncidentLocation(params.point, params.intersections);
  return {
    point: params.point,
    accuracyMeters:
      params.source === 'gps' && params.accuracyMeters !== null
        ? Math.max(1, Math.round(params.accuracyMeters))
        : null,
    capturedAtIso: now.toISOString(),
    capturedAtLabel,
    source: params.source,
    areaLabel,
  };
}

export function projectGpsToSosCapture(params: {
  lat: number;
  lng: number;
  accuracyMeters: number | null;
  intersections: RoadIntersection[];
  now?: Date;
}): SosLocationCapture {
  const point = projectLatLngToGeoPoint(params.lat, params.lng);
  return buildSosLocationCapture({
    point,
    accuracyMeters: params.accuracyMeters,
    source: 'gps',
    intersections: params.intersections,
    now: params.now,
  });
}

/**
 * One-tap Resident SOS creation.
 * Creates an active SOS request immediately with the default message "I need emergency help."
 * Optional helpType and note default to null / '' and can be updated at any time.
 */
export function createOneTapSosRequest(params: {
  existingRequests: SosRequest[];
  profile: ResidentSosProfile;
  contacts: EmergencyContact[];
  locationCapture: SosLocationCapture | null;
  helpType?: SosHelpType | null;
  note?: string;
  isOffline?: boolean;
  now?: Date;
  randomFn?: () => number;
}): SosRequest {
  const now = params.now ?? new Date();
  const existingCodes = new Set(params.existingRequests.map((r) => r.sosCode));
  const sosCode = generateSosCode(existingCodes, params.randomFn);

  const createdAtLabel = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  const createdDateLabel = now.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const cleanNote = (params.note ?? '').trim().slice(0, MAX_SOS_NOTE_LENGTH);
  const approximateAreaLabel = params.locationCapture
    ? params.locationCapture.areaLabel
    : 'Location not captured yet — tap to enable GPS or place a manual pin';

  return {
    id: `sos-${now.getTime()}-${sosCode.slice(-4)}`,
    sosCode,
    source: 'resident_device',
    message: DEFAULT_SOS_MESSAGE_EN,
    helpType: params.helpType ?? null,
    note: cleanNote,
    status: 'active',
    createdAtIso: now.toISOString(),
    createdAtLabel,
    createdDateLabel,
    updatedAtIso: now.toISOString(),
    isSharingLocation: true,
    exactLocation: params.locationCapture,
    approximateAreaLabel,
    approximateDistanceLabel: 'Nearby ward area (~400 m)',
    sharedProfile: extractSharedProfile(params.profile),
    contactDeliveries: buildTrustedContactDeliveries(params.contacts, {
      isOffline: params.isOffline ?? false,
      backendConfigured: false,
    }),
    helpIsOnTheWay: false,
    assignedResponderName: null,
    assignedResponderRole: null,
    acceptedByVolunteerId: null,
    responderEvents: [],
    isDemoLocalOnly: true,
    backendConfigured: false,
    governmentConnectionConfigured: false,
  };
}

export function updateSosOptionalDetails(
  requests: SosRequest[],
  sosId: string,
  updates: {
    helpType?: SosHelpType | null;
    note?: string;
    profile?: ResidentSosProfile;
    contacts?: EmergencyContact[];
    isOffline?: boolean;
  },
  now: Date = new Date()
): SosRequest[] {
  return requests.map((req) => {
    if (req.id !== sosId || !isSosActiveStatus(req.status)) return req;
    const nextNote =
      updates.note !== undefined
        ? updates.note.slice(0, MAX_SOS_NOTE_LENGTH)
        : req.note;
    return {
      ...req,
      helpType:
        updates.helpType !== undefined ? updates.helpType : req.helpType,
      note: nextNote,
      sharedProfile: updates.profile
        ? extractSharedProfile(updates.profile)
        : req.sharedProfile,
      contactDeliveries: updates.contacts
        ? buildTrustedContactDeliveries(updates.contacts, {
            isOffline: updates.isOffline ?? false,
            backendConfigured: req.backendConfigured,
          })
        : req.contactDeliveries,
      updatedAtIso: now.toISOString(),
    };
  });
}

export function updateSosLocation(
  requests: SosRequest[],
  sosId: string,
  capture: SosLocationCapture,
  now: Date = new Date()
): SosRequest[] {
  return requests.map((req) => {
    if (req.id !== sosId || !isSosActiveStatus(req.status)) return req;
    return {
      ...req,
      isSharingLocation: true,
      exactLocation: capture,
      approximateAreaLabel: capture.areaLabel,
      updatedAtIso: now.toISOString(),
    };
  });
}

/**
 * Cancels or resolves an active SOS.
 * Immediately stops location sharing AND clears exactLocation so exact coordinates
 * are NEVER stored or shared outside an active SOS flow.
 */
export function finishSosRequest(
  requests: SosRequest[],
  sosId: string,
  nextStatus: 'cancelled' | 'resolved',
  now: Date = new Date()
): SosRequest[] {
  return requests.map((req) => {
    if (req.id !== sosId) return req;
    return {
      ...req,
      status: nextStatus,
      isSharingLocation: false,
      exactLocation: null,
      helpIsOnTheWay: nextStatus === 'resolved' ? req.helpIsOnTheWay : false,
      updatedAtIso: now.toISOString(),
    };
  });
}

/**
 * Authorized responder acknowledges an incoming SOS (seen by desk, not yet dispatched).
 * Does NOT set helpIsOnTheWay — "Help is on the way" only appears after confirmation/acceptance.
 */
export function acknowledgeSosRequest(
  requests: SosRequest[],
  sosId: string,
  params: {
    responderName: string;
    responderRoleLabel: string;
    note?: string;
    now?: Date;
  }
): SosRequest[] {
  const now = params.now ?? new Date();
  const cleanName = params.responderName.trim() || DEFAULT_RESPONDER_NAME;
  const cleanRole =
    params.responderRoleLabel.trim() || DEFAULT_RESPONDER_ROLE_LABEL;
  const timestampLabel = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  return requests.map((req) => {
    if (req.id !== sosId || !isSosActiveStatus(req.status)) return req;
    const event: SosResponderEvent = {
      id: `sos-evt-${now.getTime()}`,
      action: 'acknowledged',
      responderName: cleanName,
      responderRoleLabel: cleanRole,
      responderKind: 'authorized_responder',
      timestampIso: now.toISOString(),
      timestampLabel,
      note: (params.note ?? '').trim() || 'Reviewed incoming SOS at responder desk (demo).',
    };
    return {
      ...req,
      status: req.status === 'help_on_the_way' ? 'help_on_the_way' : 'acknowledged',
      assignedResponderName: req.assignedResponderName ?? cleanName,
      assignedResponderRole: req.assignedResponderRole ?? cleanRole,
      responderEvents: [event, ...req.responderEvents],
      updatedAtIso: now.toISOString(),
    };
  });
}

/**
 * Authorized responder OR verified opted-in volunteer accepts/confirms dispatch.
 * ONLY this confirmation unlocks "Help is on the way" for the resident (and unlocks the exact pin for that volunteer).
 */
export function acceptSosRequest(
  requests: SosRequest[],
  sosId: string,
  params: {
    responderName: string;
    responderRoleLabel: string;
    responderKind: SosResponderRole;
    volunteerId?: string;
    note?: string;
    now?: Date;
  }
): SosRequest[] {
  const now = params.now ?? new Date();
  const cleanName =
    params.responderName.trim() ||
    (params.responderKind === 'verified_volunteer'
      ? DEFAULT_VOLUNTEER_NAME
      : DEFAULT_RESPONDER_NAME);
  const cleanRole =
    params.responderRoleLabel.trim() ||
    (params.responderKind === 'verified_volunteer'
      ? DEFAULT_VOLUNTEER_ROLE_LABEL
      : DEFAULT_RESPONDER_ROLE_LABEL);
  const timestampLabel = now.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  return requests.map((req) => {
    if (req.id !== sosId || !isSosActiveStatus(req.status)) return req;
    const event: SosResponderEvent = {
      id: `sos-evt-${now.getTime()}`,
      action: 'accepted_dispatch',
      responderName: cleanName,
      responderRoleLabel: cleanRole,
      responderKind: params.responderKind,
      timestampIso: now.toISOString(),
      timestampLabel,
      note:
        (params.note ?? '').trim() ||
        'Confirmed SOS acceptance — heading to assist (local demo).',
    };
    return {
      ...req,
      status: 'help_on_the_way',
      helpIsOnTheWay: true,
      assignedResponderName: cleanName,
      assignedResponderRole: cleanRole,
      acceptedByVolunteerId:
        params.responderKind === 'verified_volunteer'
          ? (params.volunteerId ?? DEFAULT_VOLUNTEER_ID)
          : req.acceptedByVolunteerId,
      responderEvents: [event, ...req.responderEvents],
      updatedAtIso: now.toISOString(),
    };
  });
}

/**
 * Enforces strict privacy visibility between Authorized Responders and Verified Opted-in Nearby Volunteers:
 * - Authorized responders see active requests with exact pin & resident-shared profile.
 * - Nearby volunteers see ZERO requests unless explicitly opted in.
 * - Opted-in volunteers see ONLY approximate area & help type until they accept a request;
 *   exact pin and resident-shared profile unlock ONLY after that volunteer accepts.
 */
export function getVisibleSosForViewer(
  requests: SosRequest[],
  viewerRole: SosResponderRole,
  options: {
    isVolunteerOptedIn: boolean;
    volunteerId?: string;
  }
): ResponderViewableSosItem[] {
  const volunteerId = options.volunteerId ?? DEFAULT_VOLUNTEER_ID;

  if (viewerRole === 'verified_volunteer' && !options.isVolunteerOptedIn) {
    return [];
  }

  return requests.map((req) => {
    const isActive = isSosActiveStatus(req.status);
    if (viewerRole === 'authorized_responder') {
      return {
        request: req,
        canViewExactLocation: isActive && req.exactLocation !== null,
        canViewPersonalDetails: true,
        requiresVolunteerAcceptanceFirst: false,
      };
    }

    const acceptedByThisVolunteer =
      req.acceptedByVolunteerId === volunteerId && req.helpIsOnTheWay;

    if (!acceptedByThisVolunteer) {
      return {
        request: {
          ...req,
          exactLocation: null,
          sharedProfile: {
            name: null,
            callbackNumber: null,
            medicalOrAccessibilityNote: null,
          },
        },
        canViewExactLocation: false,
        canViewPersonalDetails: false,
        requiresVolunteerAcceptanceFirst: isActive,
      };
    }

    return {
      request: req,
      canViewExactLocation: isActive && req.exactLocation !== null,
      canViewPersonalDetails: true,
      requiresVolunteerAcceptanceFirst: false,
    };
  });
}

export function buildSampleIncomingSosRequests(
  now: Date = new Date()
): SosRequest[] {
  const t1 = new Date(now.getTime() - 9 * 60_000);
  const t2 = new Date(now.getTime() - 22 * 60_000);

  return [
    {
      id: 'sos-sample-2041',
      sosCode: 'RESQ-SOS-2041',
      source: 'sample_incoming_demo',
      message: DEFAULT_SOS_MESSAGE_EN,
      helpType: 'trapped',
      note: 'Sample demo SOS: Ground floor water rising near East Canal Bridge; two elders waiting on stairs.',
      status: 'active',
      createdAtIso: t1.toISOString(),
      createdAtLabel: t1.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      }),
      createdDateLabel: t1.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      updatedAtIso: t1.toISOString(),
      isSharingLocation: true,
      exactLocation: {
        point: { lat: 15.3629, lng: 75.1348, x: 76, y: 69 },
        accuracyMeters: 18,
        capturedAtIso: t1.toISOString(),
        capturedAtLabel: t1.toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        }),
        source: 'gps',
        areaLabel: 'Near Canal Bridge Rd (~140 m east)',
      },
      approximateAreaLabel: 'East Canal Bridge ward area',
      approximateDistanceLabel: '~650 m away',
      sharedProfile: {
        name: 'Lakshmi Devi (Demo)',
        callbackNumber: null,
        medicalOrAccessibilityNote: 'Mobility aid needed (Demo)',
      },
      contactDeliveries: [],
      helpIsOnTheWay: false,
      assignedResponderName: null,
      assignedResponderRole: null,
      acceptedByVolunteerId: null,
      responderEvents: [],
      isDemoLocalOnly: true,
      backendConfigured: false,
      governmentConnectionConfigured: false,
    },
    {
      id: 'sos-sample-2018',
      sosCode: 'RESQ-SOS-2018',
      source: 'sample_incoming_demo',
      message: DEFAULT_SOS_MESSAGE_EN,
      helpType: 'medical',
      note: 'Sample demo SOS: Elderly resident needs diabetes medication & evacuation help.',
      status: 'acknowledged',
      createdAtIso: t2.toISOString(),
      createdAtLabel: t2.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      }),
      createdDateLabel: t2.toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      updatedAtIso: t2.toISOString(),
      isSharingLocation: true,
      exactLocation: {
        point: { lat: 15.3694, lng: 75.1255, x: 30, y: 42 },
        accuracyMeters: null,
        capturedAtIso: t2.toISOString(),
        capturedAtLabel: t2.toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        }),
        source: 'manual_pin',
        areaLabel: 'Near West Polytechnic Junction (~180 m north)',
      },
      approximateAreaLabel: 'West Polytechnic ward area',
      approximateDistanceLabel: '~900 m away',
      sharedProfile: {
        name: 'Basavaraj P. (Demo)',
        callbackNumber: '[Demo callback hidden]',
        medicalOrAccessibilityNote: null,
      },
      contactDeliveries: [],
      helpIsOnTheWay: false,
      assignedResponderName: 'Ananya Deshpande',
      assignedResponderRole: 'Panchayat ResQ Desk',
      acceptedByVolunteerId: null,
      responderEvents: [
        {
          id: 'sos-evt-sample-1',
          action: 'acknowledged',
          responderName: 'Ananya Deshpande',
          responderRoleLabel: 'Panchayat ResQ Desk',
          responderKind: 'authorized_responder',
          timestampIso: t2.toISOString(),
          timestampLabel: t2.toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          }),
          note: 'Logged at demo Panchayat desk; awaiting volunteer or responder dispatch.',
        },
      ],
      isDemoLocalOnly: true,
      backendConfigured: false,
      governmentConnectionConfigured: false,
    },
  ];
}

export function ensureSampleIncomingSosRequests(
  existing: SosRequest[],
  now: Date = new Date()
): SosRequest[] {
  const existingIds = new Set(existing.map((r) => r.id));
  const missingSamples = buildSampleIncomingSosRequests(now).filter(
    (s) => !existingIds.has(s.id)
  );
  if (missingSamples.length === 0) return existing;
  return [...existing, ...missingSamples];
}

export function getActiveResidentSos(requests: SosRequest[]): SosRequest | null {
  return (
    requests.find(
      (r) => r.source === 'resident_device' && isSosActiveStatus(r.status)
    ) ?? null
  );
}

export function getResidentSosHistory(requests: SosRequest[]): SosRequest[] {
  return requests.filter((r) => r.source === 'resident_device');
}

/**
 * Scrubs exact coordinates from any non-active SOS before writing to storage,
 * enforcing the guarantee that exact location is never stored outside an active SOS flow.
 */
export function sanitizeSosRequestsForStorage(
  requests: SosRequest[]
): SosRequest[] {
  return requests.map((req) => {
    if (isSosActiveStatus(req.status)) {
      return req;
    }
    return {
      ...req,
      isSharingLocation: false,
      exactLocation: null,
    };
  });
}

export function loadPersistedSosState(
  storage: KeyValueStorage | null = getBrowserStorage(),
  now: Date = new Date()
): PersistedSosState {
  if (storage) {
    try {
      const raw = storage.getItem(SOS_STATE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedSosState>;
        const profile: ResidentSosProfile = {
          fullName:
            typeof parsed.profile?.fullName === 'string'
              ? parsed.profile.fullName
              : '',
          callbackNumber:
            typeof parsed.profile?.callbackNumber === 'string'
              ? parsed.profile.callbackNumber
              : '',
          medicalOrAccessibilityNote:
            typeof parsed.profile?.medicalOrAccessibilityNote === 'string'
              ? parsed.profile.medicalOrAccessibilityNote
              : '',
          shareNameInSos:
            typeof parsed.profile?.shareNameInSos === 'boolean'
              ? parsed.profile.shareNameInSos
              : true,
          shareCallbackNumberInSos:
            typeof parsed.profile?.shareCallbackNumberInSos === 'boolean'
              ? parsed.profile.shareCallbackNumberInSos
              : true,
          shareMedicalNoteInSos:
            typeof parsed.profile?.shareMedicalNoteInSos === 'boolean'
              ? parsed.profile.shareMedicalNoteInSos
              : false,
        };
        const rawRequests = Array.isArray(parsed.requests)
          ? (parsed.requests as SosRequest[])
          : [];
        return {
          profile,
          requests: ensureSampleIncomingSosRequests(
            sanitizeSosRequestsForStorage(rawRequests),
            now
          ),
          isVolunteerOptedIn: Boolean(parsed.isVolunteerOptedIn),
        };
      }
    } catch {
      // Fall through to clean defaults
    }
  }

  return {
    profile: { ...DEFAULT_RESIDENT_SOS_PROFILE },
    requests: buildSampleIncomingSosRequests(now),
    isVolunteerOptedIn: false,
  };
}

export function savePersistedSosState(
  state: PersistedSosState,
  storage: KeyValueStorage | null = getBrowserStorage()
): PersistedSosState {
  const sanitized: PersistedSosState = {
    ...state,
    requests: sanitizeSosRequestsForStorage(state.requests),
  };
  if (storage) {
    try {
      storage.setItem(SOS_STATE_STORAGE_KEY, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota errors
    }
  }
  return sanitized;
}
