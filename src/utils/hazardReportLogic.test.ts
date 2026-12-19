import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COORDINATOR_REVIEW_DECISIONS,
  HAZARD_REPORT_CATEGORIES,
  HAZARD_REPORT_STATUSES,
  applyCoordinatorReviewDecision,
  buildDraftHazardReport,
  buildSavedHazardReport,
  canShowSubmittedLabel,
  ensureSampleIncomingReports,
  filterResidentReportsByStatus,
  generateReportCode,
  getCoordinatorIncomingReports,
  getDeliveryStateLabel,
  getResidentOwnReports,
  loadSavedHazardReports,
  persistHazardReports,
  toPublicPendingMapPin,
  updateDemoReportStatus,
  validateCoordinatorReviewInput,
  validateHazardReportDraft,
  validatePhotoFileMeta,
  validateVideoClipMeta,
  type SimpleStorageLike,
} from './hazardReportLogic';
import { findBestSafeShelterRoute } from './safeRouting';
import {
  SAMPLE_INTERSECTIONS,
  SAMPLE_PLACES,
  SAMPLE_ROAD_SEGMENTS,
} from '../data/sampleMapData';

function createMemoryStorage(): SimpleStorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test('includes all 6 required resident hazard categories', () => {
  const labels = HAZARD_REPORT_CATEGORIES.map((c) => c.labelEn);
  assert.deepEqual(labels, [
    'Flooding or rising water',
    'Blocked or damaged road/bridge',
    'Landslide or debris',
    'Earthquake damage to a building or road',
    'Shelter full/closed or supplies unavailable',
    'Other',
  ]);
});

test('includes all 7 required My Reports statuses', () => {
  const statusLabels = HAZARD_REPORT_STATUSES.map((s) => s.labelEn);
  assert.deepEqual(statusLabels, [
    'Draft',
    'Waiting to send',
    'Pending review',
    'Verified',
    'Not confirmed',
    'Duplicate',
    'Resolved',
  ]);
});

test('validateHazardReportDraft rejects missing category, missing location, and oversized description', () => {
  const errors = validateHazardReportDraft({
    category: null,
    incidentLocation: null,
    incidentLocationLabel: '',
    locationChosenBy: 'map_pin',
    description: 'a'.repeat(250),
    privatePhoto: null,
    privateVideoClip: null,
  });

  assert.ok(errors.category);
  assert.ok(errors.incidentLocation);
  assert.ok(errors.description);
});

test('media validators enforce photo image types and 30-second recorded video clip cap', () => {
  assert.equal(
    validatePhotoFileMeta({ name: 'flood.jpg', type: 'image/jpeg', sizeBytes: 500_000 }),
    null
  );
  assert.ok(
    validatePhotoFileMeta({ name: 'doc.pdf', type: 'application/pdf', sizeBytes: 1000 })
  );

  assert.equal(
    validateVideoClipMeta({
      name: 'clip.webm',
      type: 'video/webm',
      sizeBytes: 1_200_000,
      durationSeconds: 18,
    }),
    null
  );
  assert.ok(
    validateVideoClipMeta({
      name: 'too-long.mp4',
      type: 'video/mp4',
      sizeBytes: 2_000_000,
      durationSeconds: 45,
    })
  );
});

