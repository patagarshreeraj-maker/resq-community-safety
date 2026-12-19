import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_INTERSECTIONS } from '../data/sampleMapData';
import type { EmergencyContact } from '../types/emergencyMap';
import type { ResidentSosProfile } from '../types/sos';
import {
  acceptSosRequest,
  acknowledgeSosRequest,
  buildSosLocationCapture,
  createOneTapSosRequest,
  DEFAULT_SOS_MESSAGE_EN,
  DEFAULT_VOLUNTEER_ID,
  finishSosRequest,
  getSosDeliveryStatusLabel,
  getVisibleSosForViewer,
  loadPersistedSosState,
  savePersistedSosState,
  SOS_HELP_TYPES,
  updateSosLocation,
  updateSosOptionalDetails,
} from './sosLogic';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

const sampleContacts: EmergencyContact[] = [
  {
    id: 'tc-1',
    label: 'Kavita Gowda',
    phoneNumber: '+91 98450 11223',
    notes: 'Sister nearby',
    isPlaceholder: false,
    isTrustedSosContact: true,
    shareExactLocationOnSos: true,
    relationship: 'Family',
  },
  {
    id: 'tc-2',
    label: 'Arjun Patel',
    phoneNumber: '+91 98450 44556',
    notes: 'Neighbor',
    isPlaceholder: false,
    isTrustedSosContact: true,
    shareExactLocationOnSos: false,
    relationship: 'Neighbor',
  },
  {
    id: 'tc-3',
    label: 'Non-SOS Helpline',
    phoneNumber: '[Add verified local emergency number]',
    notes: 'Not selected for SOS',
    isPlaceholder: true,
    isTrustedSosContact: false,
    shareExactLocationOnSos: false,
  },
];

test('includes all 4 optional SOS help types (medical, trapped, evacuation, other)', () => {
  assert.deepEqual(
    SOS_HELP_TYPES.map((item) => item.id),
    ['medical', 'trapped', 'evacuation', 'other']
  );
});

test('one-tap SOS uses default message, shares ONLY opted-in profile fields, and never falsely shows Sent/Received without backend', () => {
  const profile: ResidentSosProfile = {
    fullName: 'Ramesh Gowda',
    callbackNumber: '+91 98450 00112',
    medicalOrAccessibilityNote: 'Asthma inhaler needed',
    shareNameInSos: true,
    shareCallbackNumberInSos: false, // explicitly NOT shared
    shareMedicalNoteInSos: false, // explicitly NOT shared
  };

  const capture = buildSosLocationCapture({
    point: { lat: 15.3675, lng: 75.1305, x: 52, y: 50 },
    accuracyMeters: 14,
    source: 'gps',
    intersections: SAMPLE_INTERSECTIONS,
  });

  const sos = createOneTapSosRequest({
    existingRequests: [],
    profile,
    contacts: sampleContacts,
    locationCapture: capture,
    randomFn: () => 0.42,
  });

  assert.equal(sos.message, DEFAULT_SOS_MESSAGE_EN);
  assert.equal(sos.helpType, null);
  assert.equal(sos.note, '');
  assert.equal(sos.sharedProfile.name, 'Ramesh Gowda');
  assert.equal(sos.sharedProfile.callbackNumber, null);
  assert.equal(sos.sharedProfile.medicalOrAccessibilityNote, null);
  assert.equal(sos.exactLocation?.source, 'gps');
  assert.equal(sos.exactLocation?.accuracyMeters, 14);
  assert.equal(sos.isDemoLocalOnly, true);
  assert.equal(sos.backendConfigured, false);
  assert.equal(sos.governmentConnectionConfigured, false);
  assert.equal(sos.helpIsOnTheWay, false);

  // Only the 2 opted-in trusted contacts appear, and neither can falsely claim Sent/Received
  assert.equal(sos.contactDeliveries.length, 2);
  assert.equal(sos.contactDeliveries[0].receivesExactLocation, true);
  assert.equal(sos.contactDeliveries[1].receivesExactLocation, false);
  for (const delivery of sos.contactDeliveries) {
    assert.equal(delivery.deliveryStatus, 'saved');
    assert.equal(delivery.serverConfirmedAtIso, null);
  }
  assert.ok(
    !getSosDeliveryStatusLabel('sent', false)
      .toLowerCase()
      .startsWith('sent')
  );
});

test('manual pin fallback marks location as manually selected and offline delivery shows Unable to send', () => {
  const sos = createOneTapSosRequest({
    existingRequests: [],
    profile: {
      fullName: 'Anita K.',
      callbackNumber: '',
      medicalOrAccessibilityNote: '',
      shareNameInSos: true,
      shareCallbackNumberInSos: true,
      shareMedicalNoteInSos: false,
    },
    contacts: sampleContacts,
    locationCapture: null,
    isOffline: true,
  });

  assert.equal(sos.contactDeliveries[0].deliveryStatus, 'unable_to_send');

  const manualCapture = buildSosLocationCapture({
    point: { lat: 15.363, lng: 75.128, x: 40, y: 65 },
    accuracyMeters: null,
    source: 'manual_pin',
    intersections: SAMPLE_INTERSECTIONS,
  });

  const updated = updateSosLocation([sos], sos.id, manualCapture);
  assert.equal(updated[0].exactLocation?.source, 'manual_pin');
  assert.equal(updated[0].exactLocation?.accuracyMeters, null);

  const withType = updateSosOptionalDetails(updated, sos.id, {
    helpType: 'medical',
    note: 'Sprained ankle near culvert',
  });
  assert.equal(withType[0].helpType, 'medical');
  assert.equal(withType[0].note, 'Sprained ankle near culvert');
});

