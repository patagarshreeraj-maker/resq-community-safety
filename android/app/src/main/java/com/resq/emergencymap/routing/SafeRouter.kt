package com.resq.emergencymap.routing

import com.resq.emergencymap.data.ComputedSafeRoute
import com.resq.emergencymap.data.EmergencyPlace
import com.resq.emergencymap.data.GeoCoordinate
import com.resq.emergencymap.data.HazardConfirmation
import com.resq.emergencymap.data.HazardSeverity
import com.resq.emergencymap.data.RoadHazardPlace
import com.resq.emergencymap.data.RoadIntersection
import com.resq.emergencymap.data.RoadSegment
import com.resq.emergencymap.data.RouteDirectionStep
import com.resq.emergencymap.data.RoutePlanStatus
import com.resq.emergencymap.data.SafeRoutePlan
import com.resq.emergencymap.data.ShelterPlace
import com.resq.emergencymap.data.ShelterStatus
import com.resq.emergencymap.data.TurnInstructionType
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Phase 2 — Hazard-aware Dijkstra safe routing over the sample road network (DEMO ROUTING).
 *
 * Rules:
 * - Only routes to open shelters with availableBeds > 0.
 * - Strictly excludes confirmed high-severity hazards and dynamically confirmed road blockages.
 * - Strongly avoids unconfirmed high-severity hazards and penalizes medium/low hazards.
 * - Computes a distinct alternate safe route when available.
 */
object SafeRouter {

    private const val WALKING_METERS_PER_MIN = 78.0
    private const val DRIVING_METERS_PER_MIN = 350.0
    private const val ALTERNATE_EDGE_PENALTY = 2200.0

    data class SegmentSafety(
        val passable: Boolean,
        val penaltyMeters: Double,
        val hazard: RoadHazardPlace? = null,
        val blockedLabel: String? = null,
    )

    private data class Edge(
        val toNodeId: String,
        val segment: RoadSegment,
        val cost: Double,
    )

    private data class DijkstraResult(
        val nodeIds: List<String>,
        val segmentIds: List<String>,
        val totalDistanceMeters: Int,
        val weightedCost: Double,
    )

    fun isShelterEligible(shelter: ShelterPlace): Boolean =
        shelter.status == ShelterStatus.OPEN && shelter.availableBeds > 0

    fun findNearestIntersection(
        coordinate: GeoCoordinate,
        intersections: List<RoadIntersection>,
    ): RoadIntersection {
        return intersections.minBy { node ->
            hypot(
                (coordinate.lat - node.coordinate.lat),
                (coordinate.lng - node.coordinate.lng),
            )
        }
    }

    fun evaluateSegmentSafety(
        segment: RoadSegment,
        hazardsById: Map<String, RoadHazardPlace>,
        extraBlockedRoadIds: Set<String>,
    ): SegmentSafety {
        if (extraBlockedRoadIds.contains(segment.id)) {
            return SegmentSafety(
                passable = false,
                penaltyMeters = Double.POSITIVE_INFINITY,
                blockedLabel = "${segment.name} (Confirmed blockage)",
            )
        }

        val hazard = segment.hazardId?.let { hazardsById[it] }
            ?: return SegmentSafety(passable = true, penaltyMeters = 0.0)

        if (hazard.confirmation == HazardConfirmation.CONFIRMED &&
            hazard.severity == HazardSeverity.HIGH
        ) {
            return SegmentSafety(
                passable = false,
                penaltyMeters = Double.POSITIVE_INFINITY,
                hazard = hazard,
                blockedLabel = "${hazard.name} (${hazard.hazardType})",
            )
        }

        val penalty = when (hazard.severity) {
            HazardSeverity.HIGH -> 4500.0
            HazardSeverity.MEDIUM ->
                if (hazard.confirmation == HazardConfirmation.CONFIRMED) 1800.0 else 750.0
            HazardSeverity.LOW ->
                if (hazard.confirmation == HazardConfirmation.CONFIRMED) 500.0 else 220.0
        }

        return SegmentSafety(
            passable = true,
            penaltyMeters = penalty,
            hazard = hazard,
        )
    }

