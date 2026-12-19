package com.resq.emergencymap.routing

import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.ComputedSafeRoute
import com.resq.emergencymap.data.GeoCoordinate
import com.resq.emergencymap.data.NavigationProgress
import com.resq.emergencymap.data.RoadIntersection
import com.resq.emergencymap.data.RoadSegment
import com.resq.emergencymap.data.RouteDirectionStep
import com.resq.emergencymap.data.TurnInstructionType
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Pure Phase 3 navigation geometry and spoken direction helper (DEMO / SIMULATED GUIDANCE).
 */
object NavigationEngine {

    private const val WALKING_METERS_PER_MIN = 78.0
    private const val DRIVING_METERS_PER_MIN = 350.0

    /** Normalized schematic units (0f..1f) beyond which a user is considered off-route. */
    const val OFF_ROUTE_THRESHOLD_UNITS = 0.085f

    /** Normalized schematic distance for detecting arrival at destination node. */
    const val ARRIVAL_THRESHOLD_UNITS = 0.032f

    data class SegmentProjection(val distance: Float, val t: Float)

    fun distancePointToSegment(
        p: GeoCoordinate,
        a: GeoCoordinate,
        b: GeoCoordinate,
    ): SegmentProjection {
        val dx = b.schematicX - a.schematicX
        val dy = b.schematicY - a.schematicY
        val lengthSq = dx * dx + dy * dy
        if (lengthSq == 0f) {
            return SegmentProjection(
                distance = hypot(p.schematicX - a.schematicX, p.schematicY - a.schematicY),
                t = 0f,
            )
        }
        val rawT = ((p.schematicX - a.schematicX) * dx + (p.schematicY - a.schematicY) * dy) / lengthSq
        val t = rawT.coerceIn(0f, 1f)
        val projX = a.schematicX + t * dx
        val projY = a.schematicY + t * dy
        return SegmentProjection(
            distance = hypot(p.schematicX - projX, p.schematicY - projY),
            t = t,
        )
    }

    fun evaluatePositionOnRoute(
        position: GeoCoordinate,
        route: ComputedSafeRoute,
        intersections: List<RoadIntersection>,
        roads: List<RoadSegment>,
    ): NavigationProgress {
        val nodeById = intersections.associateBy { it.id }
        val segById = roads.associateBy { it.id }
        val nearestNode = SafeRouter.findNearestIntersection(position, intersections)

        val destNodeId = route.nodeIds.lastOrNull()
        val destNode = destNodeId?.let { nodeById[it] }
        val distToDest = destNode?.let {
            hypot(position.schematicX - it.coordinate.schematicX, position.schematicY - it.coordinate.schematicY)
        } ?: Float.POSITIVE_INFINITY

        if (route.roadSegmentIds.isEmpty() || distToDest <= ARRIVAL_THRESHOLD_UNITS) {
            return NavigationProgress(
                currentStepIndex = max(0, route.steps.size - 1),
                distanceFromRouteUnits = if (distToDest.isFinite()) distToDest else 0f,
                isOffRoute = false,
                nearestNodeId = destNodeId ?: nearestNode.id,
                remainingDistanceMeters = 0,
                remainingWalkMinutes = 0,
                remainingDriveMinutes = 0,
                hasArrived = true,
            )
        }

        var bestSegIdx = 0
        var bestDist = Float.POSITIVE_INFINITY
        var bestT = 0f

        for (i in route.roadSegmentIds.indices) {
            val from = nodeById[route.nodeIds[i]] ?: continue
            val to = nodeById[route.nodeIds[i + 1]] ?: continue
            val proj = distancePointToSegment(position, from.coordinate, to.coordinate)
            if (proj.distance <= bestDist + 0.0001f) {
                bestDist = proj.distance
                bestSegIdx = i
                bestT = proj.t
            }
        }

        var remainingMeters = 0
        for (i in bestSegIdx until route.roadSegmentIds.size) {
            val seg = segById[route.roadSegmentIds[i]] ?: continue
            remainingMeters += if (i == bestSegIdx) {
                (seg.distanceMeters * (1f - bestT)).roundToInt()
            } else {
                seg.distanceMeters
            }
        }

        return NavigationProgress(
            currentStepIndex = bestSegIdx.coerceAtMost(max(0, route.steps.size - 1)),
            distanceFromRouteUnits = bestDist,
            isOffRoute = bestDist > OFF_ROUTE_THRESHOLD_UNITS,
            nearestNodeId = nearestNode.id,
            remainingDistanceMeters = remainingMeters,
            remainingWalkMinutes = if (remainingMeters == 0) 0 else max(1, (remainingMeters / WALKING_METERS_PER_MIN).roundToInt()),
            remainingDriveMinutes = if (remainingMeters == 0) 0 else max(1, (remainingMeters / DRIVING_METERS_PER_MIN).roundToInt()),
            hasArrived = false,
        )
    }