test('saved report stays device-only, never claims Submitted without server receipt, and strips media from public pins', () => {
  const saved = buildSavedHazardReport(
    {
      category: 'flooding_rising_water',
      incidentLocation: { lat: 15.3675, lng: 75.1305, x: 52, y: 50 },
      incidentLocationLabel: 'At Civic Square Junction',
      locationChosenBy: 'map_pin',
      description: 'Knee-deep water on the north lane.',
      privatePhoto: {
        kind: 'photo',
        fileName: 'road-water.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 240_000,
        localMediaKey: 'resq-media-photo-1',
        localPreviewUrl: 'blob:private-photo-url',
        isPrivateToReport: true,
      },
      privateVideoClip: {
        kind: 'video',
        fileName: 'clip-10s.webm',
        mimeType: 'video/webm',
        sizeBytes: 980_000,
        durationSeconds: 10,
        localMediaKey: 'resq-media-video-1',
        localPreviewUrl: 'blob:private-video-url',
        isPrivateToReport: true,
      },
    },
    [],
    new Date('2026-12-16T05:30:00Z')
  );

  assert.equal(saved.status, 'pending_review');
  assert.equal(saved.deliveryState, 'saved_on_device_only');
  assert.equal(saved.serverReceiptId, null);
  assert.equal(saved.isDemoLocalOnly, true);
  assert.equal(saved.sentToAuthorities, false);
  assert.equal(canShowSubmittedLabel(saved), false);
  assert.match(saved.reportCode, /^RESQ-RPT-\d{4}$/);
  assert.ok(saved.createdDateLabel.length > 0);

  const delivery = getDeliveryStateLabel(saved, 'en');
  assert.equal(delivery.isReceivedByServer, false);
  assert.equal(delivery.badgeText.toLowerCase().includes('submitted'), false);

  const pin = toPublicPendingMapPin(saved);
  assert.ok(pin);
  assert.equal(pin.statusLabelEn, 'Pending review');
  assert.equal(pin.hasPrivatePhoto, true);
  assert.equal(pin.hasPrivateVideoClip, true);
  assert.equal('privatePhoto' in pin, false);
  assert.equal('privateVideoClip' in pin, false);
  assert.equal(JSON.stringify(pin).includes('blob:private'), false);
  assert.equal(JSON.stringify(pin).includes('resq-media-'), false);
});

test('offline save sets Waiting to send and Draft reports stay off the public map', () => {
  const draftReport = buildDraftHazardReport(
    {
      category: 'landslide_debris',
      incidentLocation: null,
      incidentLocationLabel: '',
      locationChosenBy: 'map_pin',
      description: 'Loose rocks spotted on hill turn',
      privatePhoto: null,
      privateVideoClip: null,
    },
    [],
    new Date('2026-12-16T05:25:00Z')
  );

  assert.equal(draftReport.status, 'draft');
  assert.equal(draftReport.deliveryState, 'saved_on_device_only');
  assert.equal(toPublicPendingMapPin(draftReport), null);

  const offlineReport = buildSavedHazardReport(
    {
      category: 'blocked_damaged_road_bridge',
      incidentLocation: { lat: 15.365, lng: 75.128, x: 48, y: 55 },
      incidentLocationLabel: 'Near Main Circle',
      locationChosenBy: 'map_pin',
      description: 'Saved while offline',
      privatePhoto: null,
      privateVideoClip: null,
    },
    [draftReport],
    new Date('2026-12-16T05:35:00Z'),
    { isOffline: true }
  );

  assert.equal(offlineReport.status, 'waiting_to_send');
  assert.equal(offlineReport.deliveryState, 'saved_on_device_only');
  assert.equal(canShowSubmittedLabel(offlineReport), false);
});

test('demo status updates and filtering keep device-only guarantee and never claim server receipt', () => {
  const base = buildSavedHazardReport(
    {
      category: 'earthquake_damage',
      incidentLocation: { lat: 15.367, lng: 75.13, x: 52, y: 51 },
      incidentLocationLabel: 'At Station Rd',
      locationChosenBy: 'map_pin',
      description: 'Cracked retaining wall',
      privatePhoto: null,
      privateVideoClip: null,
    },
    [],
    new Date('2026-12-16T05:30:00Z')
  );

  const updated = updateDemoReportStatus([base], base.id, 'verified', new Date('2026-12-16T05:40:00Z'));
  assert.equal(updated[0].status, 'verified');
  assert.equal(updated[0].deliveryState, 'saved_on_device_only');
  assert.equal(updated[0].serverReceiptId, null);
  assert.equal(canShowSubmittedLabel(updated[0]), false);

  assert.equal(filterResidentReportsByStatus(updated, 'verified').length, 1);
  assert.equal(filterResidentReportsByStatus(updated, 'resolved').length, 0);
});

