import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_PLACES,
  DEFAULT_REFERENCE_LOCATION,
} from '../data/sampleMapData';
import {
  calculateDistanceKm,
  clampPan,
  clampZoom,
  countPlacesByCategory,
  filterPlaces,
  formatDistance,
  isGoogleMapsKeyConfigured,
  normalizeCompassBearing,
  sortPlacesByDistance,
} from './mapLogic';

test('filterPlaces filters by category toggles accurately', () => {
  const onlyShelters = filterPlaces(
    SAMPLE_PLACES,
    { shelters: true, hazards: false, safeAreas: false },
    ''
  );
  assert.ok(onlyShelters.length > 0);
  assert.ok(onlyShelters.every((p) => p.category === 'shelters'));

  const noCategories = filterPlaces(
    SAMPLE_PLACES,
    { shelters: false, hazards: false, safeAreas: false },
    ''
  );
  assert.equal(noCategories.length, 0);
});

test('filterPlaces searches by place name, supplies, and hazard type', () => {
  const all = { shelters: true, hazards: true, safeAreas: true };

  const northMatches = filterPlaces(SAMPLE_PLACES, all, 'North Relief');
  assert.equal(northMatches.length, 1);
  assert.equal(northMatches[0].id, 'shelter-north-relief');

  const suppliesMatches = filterPlaces(SAMPLE_PLACES, all, 'infant formula');
  assert.equal(suppliesMatches.length, 1);
  assert.equal(suppliesMatches[0].id, 'shelter-east-hall');

  const hazardMatches = filterPlaces(SAMPLE_PLACES, all, 'fallen tree');
  assert.equal(hazardMatches.length, 1);
  assert.equal(hazardMatches[0].id, 'hazard-bypass-tree');

  const noMatches = filterPlaces(SAMPLE_PLACES, all, 'nonexistent-xyz-place');
  assert.equal(noMatches.length, 0);
});

test('countPlacesByCategory returns accurate counts under search query', () => {
  const counts = countPlacesByCategory(SAMPLE_PLACES, '');
  assert.equal(counts.shelters, 4);
  assert.equal(counts.hazards, 4);
  assert.equal(counts.safeAreas, 3);

  const marketCounts = countPlacesByCategory(SAMPLE_PLACES, 'Market Road');
  assert.equal(marketCounts.hazards, 2);
});

test('calculateDistanceKm and formatDistance compute realistic distances', () => {
  const dSame = calculateDistanceKm(
    DEFAULT_REFERENCE_LOCATION,
    DEFAULT_REFERENCE_LOCATION
  );
  assert.equal(dSame, 0);

  const northShelter = SAMPLE_PLACES.find(
    (p) => p.id === 'shelter-north-relief'
  )!;
  const distKm = calculateDistanceKm(
    DEFAULT_REFERENCE_LOCATION,
    northShelter.location
  );
  assert.ok(distKm > 1.5 && distKm < 3.0, `Expected ~2.1km, got ${distKm}`);
  assert.match(formatDistance(distKm), /^\d+\.\d km away$/);
  assert.equal(formatDistance(0.42), '420 m away');
});

test('sortPlacesByDistance orders nearest places first', () => {
  const sorted = sortPlacesByDistance(
    SAMPLE_PLACES,
    DEFAULT_REFERENCE_LOCATION
  );
  for (let i = 1; i < sorted.length; i += 1) {
    assert.ok(sorted[i].distanceKm >= sorted[i - 1].distanceKm);
  }
});

test('clampZoom, clampPan, and normalizeCompassBearing enforce bounds', () => {
  assert.equal(clampZoom(5), 2.0);
  assert.equal(clampZoom(0.1), 0.85);
  assert.equal(clampZoom(1.25), 1.25);

  assert.equal(clampPan(999, 1), 220);
  assert.equal(clampPan(-999, 1), -220);

  assert.equal(normalizeCompassBearing(-45), 315);
  assert.equal(normalizeCompassBearing(405), 45);
  assert.equal(normalizeCompassBearing(360), 0);
});

test('isGoogleMapsKeyConfigured rejects empty and placeholder keys', () => {
  assert.equal(isGoogleMapsKeyConfigured(undefined), false);
  assert.equal(isGoogleMapsKeyConfigured(''), false);
  assert.equal(isGoogleMapsKeyConfigured('   '), false);
  assert.equal(isGoogleMapsKeyConfigured('YOUR_API_KEY'), false);
  assert.equal(isGoogleMapsKeyConfigured('short'), false);
  assert.equal(isGoogleMapsKeyConfigured('AIzaSyDemoConfiguredKey12345'), true);
});
