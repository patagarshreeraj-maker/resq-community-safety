import type {
  ComputedSafeRoute,
  GeoPoint,
  MapPlace,
  RoadHazardPlace,
  RoadIntersection,
  RoadSegment,
  RouteDirectionStep,
  SafeRoutePlan,
  ShelterPlace,
  TurnInstructionType,
} from '../types/emergencyMap';
import { calculateDistanceKm } from './mapLogic';

const WALKING_METERS_PER_MIN = 78; // ~4.7 km/h steady cautious walking
const DRIVING_METERS_PER_MIN = 350; // ~21 km/h cautious emergency driving

export interface RoutingOptions {
  /** Road segment IDs dynamically blocked by newly confirmed hazards in the demo */
  extraBlockedRoadIds?: string[];
  /** Optional explanation if recalculated after a new blockage */
  recalculatedReason?: string;
}

/**
 * Checks whether a shelter is eligible for safe routing (must be open and have >= 1 bed).
 */
export function isShelterEligibleForRouting(shelter: ShelterPlace): boolean {
  return shelter.status === 'open' && shelter.availableBeds > 0;
}

/**
 * Finds the nearest sample road intersection node to any map coordinate.
 */
export function findNearestIntersection(
  point: GeoPoint,
  intersections: RoadIntersection[]
): RoadIntersection {
  let closest = intersections[0];
  let bestDist = Infinity;
  for (const node of intersections) {
    const dist = calculateDistanceKm(point, node.location);
    if (dist < bestDist) {
      bestDist = dist;
      closest = node;
    }
  }
  return closest;
}

/**
 * Evaluates a road segment against active road hazards.
 * - Confirmed high-severity hazards & explicit confirmed blockages are EXCLUDED (impassable).
 * - Unconfirmed high-severity hazards receive a severe avoidance penalty.
 * - Medium and low hazards receive graduated avoidance penalties so Dijkstra prefers clear roads.
 */
export function evaluateRoadSegmentSafety(
  segment: RoadSegment,
  hazardsById: Map<string, RoadHazardPlace>,
  extraBlockedRoadIds: Set<string>
): { passable: boolean; penaltyMeters: number; hazard: RoadHazardPlace | null; blockedLabel?: string } {
  if (extraBlockedRoadIds.has(segment.id)) {
    return {
      passable: false,
      penaltyMeters: Infinity,
      hazard: null,
      blockedLabel: `${segment.name} (Confirmed blockage)`,
    };
  }

  const hazard = segment.hazardId ? hazardsById.get(segment.hazardId) ?? null : null;
  if (!hazard) {
    return { passable: true, penaltyMeters: 0, hazard: null };
  }

  // Strictly exclude confirmed high-severity hazards / confirmed blockages
  if (hazard.confirmationStatus === 'confirmed' && hazard.severity === 'high') {
    return {
      passable: false,
      penaltyMeters: Infinity,
      hazard,
      blockedLabel: `${hazard.name} (${hazard.hazardType})`,
    };
  }

  // Strongly avoid unconfirmed high-severity hazards
  if (hazard.severity === 'high') {
    return { passable: true, penaltyMeters: 4500, hazard };
  }

  // Penalize medium & low hazards so safer roads are chosen whenever possible
  if (hazard.severity === 'medium') {
    const penalty = hazard.confirmationStatus === 'confirmed' ? 1800 : 750;
    return { passable: true, penaltyMeters: penalty, hazard };
  }

  // Low severity
  const penalty = hazard.confirmationStatus === 'confirmed' ? 500 : 220;
  return { passable: true, penaltyMeters: penalty, hazard };
}

interface DijkstraResult {
  nodeIds: string[];
  segmentIds: string[];
  totalDistanceMeters: number;
  weightedCost: number;
}

/**
 * Runs Dijkstra's shortest-path algorithm over the sample road network with hazard penalties
 * and optional edge-penalty overrides (used to find a distinct alternate safe route).
 */