test('generateReportCode avoids collisions and local storage preserves localMediaKey across reloads', () => {
  const code = generateReportCode(['RESQ-RPT-1000'], () => 0);
  assert.notEqual(code, 'RESQ-RPT-1000');

  const store = createMemoryStorage();
  const report = buildSavedHazardReport(
    {
      category: 'landslide_debris',
      incidentLocation: { lat: 15.37, lng: 75.125, x: 45, y: 40 },
      incidentLocationLabel: 'Near North Ring Rd',
      locationChosenBy: 'map_pin',
      description: 'Mudslide blocking right shoulder',
      privatePhoto: {
        kind: 'photo',
        fileName: 'mud.png',
        mimeType: 'image/png',
        sizeBytes: 12000,
        localMediaKey: 'resq-media-photo-99',
        localPreviewUrl: 'blob:ephemeral',
        isPrivateToReport: true,
      },
      privateVideoClip: null,
    },
    []
  );

  persistHazardReports([report], store);
  const reloaded = loadSavedHazardReports(store);
  assert.equal(reloaded.length, 1);
  assert.equal(reloaded[0].reportCode, report.reportCode);
  assert.equal(reloaded[0].deliveryState, 'saved_on_device_only');
  assert.equal(reloaded[0].privatePhoto?.localMediaKey, 'resq-media-photo-99');
  assert.equal(reloaded[0].privatePhoto?.localPreviewUrl, undefined);
});

test('saving a resident report never automatically blocks roads in safe routing', () => {
  const origin = SAMPLE_INTERSECTIONS[0];
  const before = findBestSafeShelterRoute(
    origin.location,
    origin.name,
    origin.id,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES
  );

  const saved = buildSavedHazardReport(
    {
      category: 'blocked_damaged_road_bridge',
      incidentLocation: SAMPLE_INTERSECTIONS[2].location,
      incidentLocationLabel: SAMPLE_INTERSECTIONS[2].name,
      locationChosenBy: 'map_pin',
      description: 'Resident report pending review',
      privatePhoto: null,
      privateVideoClip: null,
    },
    []
  );

  assert.equal(saved.status, 'pending_review');
  const after = findBestSafeShelterRoute(
    origin.location,
    origin.name,
    origin.id,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES
  );

  assert.equal(before.status, 'ok');
  assert.equal(after.status, 'ok');
  assert.deepEqual(before.primaryRoute?.roadSegmentIds, after.primaryRoute?.roadSegmentIds);
});

