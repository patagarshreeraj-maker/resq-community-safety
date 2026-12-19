import type {
  AppLanguage,
  ComputedSafeRoute,
  GeoPoint,
  NavigationProgress,
  RoadIntersection,
  RoadSegment,
  RouteDirectionStep,
} from '../types/emergencyMap';
import { findNearestIntersection, formatRouteDistance } from './safeRouting';

const WALKING_METERS_PER_MIN = 78;
const DRIVING_METERS_PER_MIN = 350;

/**
 * Schematic canvas units (0–100 grid) beyond which a user is considered off the planned route.
 * On our sample neighborhood grid (~2.5 km across), 8.5 units ≈ 200 m off-corridor.
 */
export const OFF_ROUTE_THRESHOLD_UNITS = 8.5;

/**
 * Schematic distance threshold for recognizing arrival at the destination intersection.
 */
export const ARRIVAL_THRESHOLD_UNITS = 3.2;

/**
 * Computes compass heading degrees (0 = North/Up, 90 = East/Right, 180 = South/Down, 270 = West/Left)
 * from point `from` to point `to` in schematic canvas coordinates (x right, y down).
 */
export function calculateHeadingDegrees(from: GeoPoint, to: GeoPoint): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.hypot(dx, dy) < 1e-6) return 0;
  // North is -y, East is +x
  const radians = Math.atan2(dx, -dy);
  const degrees = (radians * 180) / Math.PI;
  return ((degrees % 360) + 360) % 360;
}

/**
 * Linearly interpolates a GeoPoint between `a` and `b` at fraction `t` in [0, 1].
 */
export function interpolateGeoPoint(a: GeoPoint, b: GeoPoint, t: number): GeoPoint {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    lat: a.lat + (b.lat - a.lat) * clamped,
    lng: a.lng + (b.lng - a.lng) * clamped,
    x: a.x + (b.x - a.x) * clamped,
    y: a.y + (b.y - a.y) * clamped,
  };
}

/**
 * Shortest Euclidean distance in schematic units (0–100) from point P to segment A–B,
 * along with the projection fraction t in [0, 1] and the projected point.
 */
export function distancePointToSegmentSchematic(
  p: GeoPoint,
  a: GeoPoint,
  b: GeoPoint
): { distance: number; t: number; projected: GeoPoint } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSq = dx * dx + dy * dy;

  if (lengthSq === 0) {
    return {
      distance: Math.hypot(p.x - a.x, p.y - a.y),
      t: 0,
      projected: a,
    };
  }

  const rawT = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq;
  const t = Math.max(0, Math.min(1, rawT));
  const projected = interpolateGeoPoint(a, b, t);

  return {
    distance: Math.hypot(p.x - projected.x, p.y - projected.y),
    t,
    projected,
  };
}

/**
 * Splits a route's node polyline into traveled (behind user) and remaining (ahead of user)
 * polylines at a given segment index and fraction `t`.
 */
function buildSplitPolylines(
  route: ComputedSafeRoute,
  segmentIndex: number,
  currentPoint: GeoPoint,
  nodeById: Map<string, RoadIntersection>
): { traveledPoints: GeoPoint[]; remainingPoints: GeoPoint[] } {
  const nodes: GeoPoint[] = route.nodeIds
    .map((id) => nodeById.get(id)?.location)
    .filter((pt): pt is GeoPoint => Boolean(pt));

  if (nodes.length === 0) {
    return { traveledPoints: [], remainingPoints: [] };
  }

  const safeSeg = Math.max(0, Math.min(segmentIndex, Math.max(0, nodes.length - 2)));
  const traveledPoints: GeoPoint[] = [...nodes.slice(0, safeSeg + 1), currentPoint];
  const remainingPoints: GeoPoint[] = [currentPoint, ...nodes.slice(safeSeg + 1)];

  return { traveledPoints, remainingPoints };
}