    fun formatKannadaDistance(meters: Int): String {
        val rounded = max(0, meters)
        return if (rounded < 1000) {
            "$rounded ಮೀಟರ್"
        } else {
            val km = String.format("%.1f", rounded / 1000.0)
            "$km ಕಿಲೋಮೀಟರ್"
        }
    }

    fun localizedStepInstruction(
        step: RouteDirectionStep,
        language: AppLanguage,
    ): String {
        if (language != AppLanguage.KN) return step.instruction
        val road = step.roadName.trim()
        return when (step.turn) {
            TurnInstructionType.START -> "$road ಮೂಲಕ ಪ್ರಾರಂಭಿಸಿ."
            TurnInstructionType.LEFT -> "$road ಕಡೆಗೆ ಎಡಕ್ಕೆ ತಿರುಗಿ."
            TurnInstructionType.RIGHT -> "$road ಕಡೆಗೆ ಬಲಕ್ಕೆ ತಿರುಗಿ."
            TurnInstructionType.STRAIGHT -> "$road ನಲ್ಲಿ ನೇರವಾಗಿ ಮುಂದುವರಿಯಿರಿ."
            TurnInstructionType.ARRIVE -> "$road ತಲುಪಿದ್ದೀರಿ (ಪ್ರದರ್ಶನ ಮಾರ್ಗ)."
        }
    }

    fun buildSpokenDirectionText(
        step: RouteDirectionStep,
        reroutePrefix: String? = null,
        language: AppLanguage = AppLanguage.EN,
    ): String {
        if (language == AppLanguage.KN) {
            val parts = mutableListOf<String>()
            if (!reroutePrefix.isNullOrBlank()) {
                parts.add("ಮಾರ್ಗವನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ. ಸುರಕ್ಷಿತ ಪ್ರದರ್ಶನ ರಸ್ತೆ ಅನುಸರಿಸಿ.")
            }
            parts.add(localizedStepInstruction(step, AppLanguage.KN))
            if (step.distanceMeters > 0) {
                parts.add("${formatKannadaDistance(step.distanceMeters)} ಮುಂದುವರಿಯಿರಿ.")
            }
            if (!step.cautionNote.isNullOrBlank()) {
                parts.add("ಎಚ್ಚರಿಕೆ: ಮುಂದೆ ಮಧ್ಯಮ ಅಪಾಯವಿದೆ, ನಿಧಾನವಾಗಿ ಸಾಗಿರಿ.")
            }
            return parts.joinToString(" ")
        }

        val parts = mutableListOf<String>()
        if (!reroutePrefix.isNullOrBlank()) {
            parts.add(reroutePrefix.trim().trimEnd('.') + ".")
        }
        parts.add(step.instruction)
        if (step.distanceMeters > 0) {
            parts.add("Continue for ${SafeRouter.formatDistance(step.distanceMeters)}.")
        }
        if (!step.cautionNote.isNullOrBlank()) {
            parts.add("${step.cautionNote}.")
        }
        return parts.joinToString(" ")
    }

    fun findDemoOffRouteIntersection(
        route: ComputedSafeRoute,
        intersections: List<RoadIntersection>,
        currentStepIndex: Int,
    ): RoadIntersection? {
        val onRoute = route.nodeIds.toSet()
        val anchorId = route.nodeIds[currentStepIndex.coerceIn(0, route.nodeIds.lastIndex)]
        val anchor = intersections.firstOrNull { it.id == anchorId }
        val candidates = intersections.filter { !onRoute.contains(it.id) }
        if (candidates.isEmpty()) return null
        if (anchor == null) return candidates.first()

        val sorted = candidates.sortedBy { node ->
            hypot(
                node.coordinate.schematicX - anchor.coordinate.schematicX,
                node.coordinate.schematicY - anchor.coordinate.schematicY,
            )
        }
        return sorted.firstOrNull { node ->
            hypot(
                node.coordinate.schematicX - anchor.coordinate.schematicX,
                node.coordinate.schematicY - anchor.coordinate.schematicY,
            ) > OFF_ROUTE_THRESHOLD_UNITS
        } ?: sorted.first()
    }

    fun getStepCoordinateOnRoute(
        route: ComputedSafeRoute,
        stepIndex: Int,
        intersections: List<RoadIntersection>,
    ): GeoCoordinate? {
        if (route.nodeIds.isEmpty()) return null
        val nodeId = route.nodeIds[stepIndex.coerceIn(0, route.nodeIds.lastIndex)]
        return intersections.firstOrNull { it.id == nodeId }?.coordinate
    }

    /** Projects real GPS coordinates onto the sample schematic canvas bounds (0.12f..0.88f). */
    fun projectGpsToSchematic(lat: Double, lng: Double): GeoCoordinate {
        val minLat = 15.354
        val maxLat = 15.381
        val minLng = 75.110
        val maxLng = 75.144
        val rawX = ((lng - minLng) / (maxLng - minLng)).toFloat()
        val rawY = (1.0 - (lat - minLat) / (maxLat - minLat)).toFloat()
        return GeoCoordinate(
            lat = lat,
            lng = lng,
            schematicX = rawX.coerceIn(0.12f, 0.88f),
            schematicY = rawY.coerceIn(0.12f, 0.88f),
        )
    }

