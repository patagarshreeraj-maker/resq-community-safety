import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_INTERSECTIONS,
  SAMPLE_PLACES,
  SAMPLE_ROAD_SEGMENTS,
} from '../data/sampleMapData';
import type { ShelterPlace } from '../types/emergencyMap';
import {
  calculateSafeRouteToShelter,
  findBestSafeShelterRoute,
} from './safeRouting';
import {
  buildSpokenDirectionText,
  evaluatePositionOnRoute,
  findDemoOffRouteIntersection,
  getStepLocationOnRoute,
} from './navigationEngine';

const centralBus = SAMPLE_INTERSECTIONS.find((n) => n.id === 'n-central-bus')!;
const westShelter = SAMPLE_PLACES.find(
  (p): p is ShelterPlace => p.id === 'shelter-west-college'
)!;

test('evaluatePositionOnRoute tracks on-route progress and detects arrival', () => {
  const plan = calculateSafeRouteToShelter(
    centralBus.location,
    centralBus.name,
    centralBus.id,
    westShelter,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES
  );
  assert.equal(plan.status, 'ok');
  const route = plan.primaryRoute!;

  // At origin
  const atStart = evaluatePositionOnRoute(
    centralBus.location,
    route,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS
  );
  assert.equal(atStart.isOffRoute, false);
  assert.equal(atStart.hasArrived, false);
  assert.equal(atStart.currentStepIndex, 0);
  assert.equal(atStart.remainingDistanceMeters, route.totalDistanceMeters);

  // At midpoint intersection (step 1)
  const midPoint = getStepLocationOnRoute(route, 1, SAMPLE_INTERSECTIONS)!;
  const atMid = evaluatePositionOnRoute(
    midPoint,
    route,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS
  );
  assert.equal(atMid.isOffRoute, false);
  assert.equal(atMid.hasArrived, false);
  assert.equal(atMid.currentStepIndex, 1);
  assert.ok(atMid.remainingDistanceMeters < route.totalDistanceMeters);

  // At destination intersection
  const destPoint = getStepLocationOnRoute(
    route,
    route.nodeIds.length - 1,
    SAMPLE_INTERSECTIONS
  )!;
  const atDest = evaluatePositionOnRoute(
    destPoint,
    route,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS
  );
  assert.equal(atDest.isOffRoute, false);
  assert.equal(atDest.hasArrived, true);
  assert.equal(atDest.remainingDistanceMeters, 0);
  assert.equal(atDest.currentStepIndex, route.steps.length - 1);
});

test('evaluatePositionOnRoute flags off-route movement and triggers safe rerouting from nearest node', () => {
  const plan = calculateSafeRouteToShelter(
    centralBus.location,
    centralBus.name,
    centralBus.id,
    westShelter,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES
  );
  const route = plan.primaryRoute!;

  // Pick a clearly off-route intersection (e.g., Station Circle on the east side)
  const offRouteNode = findDemoOffRouteIntersection(
    route,
    SAMPLE_INTERSECTIONS,
    1
  );
  assert.ok(offRouteNode, 'Expected an off-route sample intersection');

  const progress = evaluatePositionOnRoute(
    offRouteNode!.location,
    route,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS
  );
  assert.equal(progress.isOffRoute, true);
  assert.equal(progress.nearestNodeId, offRouteNode!.id);

  // Recalculate safe route from the off-route node
  const rerouted = calculateSafeRouteToShelter(
    offRouteNode!.location,
    offRouteNode!.name,
    offRouteNode!.id,
    westShelter,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES,
    { recalculatedReason: 'Off-route movement detected — rerouted safely' }
  );
  assert.equal(rerouted.status, 'ok');
  assert.equal(rerouted.primaryRoute?.originNodeId, offRouteNode!.id);
  assert.ok(!rerouted.primaryRoute?.roadSegmentIds.includes('r-market-west'));
  assert.ok(!rerouted.primaryRoute?.roadSegmentIds.includes('r-bypass-3'));
});