test('coordinator review supports Verified, Not confirmed, Duplicate, and Resolved with traceable reviewer and timestamp', () => {
  assert.deepEqual(COORDINATOR_REVIEW_DECISIONS, [
    'verified',
    'not_confirmed',
    'duplicate',
    'resolved',
  ]);

  const badValidation = validateCoordinatorReviewInput({
    reviewerName: ' ',
    reason: 'x'.repeat(300),
  });
  assert.ok(badValidation.reviewerName);
  assert.ok(badValidation.reason);

  const report = buildSavedHazardReport(
    {
      category: 'flooding_rising_water',
      incidentLocation: { lat: 15.367, lng: 75.13, x: 54, y: 52 },
      incidentLocationLabel: 'Near Canal Rd',
      locationChosenBy: 'map_pin',
      description: 'Water crossing road',
      privatePhoto: {
        kind: 'photo',
        fileName: 'flood.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 24000,
        localMediaKey: 'media-key-123',
        localPreviewUrl: 'data:image/png;base64,abc',
        isPrivateToReport: true,
      },
      privateVideoClip: null,
    },
    [],
    new Date('2026-08-01T10:00:00Z')
  );

  // Unverified pin initially
  const pinBefore = toPublicPendingMapPin(report);
  assert.ok(pinBefore);
  assert.equal(pinBefore.isVerified, false);
  assert.equal(pinBefore.status, 'pending_review');

  // Coordinator marks Verified with reason
  const verifiedList = applyCoordinatorReviewDecision([report], {
    reportId: report.id,
    decision: 'verified',
    reviewerName: 'Meera Rao',
    reviewerRole: 'Gram Panchayat Desk',
    reason: 'Confirmed by ward volunteer on site',
    now: new Date('2026-08-01T10:15:00Z'),
  });

  const verifiedReport = verifiedList[0];
  assert.equal(verifiedReport.status, 'verified');
  assert.equal(verifiedReport.latestReview?.reviewerName, 'Meera Rao');
  assert.equal(verifiedReport.latestReview?.reviewerRole, 'Gram Panchayat Desk');
  assert.equal(verifiedReport.latestReview?.reason, 'Confirmed by ward volunteer on site');
  assert.equal(verifiedReport.latestReview?.previousStatus, 'pending_review');
  assert.equal(verifiedReport.latestReview?.newStatus, 'verified');
  assert.equal(verifiedReport.reviewHistory.length, 1);
  // Prototype honesty guardrails preserved
  assert.equal(verifiedReport.isDemoLocalOnly, true);
  assert.equal(verifiedReport.sentToAuthorities, false);
  assert.equal(canShowSubmittedLabel(verifiedReport), false);

  // Public map pin updates to Verified and still strips private media
  const pinAfter = toPublicPendingMapPin(verifiedReport);
  assert.ok(pinAfter);
  assert.equal(pinAfter.isVerified, true);
  assert.equal(pinAfter.status, 'verified');
  assert.ok(pinAfter.reviewedByLabel?.includes('Meera Rao'));
  assert.equal('privatePhoto' in pinAfter, false);
  assert.equal('localMediaKey' in pinAfter, false);

  // Follow-up review to Resolved preserves full chronological audit trail
  const resolvedList = applyCoordinatorReviewDecision(verifiedList, {
    reportId: report.id,
    decision: 'resolved',
    reviewerName: 'K. Patil',
    reviewerRole: 'Disaster Response Lead',
    reason: 'Drain cleared and road reopened',
    now: new Date('2026-08-01T12:00:00Z'),
  });

  assert.equal(resolvedList[0].status, 'resolved');
  assert.equal(resolvedList[0].reviewHistory.length, 2);
  assert.equal(resolvedList[0].reviewHistory[0].newStatus, 'resolved');
  assert.equal(resolvedList[0].reviewHistory[1].newStatus, 'verified');

  // Round-trip persistence keeps audit trail intact
  const store = createMemoryStorage();
  persistHazardReports(resolvedList, store);
  const reloaded = loadSavedHazardReports(store);
  assert.equal(reloaded[0].reviewHistory.length, 2);
  assert.equal(reloaded[0].latestReview?.reviewerName, 'K. Patil');
});

test('Not confirmed and Duplicate decisions stay off the public map while remaining in Coordinator Review', () => {
  const base = buildSavedHazardReport(
    {
      category: 'landslide_debris',
      incidentLocation: { lat: 15.371, lng: 75.125, x: 44, y: 37 },
      incidentLocationLabel: 'Near North Slope',
      locationChosenBy: 'map_pin',
      description: 'Loose gravel',
      privatePhoto: null,
      privateVideoClip: null,
    },
    []
  );

  const notConfirmed = applyCoordinatorReviewDecision([base], {
    reportId: base.id,
    decision: 'not_confirmed',
    reviewerName: 'Desk Staff',
    reason: 'Field check found road clear',
  });
  assert.equal(toPublicPendingMapPin(notConfirmed[0]), null);
  assert.equal(getCoordinatorIncomingReports(notConfirmed).length, 1);

  const duplicate = applyCoordinatorReviewDecision(notConfirmed, {
    reportId: base.id,
    decision: 'duplicate',
    reviewerName: 'Desk Staff',
    reason: 'Duplicate of RESQ-RPT-1087',
  });
  assert.equal(toPublicPendingMapPin(duplicate[0]), null);
  assert.equal(getCoordinatorIncomingReports(duplicate).length, 1);
});

test('sample incoming prototype reports appear in Coordinator Review without cluttering My Reports', () => {
  const residentReport = buildSavedHazardReport(
    {
      category: 'other',
      incidentLocation: { lat: 15.366, lng: 75.128, x: 52, y: 55 },
      incidentLocationLabel: 'Near Market Circle',
      locationChosenBy: 'map_pin',
      description: 'Resident saved report',
      privatePhoto: null,
      privateVideoClip: null,
    },
    []
  );

  const merged = ensureSampleIncomingReports([residentReport]);
  const myReports = getResidentOwnReports(merged);
  const coordinatorQueue = getCoordinatorIncomingReports(merged);

  assert.equal(myReports.length, 1);
  assert.equal(myReports[0].id, residentReport.id);
  assert.equal(coordinatorQueue.length, 3);
});