function runDijkstra(
  startNodeId: string,
  goalNodeId: string,
  intersections: RoadIntersection[],
  roads: RoadSegment[],
  hazardsById: Map<string, RoadHazardPlace>,
  extraBlockedRoadIds: Set<string>,
  discouragedSegmentIds: Set<string> = new Set()
): DijkstraResult | null {
  const adjacency = new Map<
    string,
    Array<{ to: string; segment: RoadSegment; cost: number }>
  >();

  for (const node of intersections) {
    adjacency.set(node.id, []);
  }

  for (const segment of roads) {
    const safety = evaluateRoadSegmentSafety(
      segment,
      hazardsById,
      extraBlockedRoadIds
    );
    if (!safety.passable) continue;

    // If finding an alternate route, heavily penalize segments used by the primary route
    // so Dijkstra discovers an alternate corridor if one exists.
    const altPenalty = discouragedSegmentIds.has(segment.id) ? 2200 : 0;
    const cost = segment.distanceMeters + safety.penaltyMeters + altPenalty;

    adjacency.get(segment.fromNodeId)?.push({
      to: segment.toNodeId,
      segment,
      cost,
    });
    adjacency.get(segment.toNodeId)?.push({
      to: segment.fromNodeId,
      segment,
      cost,
    });
  }

  const dist = new Map<string, number>();
  const prevNode = new Map<string, string>();
  const prevSegment = new Map<string, RoadSegment>();
  const unvisited = new Set<string>(intersections.map((n) => n.id));

  for (const node of intersections) {
    dist.set(node.id, Infinity);
  }
  dist.set(startNodeId, 0);

  while (unvisited.size > 0) {
    let current: string | null = null;
    let lowest = Infinity;

    for (const candidate of unvisited) {
      const d = dist.get(candidate) ?? Infinity;
      if (d < lowest) {
        lowest = d;
        current = candidate;
      }
    }

    if (current === null || lowest === Infinity) break;
    if (current === goalNodeId) break;

    unvisited.delete(current);

    for (const edge of adjacency.get(current) ?? []) {
      if (!unvisited.has(edge.to)) continue;
      const alt = lowest + edge.cost;
      if (alt < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, alt);
        prevNode.set(edge.to, current);
        prevSegment.set(edge.to, edge.segment);
      }
    }
  }

  if ((dist.get(goalNodeId) ?? Infinity) === Infinity) {
    return null;
  }

  const nodeIds: string[] = [];
  const segmentIds: string[] = [];
  let totalDistanceMeters = 0;

  let cursor: string | undefined = goalNodeId;
  while (cursor) {
    nodeIds.unshift(cursor);
    if (cursor === startNodeId) break;
    const seg = prevSegment.get(cursor);
    if (!seg) return null;
    segmentIds.unshift(seg.id);
    totalDistanceMeters += seg.distanceMeters;
    cursor = prevNode.get(cursor);
  }

  if (nodeIds[0] !== startNodeId) return null;

  return {
    nodeIds,
    segmentIds,
    totalDistanceMeters,
    weightedCost: dist.get(goalNodeId) ?? totalDistanceMeters,
  };
}

function getCardinalDirection(from: GeoPoint, to: GeoPoint): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'east' : 'west';
  }
  return dy >= 0 ? 'south' : 'north';
}

function determineTurn(
  a: GeoPoint,
  b: GeoPoint,
  c: GeoPoint
): TurnInstructionType {
  // Screen coordinates: +x right, +y down
  const v1x = b.x - a.x;
  const v1y = b.y - a.y;
  const v2x = c.x - b.x;
  const v2y = c.y - b.y;
  const cross = v1x * v2y - v1y * v2x;
  const dot = v1x * v2x + v1y * v2y;

  if (Math.abs(cross) < 15 && dot > 0) {
    return 'straight';
  }
  return cross > 0 ? 'right' : 'left';
}

