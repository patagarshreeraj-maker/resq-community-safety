import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInitialDemoAlerts,
  DEFAULT_PRIMARY_AREA_ID,
  SAMPLE_VILLAGE_AREAS,
} from '../data/sampleAlertsData';
import {
  ALERTS_STALE_THRESHOLD_MINUTES,
  buildSpokenAlertScript,
  countUnreadActiveAlerts,
  evaluateAlertFreshness,
  filterEmergencyAlerts,
  findNearestVillageArea,
  loadAlertsCache,
  loadAreaSelection,
  saveAlertsCache,
  saveAreaSelection,
  sortEmergencyAlerts,
} from './alertLogic';
import type { KeyValueStorage } from './offlineCache';

function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('sortEmergencyAlerts places active high-risk alerts first and expired alerts last', () => {
  const now = Date.parse('2026-12-16T05:10:00Z');
  const alerts = buildInitialDemoAlerts(now);
  const sorted = sortEmergencyAlerts(alerts);

  assert.equal(sorted[0].severity, 'high');
  assert.notEqual(sorted[0].lifecycleStatus, 'expired');
  assert.equal(sorted[sorted.length - 1].lifecycleStatus, 'expired');
});

test('filterEmergencyAlerts supports my_area, high_risk, active_only, and Kannada search', () => {
  const now = Date.parse('2026-12-16T05:10:00Z');
  const alerts = buildInitialDemoAlerts(now);

  const highRisk = filterEmergencyAlerts({
    alerts,
    filterMode: 'high_risk',
    monitoredAreaIds: [],
  });
  assert.ok(highRisk.length >= 2);
  assert.ok(highRisk.every((a) => a.severity === 'high' && a.lifecycleStatus !== 'expired'));

  const myArea = filterEmergencyAlerts({
    alerts,
    filterMode: 'my_area',
    monitoredAreaIds: ['area-station-east'],
  });
  assert.equal(myArea.length, 1);
  assert.equal(myArea[0].id, 'demo-alert-station-rising');

  const activeOnly = filterEmergencyAlerts({
    alerts,
    filterMode: 'active_only',
    monitoredAreaIds: [],
  });
  assert.ok(activeOnly.every((a) => a.lifecycleStatus !== 'expired'));

  const kannadaSearch = filterEmergencyAlerts({
    alerts,
    filterMode: 'all',
    monitoredAreaIds: [],
    searchQuery: 'ಮಾರುಕಟ್ಟೆ',
    language: 'kn',
  });
  assert.ok(kannadaSearch.some((a) => a.id === 'demo-alert-market-flood'));
});

test('countUnreadActiveAlerts excludes expired and already-read alerts', () => {
  const alerts = buildInitialDemoAlerts(Date.parse('2026-12-16T05:10:00Z'));
  const totalUnread = countUnreadActiveAlerts(alerts, []);
  // 4 active/updated demo alerts, 1 expired alert excluded
  assert.equal(totalUnread, 4);

  const afterReadingOne = countUnreadActiveAlerts(alerts, ['demo-alert-market-flood']);
  assert.equal(afterReadingOne, 3);
});

test('findNearestVillageArea maps GPS coordinates to the closest Gram Panchayat zone', () => {
  const nearStation = findNearestVillageArea(15.367, 75.1375, SAMPLE_VILLAGE_AREAS);
  assert.equal(nearStation?.id, 'area-station-east');

  const nearNorth = findNearestVillageArea(15.3768, 75.13, SAMPLE_VILLAGE_AREAS);
  assert.equal(nearNorth?.id, 'area-high-ground-north');
});

test('evaluateAlertFreshness flags cached alerts older than 30 minutes as stale', () => {
  const now = new Date('2026-12-16T06:00:00Z');
  const fresh = evaluateAlertFreshness('2026-12-16T05:45:00Z', now);
  assert.equal(fresh.isStale, false);
  assert.equal(fresh.warningMessageEn, null);

  const stale = evaluateAlertFreshness(
    new Date(now.getTime() - (ALERTS_STALE_THRESHOLD_MINUTES + 15) * 60_000).toISOString(),
    now
  );
  assert.equal(stale.isStale, true);
  assert.ok(stale.warningMessageEn?.includes('out of date'));
  assert.ok(stale.warningMessageKn !== null);
});

test('offline cache persists alerts, read flags, and Village/Panchayat area selection', () => {
  const storage = createMemoryStorage();
  const now = new Date('2026-12-16T05:15:00Z');
  const initialAlerts = buildInitialDemoAlerts(now.getTime());

  saveAlertsCache(
    {
      alerts: initialAlerts,
      readAlertIds: ['demo-alert-market-flood'],
      lastCheckedIso: now.toISOString(),
      sourceNote: 'DEMO DATA — saved locally on this device',
    },
    storage
  );

  const restored = loadAlertsCache([], storage, now);
  assert.equal(restored.alerts.length, initialAlerts.length);
  assert.deepEqual(restored.readAlertIds, ['demo-alert-market-flood']);

  saveAreaSelection(
    {
      primaryAreaId: 'area-station-east',
      watchedAreaIds: ['area-market-canal'],
      selectionSource: 'manual',
      savedAtIso: now.toISOString(),
    },
    storage
  );

  const restoredArea = loadAreaSelection(
    DEFAULT_PRIMARY_AREA_ID,
    SAMPLE_VILLAGE_AREAS.map((a) => a.id),
    storage,
    now
  );
  assert.equal(restoredArea.primaryAreaId, 'area-station-east');
  assert.deepEqual(restoredArea.watchedAreaIds, ['area-market-canal']);
});

test('buildSpokenAlertScript returns localized speech text in English and Kannada', () => {
  const alert = buildInitialDemoAlerts(Date.parse('2026-12-16T05:10:00Z'))[0];
  const enScript = buildSpokenAlertScript(alert, 'en', 'Market Road & Canal Belt');
  const knScript = buildSpokenAlertScript(alert, 'kn', 'ಮಾರುಕಟ್ಟೆ ರಸ್ತೆ');

  assert.ok(enScript.toLowerCase().includes('demo alert'));
  assert.ok(knScript.includes('ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ'));
});