    fun calculateSafeRouteToShelter(
        originCoordinate: GeoCoordinate,
        originLabel: String,
        originNodeId: String?,
        shelter: ShelterPlace,
        intersections: List<RoadIntersection>,
        roads: List<RoadSegment>,
        places: List<EmergencyPlace>,
        extraBlockedRoadIds: Set<String> = emptySet(),
        recalculatedReason: String? = null,
    ): SafeRoutePlan {
        if (!isShelterEligible(shelter)) {
            return SafeRoutePlan(
                status = RoutePlanStatus.SHELTER_FULL,
                primaryRoute = null,
                alternateRoute = null,
                targetShelter = shelter,
                explanation = "${shelter.name} is currently full (${shelter.availableBeds} beds available). Safe routing only directs you to open shelters with beds available.",
                recalculatedReason = recalculatedReason,
            )
        }

        val hazardsById = places.filterIsInstance<RoadHazardPlace>().associateBy { it.id }
        val nodeById = intersections.associateBy { it.id }
        val segmentById = roads.associateBy { it.id }

        val startNode = originNodeId?.let { nodeById[it] }
            ?: findNearestIntersection(originCoordinate, intersections)

        val primaryResult = runDijkstra(
            startNodeId = startNode.id,
            goalNodeId = shelter.nearestNodeId,
            intersections = intersections,
            roads = roads,
            hazardsById = hazardsById,
            extraBlockedRoadIds = extraBlockedRoadIds,
        ) ?: return SafeRoutePlan(
            status = RoutePlanStatus.NO_SAFE_ROUTE,
            primaryRoute = null,
            alternateRoute = null,
            targetShelter = shelter,
            explanation = "No safe passable route was found to ${shelter.name} from $originLabel because confirmed blockages close all connecting sample roads.",
            recalculatedReason = recalculatedReason,
        )

        val primaryRoute = buildComputedRoute(
            id = "primary-${shelter.id}",
            label = "Safest route (Demo)",
            isAlternate = false,
            originLabel = originLabel,
            shelter = shelter,
            result = primaryResult,
            nodeById = nodeById,
            segmentById = segmentById,
            hazardsById = hazardsById,
            extraBlockedRoadIds = extraBlockedRoadIds,
            roads = roads,
        )

        var alternateRoute: ComputedSafeRoute? = null
        if (primaryResult.segmentIds.isNotEmpty()) {
            val altResult = runDijkstra(
                startNodeId = startNode.id,
                goalNodeId = shelter.nearestNodeId,
                intersections = intersections,
                roads = roads,
                hazardsById = hazardsById,
                extraBlockedRoadIds = extraBlockedRoadIds,
                discouragedSegmentIds = primaryResult.segmentIds.toSet(),
            )
            if (altResult != null && altResult.segmentIds != primaryResult.segmentIds) {
                alternateRoute = buildComputedRoute(
                    id = "alternate-${shelter.id}",
                    label = "Alternate safe route (Demo)",
                    isAlternate = true,
                    originLabel = originLabel,
                    shelter = shelter,
                    result = altResult,
                    nodeById = nodeById,
                    segmentById = segmentById,
                    hazardsById = hazardsById,
                    extraBlockedRoadIds = extraBlockedRoadIds,
                    roads = roads,
                )
            }
        }

        return SafeRoutePlan(
            status = RoutePlanStatus.OK,
            primaryRoute = primaryRoute,
            alternateRoute = alternateRoute,
            targetShelter = shelter,
            explanation = "Safe demo route calculated to ${shelter.name} (${shelter.availableBeds} beds available).",
            recalculatedReason = recalculatedReason,
        )
    }

    fun findBestSafeShelterRoute(
        originCoordinate: GeoCoordinate,
        originLabel: String,
        originNodeId: String?,
        intersections: List<RoadIntersection>,
        roads: List<RoadSegment>,
        places: List<EmergencyPlace>,
        extraBlockedRoadIds: Set<String> = emptySet(),
        recalculatedReason: String? = null,
    ): SafeRoutePlan {
        val openShelters = places
            .filterIsInstance<ShelterPlace>()
            .filter { isShelterEligible(it) }

        if (openShelters.isEmpty()) {
            return SafeRoutePlan(
                status = RoutePlanStatus.NO_OPEN_SHELTERS,
                primaryRoute = null,
                alternateRoute = null,
                targetShelter = null,
                explanation = "No open shelters with available beds are listed in the sample directory right now. Check high-ground safe areas or wait for updated shelter availability.",
                recalculatedReason = recalculatedReason,
            )
        }

        var bestPlan: SafeRoutePlan? = null
        var bestScore = Double.POSITIVE_INFINITY

        for (shelter in openShelters) {
            val plan = calculateSafeRouteToShelter(
                originCoordinate = originCoordinate,
                originLabel = originLabel,
                originNodeId = originNodeId,
                shelter = shelter,
                intersections = intersections,
                roads = roads,
                places = places,
                extraBlockedRoadIds = extraBlockedRoadIds,
                recalculatedReason = recalculatedReason,
            )
            val primary = plan.primaryRoute
            if (plan.status == RoutePlanStatus.OK && primary != null) {
                val score = primary.totalDistanceMeters + primary.cautionNotes.size * 600.0
                if (score < bestScore) {
                    bestScore = score
                    bestPlan = plan
                }
            }
        }

        return bestPlan ?: SafeRoutePlan(
            status = RoutePlanStatus.NO_SAFE_ROUTE,
            primaryRoute = null,
            alternateRoute = null,
            targetShelter = null,
            explanation = "No safe route to any open shelter is available on the sample road network because confirmed road blockages cut off all routes from your starting point.",
            recalculatedReason = recalculatedReason,
        )
    }