function buildDirections(
  result: DijkstraResult,
  originLabel: string,
  shelter: ShelterPlace,
  nodeById: Map<string, RoadIntersection>,
  segmentById: Map<string, RoadSegment>,
  hazardsById: Map<string, RoadHazardPlace>
): { steps: RouteDirectionStep[]; cautionNotes: string[] } {
  const steps: RouteDirectionStep[] = [];
  const cautionNotes: string[] = [];

  if (result.segmentIds.length === 0) {
    steps.push({
      id: 'step-arrive-immediate',
      turn: 'arrive',
      instruction: `You are right next to ${shelter.name} (${shelter.availableBeds} beds available).`,
      roadName: shelter.address,
      distanceMeters: 0,
    });
    return { steps, cautionNotes };
  }

  for (let i = 0; i < result.segmentIds.length; i += 1) {
    const seg = segmentById.get(result.segmentIds[i])!;
    const fromNode = nodeById.get(result.nodeIds[i])!;
    const toNode = nodeById.get(result.nodeIds[i + 1])!;
    const hazard = seg.hazardId ? hazardsById.get(seg.hazardId) : undefined;

    let cautionNote: string | undefined;
    if (hazard) {
      cautionNote = `Caution: ${hazard.hazardType} (${hazard.confirmationStatus === 'confirmed' ? 'confirmed' : 'unconfirmed'}, ${hazard.severity} severity)`;
      cautionNotes.push(`${seg.name}: ${hazard.hazardType}`);
    }

    if (i === 0) {
      const dir = getCardinalDirection(fromNode.location, toNode.location);
      steps.push({
        id: `step-${i}`,
        turn: 'start',
        instruction: `From ${originLabel}, head ${dir} on ${seg.name} toward ${toNode.name}.`,
        roadName: seg.name,
        distanceMeters: seg.distanceMeters,
        cautionNote,
      });
    } else {
      const prevNode = nodeById.get(result.nodeIds[i - 1])!;
      const turn = determineTurn(
        prevNode.location,
        fromNode.location,
        toNode.location
      );
      const verb =
        turn === 'left'
          ? 'Turn left onto'
          : turn === 'right'
            ? 'Turn right onto'
            : 'Continue straight on';

      steps.push({
        id: `step-${i}`,
        turn,
        instruction: `${verb} ${seg.name} toward ${toNode.name}.`,
        roadName: seg.name,
        distanceMeters: seg.distanceMeters,
        cautionNote,
      });
    }
  }

  steps.push({
    id: 'step-arrive',
    turn: 'arrive',
    instruction: `Arrive at ${shelter.name} (${shelter.availableBeds} of ${shelter.totalBeds} beds available).`,
    roadName: shelter.address,
    distanceMeters: 0,
  });

  return { steps, cautionNotes };
}

function buildComputedRoute(
  id: string,
  label: string,
  isAlternate: boolean,
  originLabel: string,
  shelter: ShelterPlace,
  result: DijkstraResult,
  nodeById: Map<string, RoadIntersection>,
  segmentById: Map<string, RoadSegment>,
  hazardsById: Map<string, RoadHazardPlace>,
  extraBlockedRoadIds: Set<string>,
  roads: RoadSegment[]
): ComputedSafeRoute {
  const { steps, cautionNotes } = buildDirections(
    result,
    originLabel,
    shelter,
    nodeById,
    segmentById,
    hazardsById
  );

  // Collect confirmed blockages / high-severity hazards excluded from routing
  const avoidedHazardNames: string[] = [];
  for (const road of roads) {
    const evalSafety = evaluateRoadSegmentSafety(
      road,
      hazardsById,
      extraBlockedRoadIds
    );
    if (!evalSafety.passable && evalSafety.blockedLabel) {
      avoidedHazardNames.push(evalSafety.blockedLabel);
    }
  }

  return {
    id,
    label,
    isAlternate,
    originNodeId: result.nodeIds[0],
    originLabel,
    destinationShelter: shelter,
    nodeIds: result.nodeIds,
    roadSegmentIds: result.segmentIds,
    totalDistanceMeters: result.totalDistanceMeters,
    estimatedWalkMinutes: Math.max(
      1,
      Math.round(result.totalDistanceMeters / WALKING_METERS_PER_MIN)
    ),
    estimatedDriveMinutes: Math.max(
      1,
      Math.round(result.totalDistanceMeters / DRIVING_METERS_PER_MIN)
    ),
    steps,
    avoidedHazardNames: Array.from(new Set(avoidedHazardNames)),
    cautionNotes,
  };
}

/**
 * Calculates primary + alternate safe routes to a specific shelter using Dijkstra's algorithm.
 */