/**
 * Smoothly interpolates exact position, compass heading, turn countdown, remaining ETA,
 * and traveled/remaining polylines at `distanceTraveledMeters` along `route`.
 * Powers Google Maps-style continuous turn-by-turn motion.
 */
export function interpolatePositionAlongRoute(
  route: ComputedSafeRoute,
  distanceTraveledMeters: number,
  intersections: RoadIntersection[],
  roads: RoadSegment[]
): {
  position: GeoPoint;
  headingDeg: number;
  currentStepIndex: number;
  distanceTraveledMeters: number;
  distanceToNextTurnMeters: number;
  remainingDistanceMeters: number;
  remainingWalkMinutes: number;
  remainingDriveMinutes: number;
  hasArrived: boolean;
  traveledPoints: GeoPoint[];
  remainingPoints: GeoPoint[];
} {
  const nodeById = new Map(intersections.map((n) => [n.id, n]));
  const segById = new Map(roads.map((r) => [r.id, r]));

  const nodes: GeoPoint[] = route.nodeIds
    .map((id) => nodeById.get(id)?.location)
    .filter((pt): pt is GeoPoint => Boolean(pt));

  const totalMeters = Math.max(0, route.totalDistanceMeters);
  const clampedTraveled = Math.max(0, Math.min(distanceTraveledMeters, totalMeters));

  if (route.roadSegmentIds.length === 0 || nodes.length < 2 || clampedTraveled >= totalMeters) {
    const dest = nodes[nodes.length - 1] ?? route.destinationShelter.location;
    const prev = nodes.length >= 2 ? nodes[nodes.length - 2] : dest;
    return {
      position: dest,
      headingDeg: calculateHeadingDegrees(prev, dest),
      currentStepIndex: Math.max(0, route.steps.length - 1),
      distanceTraveledMeters: totalMeters,
      distanceToNextTurnMeters: 0,
      remainingDistanceMeters: 0,
      remainingWalkMinutes: 0,
      remainingDriveMinutes: 0,
      hasArrived: true,
      traveledPoints: nodes,
      remainingPoints: [dest],
    };
  }

  let accumulated = 0;
  for (let i = 0; i < route.roadSegmentIds.length; i += 1) {
    const seg = segById.get(route.roadSegmentIds[i]);
    const fromNode = nodeById.get(route.nodeIds[i]);
    const toNode = nodeById.get(route.nodeIds[i + 1]);
    if (!seg || !fromNode || !toNode) continue;

    const segLength = Math.max(1, seg.distanceMeters);
    if (clampedTraveled <= accumulated + segLength || i === route.roadSegmentIds.length - 1) {
      const distIntoSeg = Math.max(0, Math.min(segLength, clampedTraveled - accumulated));
      const t = distIntoSeg / segLength;
      const position = interpolateGeoPoint(fromNode.location, toNode.location, t);
      const headingDeg = calculateHeadingDegrees(fromNode.location, toNode.location);
      const distanceToNextTurnMeters = Math.max(0, Math.round(segLength - distIntoSeg));
      const remainingDistanceMeters = Math.max(0, Math.round(totalMeters - clampedTraveled));
      const { traveledPoints, remainingPoints } = buildSplitPolylines(
        route,
        i,
        position,
        nodeById
      );

      return {
        position,
        headingDeg,
        currentStepIndex: Math.min(i, Math.max(0, route.steps.length - 1)),
        distanceTraveledMeters: clampedTraveled,
        distanceToNextTurnMeters,
        remainingDistanceMeters,
        remainingWalkMinutes:
          remainingDistanceMeters === 0
            ? 0
            : Math.max(1, Math.round(remainingDistanceMeters / WALKING_METERS_PER_MIN)),
        remainingDriveMinutes:
          remainingDistanceMeters === 0
            ? 0
            : Math.max(1, Math.round(remainingDistanceMeters / DRIVING_METERS_PER_MIN)),
        hasArrived: false,
        traveledPoints,
        remainingPoints,
      };
    }

    accumulated += segLength;
  }

  const fallback = nodes[0] ?? route.destinationShelter.location;
  return {
    position: fallback,
    headingDeg: 0,
    currentStepIndex: 0,
    distanceTraveledMeters: 0,
    distanceToNextTurnMeters: route.steps[0]?.distanceMeters ?? 0,
    remainingDistanceMeters: totalMeters,
    remainingWalkMinutes: route.estimatedWalkMinutes,
    remainingDriveMinutes: route.estimatedDriveMinutes,
    hasArrived: false,
    traveledPoints: [fallback],
    remainingPoints: nodes,
  };
}