test('reroutes during active navigation if an upcoming road is confirmed blocked', () => {
  const best = findBestSafeShelterRoute(
    centralBus.location,
    centralBus.name,
    centralBus.id,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES
  );
  const initialRoute = best.primaryRoute!;
  const upcomingSegId = initialRoute.roadSegmentIds[1];

  const rerouted = calculateSafeRouteToShelter(
    centralBus.location,
    centralBus.name,
    centralBus.id,
    initialRoute.destinationShelter,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES,
    {
      extraBlockedRoadIds: [upcomingSegId],
      recalculatedReason: 'Confirmed blockage ahead — rerouting.',
    }
  );
  assert.equal(rerouted.status, 'ok');
  assert.ok(!rerouted.primaryRoute?.roadSegmentIds.includes(upcomingSegId));
});

test('buildSpokenDirectionText includes matching visible instruction, distance, and reroute prefix', () => {
  const spoken = buildSpokenDirectionText(
    {
      id: 'step-1',
      turn: 'left',
      instruction: 'Turn left onto 4th Cross Rd toward Bypass Ave & 4th Cross.',
      roadName: '4th Cross Rd',
      distanceMeters: 520,
      cautionNote: 'Caution: Water rising (unconfirmed, medium severity)',
    },
    'Rerouting around confirmed blockage'
  );

  assert.match(spoken, /Rerouting around confirmed blockage\./);
  assert.match(spoken, /Turn left onto 4th Cross Rd/);
  assert.match(spoken, /520 m/);
  assert.match(spoken, /Water rising/);
});

test('buildSpokenDirectionText generates natural Kannada voice directions when language is kn', () => {
  const spokenKn = buildSpokenDirectionText(
    {
      id: 'step-kn-1',
      turn: 'left',
      instruction: 'Turn left onto 4th Cross Rd.',
      roadName: '4th Cross Rd',
      distanceMeters: 520,
      cautionNote: 'Caution: Water rising',
    },
    'Rerouting around confirmed blockage',
    'kn'
  );

  assert.ok(spokenKn.includes('ದಾರಿ ಬದಲಿಸಲಾಗಿದೆ'));
  assert.ok(spokenKn.includes('ಎಡಕ್ಕೆ ತಿರುಗಿ'));
  assert.ok(spokenKn.includes('520 ಮೀಟರ್'));
  assert.ok(spokenKn.includes('ಎಚ್ಚರಿಕೆ'));
});

test('calculateHeadingDegrees computes exact cardinal bearings in schematic coordinates', async () => {
  const { calculateHeadingDegrees } = await import('./navigationEngine');
  const origin = { lat: 0, lng: 0, x: 50, y: 50 };
  assert.equal(Math.round(calculateHeadingDegrees(origin, { lat: 0, lng: 0, x: 50, y: 30 })), 0);
  assert.equal(Math.round(calculateHeadingDegrees(origin, { lat: 0, lng: 0, x: 70, y: 50 })), 90);
  assert.equal(Math.round(calculateHeadingDegrees(origin, { lat: 0, lng: 0, x: 50, y: 70 })), 180);
  assert.equal(Math.round(calculateHeadingDegrees(origin, { lat: 0, lng: 0, x: 30, y: 50 })), 270);
});

test('interpolatePositionAlongRoute smoothly moves along route with turn countdown and split paths', async () => {
  const { interpolatePositionAlongRoute } = await import('./navigationEngine');
  const plan = calculateSafeRouteToShelter(
    centralBus.location,
    centralBus.name,
    centralBus.id,
    westShelter,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS,
    SAMPLE_PLACES
  );
  const route = plan.primaryRoute!;

  const startState = interpolatePositionAlongRoute(
    route,
    0,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS
  );
  assert.equal(startState.hasArrived, false);
  assert.equal(startState.remainingDistanceMeters, route.totalDistanceMeters);
  assert.ok(startState.distanceToNextTurnMeters > 0);
  assert.ok(startState.remainingPoints.length >= 2);

  const midState = interpolatePositionAlongRoute(
    route,
    Math.round(route.totalDistanceMeters * 0.45),
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS
  );
  assert.equal(midState.hasArrived, false);
  assert.ok(midState.remainingDistanceMeters < startState.remainingDistanceMeters);
  assert.ok(midState.traveledPoints.length >= 2);
  assert.ok(midState.remainingPoints.length >= 2);

  const endState = interpolatePositionAlongRoute(
    route,
    route.totalDistanceMeters + 50,
    SAMPLE_INTERSECTIONS,
    SAMPLE_ROAD_SEGMENTS
  );
  assert.equal(endState.hasArrived, true);
  assert.equal(endState.remainingDistanceMeters, 0);
  assert.equal(endState.distanceToNextTurnMeters, 0);
});