    fun formatDistance(meters: Int): String =
        if (meters < 1000) "$meters m" else String.format("%.1f km", meters / 1000.0)

    private fun runDijkstra(
        startNodeId: String,
        goalNodeId: String,
        intersections: List<RoadIntersection>,
        roads: List<RoadSegment>,
        hazardsById: Map<String, RoadHazardPlace>,
        extraBlockedRoadIds: Set<String>,
        discouragedSegmentIds: Set<String> = emptySet(),
    ): DijkstraResult? {
        val adjacency = HashMap<String, MutableList<Edge>>(intersections.size)
        for (node in intersections) {
            adjacency[node.id] = mutableListOf()
        }

        for (segment in roads) {
            val safety = evaluateSegmentSafety(segment, hazardsById, extraBlockedRoadIds)
            if (!safety.passable) continue
            val altPenalty = if (discouragedSegmentIds.contains(segment.id)) ALTERNATE_EDGE_PENALTY else 0.0
            val cost = segment.distanceMeters + safety.penaltyMeters + altPenalty

            adjacency[segment.fromNodeId]?.add(Edge(segment.toNodeId, segment, cost))
            adjacency[segment.toNodeId]?.add(Edge(segment.fromNodeId, segment, cost))
        }

        val dist = HashMap<String, Double>(intersections.size)
        val prevNode = HashMap<String, String>()
        val prevSegment = HashMap<String, RoadSegment>()
        val unvisited = intersections.mapTo(HashSet()) { it.id }

        for (node in intersections) {
            dist[node.id] = Double.POSITIVE_INFINITY
        }
        dist[startNodeId] = 0.0

        while (unvisited.isNotEmpty()) {
            var current: String? = null
            var lowest = Double.POSITIVE_INFINITY
            for (candidate in unvisited) {
                val d = dist[candidate] ?: Double.POSITIVE_INFINITY
                if (d < lowest) {
                    lowest = d
                    current = candidate
                }
            }

            if (current == null || lowest.isInfinite()) break
            if (current == goalNodeId) break

            unvisited.remove(current)

            for (edge in adjacency[current].orEmpty()) {
                if (!unvisited.contains(edge.toNodeId)) continue
                val alt = lowest + edge.cost
                if (alt < (dist[edge.toNodeId] ?: Double.POSITIVE_INFINITY)) {
                    dist[edge.toNodeId] = alt
                    prevNode[edge.toNodeId] = current
                    prevSegment[edge.toNodeId] = edge.segment
                }
            }
        }

        val goalCost = dist[goalNodeId] ?: Double.POSITIVE_INFINITY
        if (goalCost.isInfinite()) return null

        val nodeIds = ArrayList<String>()
        val segmentIds = ArrayList<String>()
        var totalMeters = 0

        var cursor: String? = goalNodeId
        while (cursor != null) {
            nodeIds.add(0, cursor)
            if (cursor == startNodeId) break
            val seg = prevSegment[cursor] ?: return null
            segmentIds.add(0, seg.id)
            totalMeters += seg.distanceMeters
            cursor = prevNode[cursor]
        }

        if (nodeIds.firstOrNull() != startNodeId) return null

        return DijkstraResult(
            nodeIds = nodeIds,
            segmentIds = segmentIds,
            totalDistanceMeters = totalMeters,
            weightedCost = goalCost,
        )
    }

