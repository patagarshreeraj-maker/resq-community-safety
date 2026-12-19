import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_REFERENCE_LOCATION,
  SAMPLE_INTERSECTIONS,
  SAMPLE_PLACES,
  SAMPLE_ROAD_SEGMENTS,
} from '../data/sampleMapData';
import type { ShelterPlace } from '../types/emergencyMap';
import {
  calculateSafeRouteToShelter,
  findBestSafeShelterRoute,
  formatRouteDistance,
  isShelterEligibleForRouting,
} from './safeRouting';

test('isShelterEligibleForRouting accepts only open shelters with beds > 0', () => {
  const north = SAMPLE_PLACES.find(
    (p) => p.id === 'shelter-north-relief'
  ) as ShelterPlace;
  const southFull = SAMPLE_PLACES.find(
    (p) => p.id === 'shelter-south-school'
  ) as ShelterPlace;

  assert.equal(isShelterEligibleForRouting(north), true);
  assert.equal(isShelterEligibleForRouting(southFull), false);
  assert.equal(
    isShelterEligibleForRouting({ ...north, availableBeds: 0 }),
    false
  );
});

test('refuses to route to a full shelter and explains clearly', () => {
  const southFull = SAMPLE_PLACES.find(
    (p) => p.id === 'shelter-south-school'
  ) as ShelterPlace;

  const plan = calculateSafeRouteToShelter(
    DEFAULT_REFERENCE_LOCATION,
    'Central Bus Stand',
    'n-central-bus',
    southFull,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES
  );

  assert.equal(plan.status, 'shelter_full');
  assert.equal(plan.primaryRoute, null);
  assert.match(plan.explanation, /full/i);
});

test('computes primary and distinct alternate safe route excluding confirmed blockages', () => {
  const north = SAMPLE_PLACES.find(
    (p) => p.id === 'shelter-north-relief'
  ) as ShelterPlace;

  const plan = calculateSafeRouteToShelter(
    DEFAULT_REFERENCE_LOCATION,
    'Central Bus Stand',
    'n-central-bus',
    north,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES
  );

  assert.equal(plan.status, 'ok');
  assert.ok(plan.primaryRoute);
  assert.ok(plan.alternateRoute);

  // Must never traverse confirmed high-severity blockages (Market Road west or Bypass Ave South)
  const forbidden = new Set(['r-market-west', 'r-bypass-3']);
  for (const segId of plan.primaryRoute.roadSegmentIds) {
    assert.equal(forbidden.has(segId), false, `Primary route used blocked ${segId}`);
  }
  for (const segId of plan.alternateRoute.roadSegmentIds) {
    assert.equal(forbidden.has(segId), false, `Alternate route used blocked ${segId}`);
  }

  // Alternate route must differ from primary route
  assert.notDeepEqual(
    plan.primaryRoute.roadSegmentIds,
    plan.alternateRoute.roadSegmentIds
  );

  // Written directions and estimates must be populated
  assert.ok(plan.primaryRoute.totalDistanceMeters > 0);
  assert.ok(plan.primaryRoute.estimatedWalkMinutes > 0);
  assert.ok(plan.primaryRoute.estimatedDriveMinutes > 0);
  assert.ok(plan.primaryRoute.steps.length >= 2);
  assert.ok(plan.primaryRoute.avoidedHazardNames.length >= 2);
});

test('recalculates around a newly confirmed blockage on the active route', () => {
  const north = SAMPLE_PLACES.find(
    (p) => p.id === 'shelter-north-relief'
  ) as ShelterPlace;

  const initial = calculateSafeRouteToShelter(
    DEFAULT_REFERENCE_LOCATION,
    'Central Bus Stand',
    'n-central-bus',
    north,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES
  );
  assert.ok(initial.primaryRoute);

  // Block the middle road segment of the initial primary route
  const blockedSegmentId = initial.primaryRoute.roadSegmentIds[1];
  const recalculated = calculateSafeRouteToShelter(
    DEFAULT_REFERENCE_LOCATION,
    'Central Bus Stand',
    'n-central-bus',
    north,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES,
    {
      extraBlockedRoadIds: [blockedSegmentId],
      recalculatedReason: 'Newly confirmed blockage on primary corridor',
    }
  );

  assert.equal(recalculated.status, 'ok');
  assert.ok(recalculated.primaryRoute);
  assert.equal(
    recalculated.primaryRoute.roadSegmentIds.includes(blockedSegmentId),
    false
  );
  assert.equal(
    recalculated.recalculatedReason,
    'Newly confirmed blockage on primary corridor'
  );
});

test('returns no_safe_route when all corridors from origin are blocked', () => {
  const north = SAMPLE_PLACES.find(
    (p) => p.id === 'shelter-north-relief'
  ) as ShelterPlace;

  // Block all 3 roads leaving Central Bus Stand
  const plan = calculateSafeRouteToShelter(
    DEFAULT_REFERENCE_LOCATION,
    'Central Bus Stand',
    'n-central-bus',
    north,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES,
    { extraBlockedRoadIds: ['r-canal-west', 'r-main-3', 'r-canal-east'] }
  );

  assert.equal(plan.status, 'no_safe_route');
  assert.equal(plan.primaryRoute, null);
  assert.match(plan.explanation, /No safe passable route/i);
});

test('findBestSafeShelterRoute returns no_open_shelters when all shelters are full', () => {
  const allFullPlaces = SAMPLE_PLACES.map((p) =>
    p.category === 'shelters'
      ? { ...p, status: 'full' as const, availableBeds: 0 }
      : p
  );

  const plan = findBestSafeShelterRoute(
    DEFAULT_REFERENCE_LOCATION,
    'Central Bus Stand',
    'n-central-bus',
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    allFullPlaces
  );

  assert.equal(plan.status, 'no_open_shelters');
  assert.equal(plan.primaryRoute, null);
  assert.match(plan.explanation, /No open shelters/i);
});

test('formatRouteDistance formats meters and kilometers cleanly', () => {
  assert.equal(formatRouteDistance(640), '640 m');
  assert.equal(formatRouteDistance(1790), '1.8 km');
});