test('cancelling or resolving SOS stops location sharing and scrubs exact coordinates from storage', () => {
  const storage = createMemoryStorage();
  const capture = buildSosLocationCapture({
    point: { lat: 15.3675, lng: 75.1305, x: 52, y: 50 },
    accuracyMeters: 12,
    source: 'gps',
    intersections: SAMPLE_INTERSECTIONS,
  });

  const sos = createOneTapSosRequest({
    existingRequests: [],
    profile: {
      fullName: 'Ramesh',
      callbackNumber: '+91 98450 00112',
      medicalOrAccessibilityNote: '',
      shareNameInSos: true,
      shareCallbackNumberInSos: true,
      shareMedicalNoteInSos: false,
    },
    contacts: sampleContacts,
    locationCapture: capture,
  });

  const resolvedList = finishSosRequest([sos], sos.id, 'resolved');
  assert.equal(resolvedList[0].status, 'resolved');
  assert.equal(resolvedList[0].isSharingLocation, false);
  assert.equal(resolvedList[0].exactLocation, null);

  savePersistedSosState(
    {
      profile: {
        fullName: 'Ramesh',
        callbackNumber: '+91 98450 00112',
        medicalOrAccessibilityNote: '',
        shareNameInSos: true,
        shareCallbackNumberInSos: true,
        shareMedicalNoteInSos: false,
      },
      requests: resolvedList,
      isVolunteerOptedIn: false,
    },
    storage
  );

  const reloaded = loadPersistedSosState(storage);
  const reloadedSos = reloaded.requests.find((r) => r.id === sos.id);
  assert.ok(reloadedSos);
  assert.equal(reloadedSos.isSharingLocation, false);
  assert.equal(reloadedSos.exactLocation, null);
});

test('responder & volunteer privacy gating hides exact pin until volunteer opts in and accepts, and Help is on the way appears only after confirmation', () => {
  const capture = buildSosLocationCapture({
    point: { lat: 15.3675, lng: 75.1305, x: 52, y: 50 },
    accuracyMeters: 15,
    source: 'gps',
    intersections: SAMPLE_INTERSECTIONS,
  });

  const sos = createOneTapSosRequest({
    existingRequests: [],
    profile: {
      fullName: 'Ramesh Gowda',
      callbackNumber: '+91 98450 00112',
      medicalOrAccessibilityNote: '',
      shareNameInSos: true,
      shareCallbackNumberInSos: true,
      shareMedicalNoteInSos: false,
    },
    contacts: sampleContacts,
    locationCapture: capture,
  });

  // 1. Un-opted-in nearby volunteer receives ZERO SOS requests
  const optedOutItems = getVisibleSosForViewer([sos], 'verified_volunteer', {
    isVolunteerOptedIn: false,
  });
  assert.equal(optedOutItems.length, 0);

  // 2. Opted-in nearby volunteer sees approximate area ONLY — exact pin & personal details hidden until acceptance
  const optedInBeforeAccept = getVisibleSosForViewer(
    [sos],
    'verified_volunteer',
    {
      isVolunteerOptedIn: true,
      volunteerId: DEFAULT_VOLUNTEER_ID,
    }
  );
  assert.equal(optedInBeforeAccept.length, 1);
  assert.equal(optedInBeforeAccept[0].canViewExactLocation, false);
  assert.equal(optedInBeforeAccept[0].canViewPersonalDetails, false);
  assert.equal(optedInBeforeAccept[0].request.exactLocation, null);
  assert.equal(optedInBeforeAccept[0].request.sharedProfile.name, null);
  assert.equal(
    optedInBeforeAccept[0].request.sharedProfile.callbackNumber,
    null
  );

  // 3. Authorized responder acknowledging does NOT yet trigger "Help is on the way"
  const acked = acknowledgeSosRequest([sos], sos.id, {
    responderName: 'Meera Rao',
    responderRoleLabel: 'Panchayat ResQ Desk',
  });
  assert.equal(acked[0].status, 'acknowledged');
  assert.equal(acked[0].helpIsOnTheWay, false);

  // 4. Opted-in volunteer accepts -> unlocks exact pin for that volunteer AND sets "Help is on the way"
  const accepted = acceptSosRequest(acked, sos.id, {
    responderName: 'Suresh Naik',
    responderRoleLabel: 'Verified Nearby Volunteer (Ward 4)',
    responderKind: 'verified_volunteer',
    volunteerId: DEFAULT_VOLUNTEER_ID,
  });
  assert.equal(accepted[0].status, 'help_on_the_way');
  assert.equal(accepted[0].helpIsOnTheWay, true);

  const optedInAfterAccept = getVisibleSosForViewer(
    accepted,
    'verified_volunteer',
    {
      isVolunteerOptedIn: true,
      volunteerId: DEFAULT_VOLUNTEER_ID,
    }
  );
  assert.equal(optedInAfterAccept[0].canViewExactLocation, true);
  assert.equal(optedInAfterAccept[0].canViewPersonalDetails, true);
  assert.equal(
    optedInAfterAccept[0].request.exactLocation?.point.lat,
    15.3675
  );
  assert.equal(
    optedInAfterAccept[0].request.sharedProfile.name,
    'Ramesh Gowda'
  );
});
