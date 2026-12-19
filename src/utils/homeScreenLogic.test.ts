import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInitialDemoAlerts,
  SAMPLE_VILLAGE_AREAS,
} from '../data/sampleAlertsData';
import { SAMPLE_PLACES } from '../data/sampleMapData';
import { evaluateAlertFreshness } from './alertLogic';
import { evaluateCacheFreshness } from './offlineCache';
import {
  buildHomePlainStatusSummary,
  selectMostRelevantHomeAlert,
  summarizeHomeMapPlaces,
} from './homeScreenLogic';

test('selectMostRelevantHomeAlert returns no_area when primaryAreaId is empty', () => {
  const alerts = buildInitialDemoAlerts(1_700_000_000_000);
  const summary = selectMostRelevantHomeAlert({
    alerts,
    areas: SAMPLE_VILLAGE_AREAS,
    areaSelection: {
      primaryAreaId: '',
      watchedAreaIds: [],
      selectionSource: 'manual',
      savedAtIso: new Date(1_700_000_000_000).toISOString(),
    },
  });

  assert.equal(summary.kind, 'no_area');
  assert.equal(summary.primaryArea, null);
  assert.equal(summary.topAlert, null);
  assert.equal(summary.activeCountAllAreas, 4);
});

test('selectMostRelevantHomeAlert picks highest-severity active alert in selected area', () => {
  const alerts = buildInitialDemoAlerts(1_700_000_000_000);
  const summary = selectMostRelevantHomeAlert({
    alerts,
    areas: SAMPLE_VILLAGE_AREAS,
    areaSelection: {
      primaryAreaId: 'area-market-canal',
      watchedAreaIds: [],
      selectionSource: 'manual',
      savedAtIso: new Date(1_700_000_000_000).toISOString(),
    },
  });

  assert.equal(summary.kind, 'active_alert');
  assert.equal(summary.primaryArea?.id, 'area-market-canal');
  assert.equal(summary.topAlert?.id, 'demo-alert-market-flood');
  assert.equal(summary.activeCountInArea, 2);
  assert.equal(summary.isFromWatchedArea, false);
});

test('selectMostRelevantHomeAlert returns no_active_alerts when area only has expired alerts', () => {
  const alerts = buildInitialDemoAlerts(1_700_000_000_000);
  const summary = selectMostRelevantHomeAlert({
    alerts,
    areas: SAMPLE_VILLAGE_AREAS,
    areaSelection: {
      primaryAreaId: 'area-high-ground-north',
      watchedAreaIds: [],
      selectionSource: 'manual',
      savedAtIso: new Date(1_700_000_000_000).toISOString(),
    },
  });

  assert.equal(summary.kind, 'no_active_alerts');
  assert.equal(summary.primaryArea?.id, 'area-high-ground-north');
  assert.equal(summary.topAlert, null);
  assert.equal(summary.activeCountInArea, 0);
});

test('buildHomePlainStatusSummary reflects offline, stale, and denied location clearly', () => {
  const now = new Date('2026-12-17T12:00:00Z');
  const staleIso = new Date('2026-12-17T08:00:00Z').toISOString();
  const alertFreshness = evaluateAlertFreshness(staleIso, now);
  const shelterFreshness = evaluateCacheFreshness(staleIso, now);

  const offlineStatus = buildHomePlainStatusSummary({
    language: 'en',
    isOffline: true,
    alertFreshness,
    shelterFreshness,
    locationPermission: 'denied',
    hasSelectedArea: true,
  });

  assert.equal(offlineStatus.networkTone, 'offline');
  assert.equal(offlineStatus.locationTone, 'denied');
  assert.equal(offlineStatus.hasStaleData, true);
  assert.match(offlineStatus.networkLabel, /No internet/i);
  assert.match(offlineStatus.locationLabel, /Location permission off/i);
});

test('summarizeHomeMapPlaces counts open shelters, hazards, and safe areas accurately', () => {
  const counts = summarizeHomeMapPlaces(SAMPLE_PLACES);
  assert.equal(counts.totalShelters, 4);
  assert.equal(counts.openShelters, 3);
  assert.equal(counts.confirmedHazards, 2);
  assert.equal(counts.unconfirmedHazards, 2);
  assert.equal(counts.safeGrounds, 3);
});