    private fun buildComputedRoute(
        id: String,
        label: String,
        isAlternate: Boolean,
        originLabel: String,
        shelter: ShelterPlace,
        result: DijkstraResult,
        nodeById: Map<String, RoadIntersection>,
        segmentById: Map<String, RoadSegment>,
        hazardsById: Map<String, RoadHazardPlace>,
        extraBlockedRoadIds: Set<String>,
        roads: List<RoadSegment>,
    ): ComputedSafeRoute {
        val steps = mutableListOf<RouteDirectionStep>()
        val cautionNotes = mutableListOf<String>()

        if (result.segmentIds.isEmpty()) {
            steps.add(
                RouteDirectionStep(
                    id = "step-arrive-immediate",
                    turn = TurnInstructionType.ARRIVE,
                    instruction = "You are right next to ${shelter.name} (${shelter.availableBeds} beds available).",
                    roadName = shelter.address,
                    distanceMeters = 0,
                )
            )
        } else {
            for (i in result.segmentIds.indices) {
                val seg = segmentById.getValue(result.segmentIds[i])
                val fromNode = nodeById.getValue(result.nodeIds[i])
                val toNode = nodeById.getValue(result.nodeIds[i + 1])
                val hazard = seg.hazardId?.let { hazardsById[it] }

                val cautionNote = hazard?.let {
                    cautionNotes.add("${seg.name}: ${it.hazardType}")
                    val conf = if (it.confirmation == HazardConfirmation.CONFIRMED) "confirmed" else "unconfirmed"
                    "Caution: ${it.hazardType} ($conf, ${it.severity.name.lowercase()} severity)"
                }

                if (i == 0) {
                    val dir = cardinalDirection(fromNode.coordinate, toNode.coordinate)
                    steps.add(
                        RouteDirectionStep(
                            id = "step-$i",
                            turn = TurnInstructionType.START,
                            instruction = "From $originLabel, head $dir on ${seg.name} toward ${toNode.name}.",
                            roadName = seg.name,
                            distanceMeters = seg.distanceMeters,
                            cautionNote = cautionNote,
                        )
                    )
                } else {
                    val prevNode = nodeById.getValue(result.nodeIds[i - 1])
                    val turn = determineTurn(prevNode.coordinate, fromNode.coordinate, toNode.coordinate)
                    val verb = when (turn) {
                        TurnInstructionType.LEFT -> "Turn left onto"
                        TurnInstructionType.RIGHT -> "Turn right onto"
                        else -> "Continue straight on"
                    }
                    steps.add(
                        RouteDirectionStep(
                            id = "step-$i",
                            turn = turn,
                            instruction = "$verb ${seg.name} toward ${toNode.name}.",
                            roadName = seg.name,
                            distanceMeters = seg.distanceMeters,
                            cautionNote = cautionNote,
                        )
                    )
                }
            }

            steps.add(
                RouteDirectionStep(
                    id = "step-arrive",
                    turn = TurnInstructionType.ARRIVE,
                    instruction = "Arrive at ${shelter.name} (${shelter.availableBeds} of ${shelter.totalBeds} beds available).",
                    roadName = shelter.address,
                    distanceMeters = 0,
                )
            )
        }

        val avoided = roads.mapNotNull { road ->
            val safety = evaluateSegmentSafety(road, hazardsById, extraBlockedRoadIds)
            if (!safety.passable) safety.blockedLabel else null
        }.distinct()

        return ComputedSafeRoute(
            id = id,
            label = label,
            isAlternate = isAlternate,
            originNodeId = result.nodeIds.first(),
            originLabel = originLabel,
            destinationShelter = shelter,
            nodeIds = result.nodeIds,
            roadSegmentIds = result.segmentIds,
            totalDistanceMeters = result.totalDistanceMeters,
            estimatedWalkMinutes = max(1, (result.totalDistanceMeters / WALKING_METERS_PER_MIN).roundToInt()),
            estimatedDriveMinutes = max(1, (result.totalDistanceMeters / DRIVING_METERS_PER_MIN).roundToInt()),
            steps = steps,
            avoidedHazardNames = avoided,
            cautionNotes = cautionNotes,
        )
    }

    private fun cardinalDirection(from: GeoCoordinate, to: GeoCoordinate): String {
        val dx = to.schematicX - from.schematicX
        val dy = to.schematicY - from.schematicY
        return if (abs(dx) >= abs(dy)) {
            if (dx >= 0f) "east" else "west"
        } else {
            if (dy >= 0f) "south" else "north"
        }
    }

    private fun determineTurn(
        a: GeoCoordinate,
        b: GeoCoordinate,
        c: GeoCoordinate,
    ): TurnInstructionType {
        val v1x = b.schematicX - a.schematicX
        val v1y = b.schematicY - a.schematicY
        val v2x = c.schematicX - b.schematicX
        val v2y = c.schematicY - b.schematicY
        val cross = v1x * v2y - v1y * v2x
        val dot = v1x * v2x + v1y * v2y
        if (abs(cross) < 0.0015f && dot > 0f) return TurnInstructionType.STRAIGHT
        return if (cross > 0f) TurnInstructionType.RIGHT else TurnInstructionType.LEFT
    }
}