    data class InterpolatedNavigationPoint(
        val coordinate: GeoCoordinate,
        val headingDegrees: Float,
        val currentStepIndex: Int,
        val distanceTraveledMeters: Int,
        val distanceToNextTurnMeters: Int,
        val remainingDistanceMeters: Int,
        val remainingWalkMinutes: Int,
        val remainingDriveMinutes: Int,
        val hasArrived: Boolean,
    )

    fun calculateHeadingDegrees(from: GeoCoordinate, to: GeoCoordinate): Float {
        val dx = (to.schematicX - from.schematicX).toDouble()
        val dy = (to.schematicY - from.schematicY).toDouble()
        if (hypot(dx, dy) < 1e-6) return 0f
        val rad = kotlin.math.atan2(dx, -dy)
        val deg = Math.toDegrees(rad)
        return (((deg % 360.0) + 360.0) % 360.0).toFloat()
    }

    fun interpolateAlongRoute(
        route: ComputedSafeRoute,
        distanceTraveledMeters: Int,
        intersections: List<RoadIntersection>,
        roads: List<RoadSegment>,
    ): InterpolatedNavigationPoint {
        val nodeById = intersections.associateBy { it.id }
        val segById = roads.associateBy { it.id }
        val totalMeters = max(0, route.totalDistanceMeters)
        val clamped = distanceTraveledMeters.coerceIn(0, totalMeters)

        if (route.roadSegmentIds.isEmpty() || clamped >= totalMeters) {
            val dest = route.nodeIds.lastOrNull()?.let { nodeById[it]?.coordinate }
                ?: route.destinationShelter.coordinate
            val prev = if (route.nodeIds.size >= 2) {
                nodeById[route.nodeIds[route.nodeIds.lastIndex - 1]]?.coordinate ?: dest
            } else {
                dest
            }
            return InterpolatedNavigationPoint(
                coordinate = dest,
                headingDegrees = calculateHeadingDegrees(prev, dest),
                currentStepIndex = max(0, route.steps.size - 1),
                distanceTraveledMeters = totalMeters,
                distanceToNextTurnMeters = 0,
                remainingDistanceMeters = 0,
                remainingWalkMinutes = 0,
                remainingDriveMinutes = 0,
                hasArrived = true,
            )
        }

        var accumulated = 0
        for (i in route.roadSegmentIds.indices) {
            val seg = segById[route.roadSegmentIds[i]] ?: continue
            val from = nodeById[route.nodeIds[i]]?.coordinate ?: continue
            val to = nodeById[route.nodeIds[i + 1]]?.coordinate ?: continue
            val segLen = max(1, seg.distanceMeters)
            if (clamped <= accumulated + segLen || i == route.roadSegmentIds.lastIndex) {
                val intoSeg = (clamped - accumulated).coerceIn(0, segLen)
                val t = intoSeg.toFloat() / segLen.toFloat()
                val coord = GeoCoordinate(
                    lat = from.lat + (to.lat - from.lat) * t,
                    lng = from.lng + (to.lng - from.lng) * t,
                    schematicX = from.schematicX + (to.schematicX - from.schematicX) * t,
                    schematicY = from.schematicY + (to.schematicY - from.schematicY) * t,
                )
                val remaining = max(0, totalMeters - clamped)
                return InterpolatedNavigationPoint(
                    coordinate = coord,
                    headingDegrees = calculateHeadingDegrees(from, to),
                    currentStepIndex = i.coerceAtMost(max(0, route.steps.size - 1)),
                    distanceTraveledMeters = clamped,
                    distanceToNextTurnMeters = max(0, segLen - intoSeg),
                    remainingDistanceMeters = remaining,
                    remainingWalkMinutes = if (remaining == 0) 0 else max(1, (remaining / WALKING_METERS_PER_MIN).roundToInt()),
                    remainingDriveMinutes = if (remaining == 0) 0 else max(1, (remaining / DRIVING_METERS_PER_MIN).roundToInt()),
                    hasArrived = false,
                )
            }
            accumulated += segLen
        }

        val start = route.nodeIds.firstOrNull()?.let { nodeById[it]?.coordinate }
            ?: route.destinationShelter.coordinate
        return InterpolatedNavigationPoint(
            coordinate = start,
            headingDegrees = 0f,
            currentStepIndex = 0,
            distanceTraveledMeters = 0,
            distanceToNextTurnMeters = route.steps.firstOrNull()?.distanceMeters ?: 0,
            remainingDistanceMeters = totalMeters,
            remainingWalkMinutes = route.estimatedWalkMinutes,
            remainingDriveMinutes = route.estimatedDriveMinutes,
            hasArrived = false,
        )
    }
}
