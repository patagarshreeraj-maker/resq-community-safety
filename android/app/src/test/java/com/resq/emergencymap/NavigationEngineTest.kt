package com.resq.emergencymap

import com.resq.emergencymap.data.AppLanguage
import com.resq.emergencymap.data.RouteDirectionStep
import com.resq.emergencymap.data.RoutePlanStatus
import com.resq.emergencymap.data.SampleMapRepository
import com.resq.emergencymap.data.ShelterPlace
import com.resq.emergencymap.data.TurnInstructionType
import com.resq.emergencymap.routing.NavigationEngine
import com.resq.emergencymap.routing.SafeRouter
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class NavigationEngineTest {

    private val centralBus = SampleMapRepository.intersections.first { it.id == "n-central-bus" }
    private val westShelter = SampleMapRepository.places
        .filterIsInstance<ShelterPlace>()
        .first { it.id == "shelter-west-college" }

    @Test
    fun tracksOnRouteProgressAndArrival() {
        val plan = SafeRouter.calculateSafeRouteToShelter(
            originCoordinate = centralBus.coordinate,
            originLabel = centralBus.name,
            originNodeId = centralBus.id,
            shelter = westShelter,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = SampleMapRepository.places,
        )
        val route = requireNotNull(plan.primaryRoute)

        val atStart = NavigationEngine.evaluatePositionOnRoute(
            position = centralBus.coordinate,
            route = route,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
        )
        assertFalse(atStart.isOffRoute)
        assertFalse(atStart.hasArrived)
        assertEquals(0, atStart.currentStepIndex)
        assertEquals(route.totalDistanceMeters, atStart.remainingDistanceMeters)

        val midCoord = requireNotNull(
            NavigationEngine.getStepCoordinateOnRoute(
                route = route,
                stepIndex = 1,
                intersections = SampleMapRepository.intersections,
            )
        )
        val atMid = NavigationEngine.evaluatePositionOnRoute(
            position = midCoord,
            route = route,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
        )
        assertFalse(atMid.isOffRoute)
        assertEquals(1, atMid.currentStepIndex)

        val destCoord = requireNotNull(
            NavigationEngine.getStepCoordinateOnRoute(
                route = route,
                stepIndex = route.nodeIds.lastIndex,
                intersections = SampleMapRepository.intersections,
            )
        )
        val atDest = NavigationEngine.evaluatePositionOnRoute(
            position = destCoord,
            route = route,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
        )
        assertFalse(atDest.isOffRoute)
        assertTrue(atDest.hasArrived)
        assertEquals(0, atDest.remainingDistanceMeters)
    }

    @Test
    fun detectsOffRouteMovementAndReroutesSafely() {
        val plan = SafeRouter.calculateSafeRouteToShelter(
            originCoordinate = centralBus.coordinate,
            originLabel = centralBus.name,
            originNodeId = centralBus.id,
            shelter = westShelter,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = SampleMapRepository.places,
        )
        val route = requireNotNull(plan.primaryRoute)

        val offRouteNode = NavigationEngine.findDemoOffRouteIntersection(
            route = route,
            intersections = SampleMapRepository.intersections,
            currentStepIndex = 1,
        )
        assertNotNull(offRouteNode)

        val progress = NavigationEngine.evaluatePositionOnRoute(
            position = offRouteNode!!.coordinate,
            route = route,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
        )
        assertTrue(progress.isOffRoute)
        assertEquals(offRouteNode.id, progress.nearestNodeId)

        val rerouted = SafeRouter.calculateSafeRouteToShelter(
            originCoordinate = offRouteNode.coordinate,
            originLabel = offRouteNode.name,
            originNodeId = offRouteNode.id,
            shelter = westShelter,
            intersections = SampleMapRepository.intersections,
            roads = SampleMapRepository.roadSegments,
            places = SampleMapRepository.places,
            recalculatedReason = "Off-route reroute",
        )
        assertEquals(RoutePlanStatus.OK, rerouted.status)
        assertEquals(offRouteNode.id, rerouted.primaryRoute?.originNodeId)
    }

    @Test
    fun spokenTextMatchesVisibleInstructionAndReroutePrefix() {
        val spoken = NavigationEngine.buildSpokenDirectionText(
            step = RouteDirectionStep(
                id = "step-1",
                turn = TurnInstructionType.LEFT,
                instruction = "Turn left onto 4th Cross Rd toward Bypass Ave & 4th Cross.",
                roadName = "4th Cross Rd",
                distanceMeters = 520,
                cautionNote = "Caution: Water rising",
            ),
            reroutePrefix = "Rerouting around confirmed blockage",
        )
        assertTrue(spoken.contains("Rerouting around confirmed blockage."))
        assertTrue(spoken.contains("Turn left onto 4th Cross Rd"))
        assertTrue(spoken.contains("520 m"))
        assertTrue(spoken.contains("Caution: Water rising"))
    }

    @Test
    fun kannadaSpokenAndVisibleStepInstructionsUseKannadaTextAndDistance() {
        val step = RouteDirectionStep(
            id = "step-kn-1",
            turn = TurnInstructionType.RIGHT,
            instruction = "Turn right onto North Main Rd.",
            roadName = "North Main Rd",
            distanceMeters = 1200,
            cautionNote = "Caution: Water rising",
        )

        val visibleKn = NavigationEngine.localizedStepInstruction(step, AppLanguage.KN)
        assertTrue(visibleKn.contains("North Main Rd"))
        assertTrue(visibleKn.contains("ಬಲಕ್ಕೆ ತಿರುಗಿ"))

        val spokenKn = NavigationEngine.buildSpokenDirectionText(
            step = step,
            reroutePrefix = "Rerouted",
            language = AppLanguage.KN,
        )
        assertTrue(spokenKn.contains("ಮಾರ್ಗವನ್ನು ನವೀಕರಿಸಲಾಗಿದೆ"))
        assertTrue(spokenKn.contains("ಬಲಕ್ಕೆ ತಿರುಗಿ"))
        assertTrue(spokenKn.contains("1.2 ಕಿಲೋಮೀಟರ್"))
        assertTrue(spokenKn.contains("ಎಚ್ಚರಿಕೆ"))
    }
}