export function calculateSafeRouteToShelter(
  originPoint: GeoPoint,
  originLabel: string,
  originNodeId: string | undefined,
  shelter: ShelterPlace,
  intersections: RoadIntersection[],
  roads: RoadSegment[],
  places: MapPlace[],
  options: RoutingOptions = {}
): SafeRoutePlan {
  if (!isShelterEligibleForRouting(shelter)) {
    return {
      status: 'shelter_full',
      primaryRoute: null,
      alternateRoute: null,
      targetShelter: shelter,
      explanation: `${shelter.name} is currently full (${shelter.availableBeds} beds available). Safe routing only directs you to open shelters with beds available.`,
    };
  }

  const hazards = places.filter(
    (p): p is RoadHazardPlace => p.category === 'hazards'
  );
  const hazardsById = new Map(hazards.map((h) => [h.id, h]));
  const nodeById = new Map(intersections.map((n) => [n.id, n]));
  const segmentById = new Map(roads.map((r) => [r.id, r]));
  const extraBlocked = new Set(options.extraBlockedRoadIds ?? []);

  const startNode =
    (originNodeId ? nodeById.get(originNodeId) : undefined) ??
    findNearestIntersection(originPoint, intersections);

  const primaryDijkstra = runDijkstra(
    startNode.id,
    shelter.nearestNodeId,
    intersections,
    roads,
    hazardsById,
    extraBlocked
  );

  if (!primaryDijkstra) {
    return {
      status: 'no_safe_route',
      primaryRoute: null,
      alternateRoute: null,
      targetShelter: shelter,
      explanation: `No safe passable route was found to ${shelter.name} from ${originLabel} because confirmed blockages close all connecting sample roads.`,
      recalculatedReason: options.recalculatedReason,
    };
  }

  const primaryRoute = buildComputedRoute(
    `primary-${shelter.id}`,
    'Safest route (Demo)',
    false,
    originLabel,
    shelter,
    primaryDijkstra,
    nodeById,
    segmentById,
    hazardsById,
    extraBlocked,
    roads
  );

  // Compute an alternate route by discouraging segments used by the primary path
  let alternateRoute: ComputedSafeRoute | null = null;
  if (primaryDijkstra.segmentIds.length > 0) {
    const discouraged = new Set(primaryDijkstra.segmentIds);
    const altDijkstra = runDijkstra(
      startNode.id,
      shelter.nearestNodeId,
      intersections,
      roads,
      hazardsById,
      extraBlocked,
      discouraged
    );

    if (altDijkstra) {
      const samePath =
        altDijkstra.segmentIds.length === primaryDijkstra.segmentIds.length &&
        altDijkstra.segmentIds.every(
          (id, idx) => id === primaryDijkstra.segmentIds[idx]
        );

      if (!samePath) {
        alternateRoute = buildComputedRoute(
          `alternate-${shelter.id}`,
          'Alternate safe route (Demo)',
          true,
          originLabel,
          shelter,
          altDijkstra,
          nodeById,
          segmentById,
          hazardsById,
          extraBlocked,
          roads
        );
      }
    }
  }

  return {
    status: 'ok',
    primaryRoute,
    alternateRoute,
    targetShelter: shelter,
    explanation: `Safe demo route calculated to ${shelter.name} (${shelter.availableBeds} beds available).`,
    recalculatedReason: options.recalculatedReason,
  };
}

/**
 * Finds the safest reachable open shelter with available beds from the user's starting point.
 */
export function findBestSafeShelterRoute(
  originPoint: GeoPoint,
  originLabel: string,
  originNodeId: string | undefined,
  intersections: RoadIntersection[],
  roads: RoadSegment[],
  places: MapPlace[],
  options: RoutingOptions = {}
): SafeRoutePlan {
  const openShelters = places.filter(
    (p): p is ShelterPlace =>
      p.category === 'shelters' && isShelterEligibleForRouting(p)
  );

  if (openShelters.length === 0) {
    return {
      status: 'no_open_shelters',
      primaryRoute: null,
      alternateRoute: null,
      targetShelter: null,
      explanation:
        'No open shelters with available beds are listed in the sample directory right now. Check high-ground safe areas or wait for updated shelter availability.',
      recalculatedReason: options.recalculatedReason,
    };
  }

  let bestPlan: SafeRoutePlan | null = null;
  let bestScore = Infinity;

  for (const shelter of openShelters) {
    const plan = calculateSafeRouteToShelter(
      originPoint,
      originLabel,
      originNodeId,
      shelter,
      intersections,
      roads,
      places,
      options
    );

    if (plan.status === 'ok' && plan.primaryRoute) {
      // Favor shorter routes with zero caution segments
      const cautionPenalty = plan.primaryRoute.cautionNotes.length * 600;
      const score = plan.primaryRoute.totalDistanceMeters + cautionPenalty;
      if (score < bestScore) {
        bestScore = score;
        bestPlan = plan;
      }
    }
  }

  if (bestPlan) {
    return bestPlan;
  }

  return {
    status: 'no_safe_route',
    primaryRoute: null,
    alternateRoute: null,
    targetShelter: null,
    explanation:
      'No safe route to any open shelter is available on the sample road network because confirmed road blockages cut off all routes from your starting point.',
    recalculatedReason: options.recalculatedReason,
  };
}

export function formatRouteDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}