/**
 * Returns the cumulative distance in meters at the start of a given step/node index.
 */
export function getCumulativeDistanceAtStep(
  route: ComputedSafeRoute,
  stepIndex: number,
  roads: RoadSegment[]
): number {
  const segById = new Map(roads.map((r) => [r.id, r]));
  const clamped = Math.max(0, Math.min(stepIndex, route.roadSegmentIds.length));
  let total = 0;
  for (let i = 0; i < clamped; i += 1) {
    total += segById.get(route.roadSegmentIds[i])?.distanceMeters ?? 0;
  }
  return total;
}

/**
 * Formats an estimated clock arrival time (e.g. "11:18 AM") like Google Maps' bottom ETA bar.
 */
export function formatEtaClockTime(minutesFromNow: number, now: Date = new Date()): string {
  const eta = new Date(now.getTime() + Math.max(0, minutesFromNow) * 60000);
  return eta.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/**
 * Evaluates a user's current position against an active safe route:
 * detects off-route drift, matches the active written direction step,
 * calculates heading, turn countdown, traveled/remaining paths, remaining distance/ETA, and arrival.
 */
export function evaluatePositionOnRoute(
  position: GeoPoint,
  route: ComputedSafeRoute,
  intersections: RoadIntersection[],
  roads: RoadSegment[]
): NavigationProgress {
  const nodeById = new Map(intersections.map((n) => [n.id, n]));
  const segById = new Map(roads.map((r) => [r.id, r]));
  const nearestNode = findNearestIntersection(position, intersections);

  const nodes: GeoPoint[] = route.nodeIds
    .map((id) => nodeById.get(id)?.location)
    .filter((pt): pt is GeoPoint => Boolean(pt));

  const destNodeId = route.nodeIds[route.nodeIds.length - 1];
  const destNode = nodeById.get(destNodeId);
  const distToDest = destNode
    ? Math.hypot(position.x - destNode.location.x, position.y - destNode.location.y)
    : Infinity;

  if (route.roadSegmentIds.length === 0 || distToDest <= ARRIVAL_THRESHOLD_UNITS) {
    const dest = destNode?.location ?? position;
    const prev = nodes.length >= 2 ? nodes[nodes.length - 2] : dest;
    return {
      currentStepIndex: Math.max(0, route.steps.length - 1),
      distanceFromRouteUnits: Number.isFinite(distToDest) ? distToDest : 0,
      isOffRoute: false,
      nearestNodeId: destNodeId ?? nearestNode.id,
      distanceTraveledMeters: route.totalDistanceMeters,
      distanceToNextTurnMeters: 0,
      headingDeg: calculateHeadingDegrees(prev, dest),
      remainingDistanceMeters: 0,
      remainingWalkMinutes: 0,
      remainingDriveMinutes: 0,
      hasArrived: true,
      traveledPoints: nodes,
      remainingPoints: [dest],
    };
  }

  let bestSegmentIndex = 0;
  let bestDistance = Infinity;
  let bestT = 0;
  let bestProjected = position;

  for (let i = 0; i < route.roadSegmentIds.length; i += 1) {
    const fromNode = nodeById.get(route.nodeIds[i]);
    const toNode = nodeById.get(route.nodeIds[i + 1]);
    if (!fromNode || !toNode) continue;

    const result = distancePointToSegmentSchematic(
      position,
      fromNode.location,
      toNode.location
    );
    if (result.distance <= bestDistance + 0.0001) {
      bestDistance = result.distance;
      bestSegmentIndex = i;
      bestT = result.t;
      bestProjected = result.projected;
    }
  }

  const isOffRoute = bestDistance > OFF_ROUTE_THRESHOLD_UNITS;

  // Remaining and traveled distance along the route
  let distanceTraveledMeters = 0;
  let remainingDistanceMeters = 0;
  let distanceToNextTurnMeters = 0;

  for (let i = 0; i < route.roadSegmentIds.length; i += 1) {
    const seg = segById.get(route.roadSegmentIds[i]);
    if (!seg) continue;
    if (i < bestSegmentIndex) {
      distanceTraveledMeters += seg.distanceMeters;
    } else if (i === bestSegmentIndex) {
      const doneOnSeg = Math.round(seg.distanceMeters * bestT);
      const leftOnSeg = Math.max(0, seg.distanceMeters - doneOnSeg);
      distanceTraveledMeters += doneOnSeg;
      remainingDistanceMeters += leftOnSeg;
      distanceToNextTurnMeters = leftOnSeg;
    } else {
      remainingDistanceMeters += seg.distanceMeters;
    }
  }

  const fromNode = nodeById.get(route.nodeIds[bestSegmentIndex]);
  const toNode = nodeById.get(route.nodeIds[bestSegmentIndex + 1]);
  const headingDeg =
    fromNode && toNode
      ? calculateHeadingDegrees(fromNode.location, toNode.location)
      : 0;

  const { traveledPoints, remainingPoints } = buildSplitPolylines(
    route,
    bestSegmentIndex,
    bestProjected,
    nodeById
  );

  const clampedStepIndex = Math.min(
    bestSegmentIndex,
    Math.max(0, route.steps.length - 1)
  );

  return {
    currentStepIndex: clampedStepIndex,
    distanceFromRouteUnits: bestDistance,
    isOffRoute,
    nearestNodeId: nearestNode.id,
    distanceTraveledMeters,
    distanceToNextTurnMeters,
    headingDeg,
    remainingDistanceMeters,
    remainingWalkMinutes:
      remainingDistanceMeters === 0
        ? 0
        : Math.max(1, Math.round(remainingDistanceMeters / WALKING_METERS_PER_MIN)),
    remainingDriveMinutes:
      remainingDistanceMeters === 0
        ? 0
        : Math.max(1, Math.round(remainingDistanceMeters / DRIVING_METERS_PER_MIN)),
    hasArrived: false,
    traveledPoints,
    remainingPoints,
  };
}

/**
 * Formats distance in plain spoken Kannada (meters or kilometers).
 */
export function formatKannadaRouteDistance(meters: number): string {
  const safe = Math.max(0, Math.round(meters));
  if (safe < 1000) {
    return `${safe} ಮೀಟರ್`;
  }
  const km = (safe / 1000).toFixed(1).replace(/\.0$/, '');
  return `${km} ಕಿಲೋಮೀಟರ್`;
}

/**
 * Returns the turn instruction in English or plain everyday Kannada so the visible
 * turn-by-turn navigation banner matches the spoken voice guidance.
 */
export function getLocalizedStepInstruction(
  step: RouteDirectionStep,
  language: AppLanguage = 'en'
): string {
  if (language !== 'kn') {
    return step.instruction;
  }
  const road = step.roadName || 'ಈ ರಸ್ತೆ';
  switch (step.turn) {
    case 'start':
      return `${road} ಮೂಲಕ ಸುರಕ್ಷಿತ ದಾರಿಯಲ್ಲಿ ಮುಂದೆ ಸಾಗಿ.`;
    case 'left':
      return `${road} ಕಡೆಗೆ ಎಡಕ್ಕೆ ತಿರುಗಿ.`;
    case 'right':
      return `${road} ಕಡೆಗೆ ಬಲಕ್ಕೆ ತಿರುಗಿ.`;
    case 'arrive':
      return `ನೀವು ಸುರಕ್ಷಿತ ಆಶ್ರಯ ತಲುಪಿದ್ದೀರಿ (${road}).`;
    case 'straight':
    default:
      return `${road} ನಲ್ಲಿ ನೇರವಾಗಿ ಮುಂದೆ ಸಾಗಿ.`;
  }
}

/**
 * Returns the exact spoken text for a route step in English or Kannada,
 * matching the visible written instruction.
 */
export function buildSpokenDirectionText(
  step: RouteDirectionStep,
  reroutePrefix?: string | null,
  language: AppLanguage = 'en'
): string {
  if (language === 'kn') {
    const parts: string[] = [];
    if (reroutePrefix) {
      parts.push('ದಾರಿ ಬದಲಿಸಲಾಗಿದೆ. ಸುರಕ್ಷಿತ ಪರ್ಯಾಯ ದಾರಿ ತೋರಿಸಲಾಗುತ್ತಿದೆ.');
    }
    parts.push(getLocalizedStepInstruction(step, 'kn'));
    if (step.distanceMeters > 0) {
      parts.push(`${formatKannadaRouteDistance(step.distanceMeters)} ಮುಂದೆ ಸಾಗಿ.`);
    }
    if (step.cautionNote) {
      parts.push('ಎಚ್ಚರಿಕೆ: ಈ ರಸ್ತೆಯಲ್ಲಿ ನೀರು ಅಥವಾ ಅಡಚಣೆ ಇರಬಹುದು, ನಿಧಾನವಾಗಿ ಸಾಗಿ.');
    }
    return parts.join(' ');
  }

  const parts: string[] = [];
  if (reroutePrefix) {
    parts.push(reroutePrefix.trim().replace(/\.$/, '') + '.');
  }
  parts.push(step.instruction);
  if (step.distanceMeters > 0) {
    parts.push(`Continue for ${formatRouteDistance(step.distanceMeters)}.`);
  }
  if (step.cautionNote) {
    parts.push(`${step.cautionNote}.`);
  }
  return parts.join(' ');
}

/**
 * Picks a realistic off-route intersection (not currently on activeRoute) for demo off-route testing.
 */
export function findDemoOffRouteIntersection(
  route: ComputedSafeRoute,
  intersections: RoadIntersection[],
  currentStepIndex: number
): RoadIntersection | null {
  const onRoute = new Set(route.nodeIds);
  const anchorNodeId =
    route.nodeIds[Math.min(currentStepIndex, route.nodeIds.length - 1)];
  const anchor = intersections.find((n) => n.id === anchorNodeId);

  const candidates = intersections.filter((n) => !onRoute.has(n.id));
  if (candidates.length === 0) return null;

  if (!anchor) return candidates[0];

  const sorted = [...candidates].sort((a, b) => {
    const da = Math.hypot(a.location.x - anchor.location.x, a.location.y - anchor.location.y);
    const db = Math.hypot(b.location.x - anchor.location.x, b.location.y - anchor.location.y);
    return da - db;
  });

  const clearlyOffRoute = sorted.find((candidate) => {
    const d = Math.hypot(
      candidate.location.x - anchor.location.x,
      candidate.location.y - anchor.location.y
    );
    return d > OFF_ROUTE_THRESHOLD_UNITS;
  });

  return clearlyOffRoute ?? sorted[0];
}

/**
 * Returns the map coordinate for a given step index along an active route.
 */
export function getStepLocationOnRoute(
  route: ComputedSafeRoute,
  stepIndex: number,
  intersections: RoadIntersection[]
): GeoPoint | null {
  const clampedNodeIdx = Math.max(
    0,
    Math.min(stepIndex, route.nodeIds.length - 1)
  );
  const nodeId = route.nodeIds[clampedNodeIdx];
  const node = intersections.find((n) => n.id === nodeId);
  return node?.location ?? null;
}
