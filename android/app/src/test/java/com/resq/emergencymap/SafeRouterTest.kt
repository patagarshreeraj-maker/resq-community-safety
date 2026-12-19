package com.resq.emergencymap

import com.resq.emergencymap.data.RoutePlanStatus
import com.resq.emergencymap.data.SampleMapRepository
import com.resq.emergencymap.data.ShelterPlace
import com.resq.emergencymap.data.ShelterStatus
import com.resq.emergencymap.routing.SafeRouter
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SafeRouterTest {

    private val originNode = SampleMapRepository.intersections.first { it.id == "n-central-bus" }

    @Test
    fun refusesToRouteToFullShelter() {
        val fullShelter = SampleMapRepository.places
            .filterIsInstance<ShelterPlace>()
            .first { it.status == ShelterStatus.FULL }

        val plan = SafeRouter.calculateSafeRouteToShelter(
            originCoordinate = originNode.coordinate,
            originLabel = originNode.name,
            originNodeId = originNode.id,
            shelter = fullShelter,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = SampleMapRepository.places,
        )

        assertEquals(RoutePlanStatus.SHELTER_FULL, plan.status)
        assertNull(plan.primaryRoute)
        assertTrue(plan.explanation.contains("full", ignoreCase = true))
    }

    @Test
    fun excludesConfirmedHighSeverityBlockagesAndProvidesAlternateRoute() {
        val westShelter = SampleMapRepository.places
            .filterIsInstance<ShelterPlace>()
            .first { it.id == "shelter-west-college" }

        val plan = SafeRouter.calculateSafeRouteToShelter(
            originCoordinate = originNode.coordinate,
            originLabel = originNode.name,
            originNodeId = originNode.id,
            shelter = westShelter,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = SampleMapRepository.places,
        )

        assertEquals(RoutePlanStatus.OK, plan.status)
        val primary = requireNotNull(plan.primaryRoute)
        assertFalse(primary.roadSegmentIds.contains("r-market-west"))
        assertFalse(primary.roadSegmentIds.contains("r-bypass-3"))
        assertTrue(primary.steps.isNotEmpty())
        assertTrue(primary.totalDistanceMeters > 0)

        val alternate = plan.alternateRoute
        assertNotNull(alternate)
        assertNotEquals(primary.roadSegmentIds, alternate!!.roadSegmentIds)
        assertFalse(alternate.roadSegmentIds.contains("r-market-west"))
        assertFalse(alternate.roadSegmentIds.contains("r-bypass-3"))
    }

    @Test
    fun recalculatesWhenConfirmedBlockageHitsCurrentRoute() {
        val northShelter = SampleMapRepository.places
            .filterIsInstance<ShelterPlace>()
            .first { it.id == "shelter-north-relief" }

        val initial = SafeRouter.calculateSafeRouteToShelter(
            originCoordinate = originNode.coordinate,
            originLabel = originNode.name,
            originNodeId = originNode.id,
            shelter = northShelter,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = SampleMapRepository.places,
        )
        val initialPrimary = requireNotNull(initial.primaryRoute)
        val blockedSegmentId = initialPrimary.roadSegmentIds[initialPrimary.roadSegmentIds.size / 2]

        val rerouted = SafeRouter.calculateSafeRouteToShelter(
            originCoordinate = originNode.coordinate,
            originLabel = originNode.name,
            originNodeId = originNode.id,
            shelter = northShelter,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = SampleMapRepository.places,
            extraBlockedRoadIds = setOf(blockedSegmentId),
            recalculatedReason = "Route recalculated after blockage",
        )

        assertEquals(RoutePlanStatus.OK, rerouted.status)
        assertFalse(requireNotNull(rerouted.primaryRoute).roadSegmentIds.contains(blockedSegmentId))
        assertEquals("Route recalculated after blockage", rerouted.recalculatedReason)
    }

    @Test
    fun returnsNoSafeRouteWhenAllOriginExitsBlocked() {
        val plan = SafeRouter.findBestSafeShelterRoute(
            originCoordinate = originNode.coordinate,
            originLabel = originNode.name,
            originNodeId = originNode.id,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = SampleMapRepository.places,
            extraBlockedRoadIds = setOf("r-main-3", "r-canal-west", "r-canal-east"),
        )

        assertEquals(RoutePlanStatus.NO_SAFE_ROUTE, plan.status)
        assertNull(plan.primaryRoute)
        assertTrue(plan.explanation.contains("No safe route", ignoreCase = true))
    }

    @Test
    fun returnsNoOpenSheltersWhenEveryShelterIsFull() {
        val allFullPlaces = SampleMapRepository.places.map { place ->
            if (place is ShelterPlace) {
                place.copy(status = ShelterStatus.FULL, availableBeds = 0)
            } else {
                place
            }
        }

        val plan = SafeRouter.findBestSafeShelterRoute(
            originCoordinate = originNode.coordinate,
            originLabel = originNode.name,
            originNodeId = originNode.id,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = allFullPlaces,
        )

        assertEquals(RoutePlanStatus.NO_OPEN_SHELTERS, plan.status)
        assertNull(plan.primaryRoute)
    }
}
