package com.resq.emergencymap

import com.resq.emergencymap.data.MapDisplayType
import com.resq.emergencymap.data.PlaceCategory
import com.resq.emergencymap.data.SampleMapRepository
import com.resq.emergencymap.data.ViewMode
import com.resq.emergencymap.ui.EmergencyMapViewModel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test

class EmergencyMapViewModelTest {

    @Test
    fun filtersToggleCategoriesCorrectly() {
        val vm = EmergencyMapViewModel()
        assertEquals(SampleMapRepository.places.size, vm.uiState.value.filteredPlaces.size)

        vm.toggleCategory(PlaceCategory.HAZARDS)
        vm.toggleCategory(PlaceCategory.SAFE_AREAS)
        val filtered = vm.uiState.value.filteredPlaces
        assertTrue(filtered.isNotEmpty())
        assertTrue(filtered.all { it.category == PlaceCategory.SHELTERS })
    }

    @Test
    fun searchMatchesSamplePlaceNameAndSupplies() {
        val vm = EmergencyMapViewModel()
        vm.updateSearch("North Relief")
        assertEquals(1, vm.uiState.value.filteredPlaces.size)
        assertEquals("shelter-north-relief", vm.uiState.value.filteredPlaces.first().id)

        vm.updateSearch("infant formula")
        assertEquals(1, vm.uiState.value.filteredPlaces.size)
        assertEquals("shelter-east-hall", vm.uiState.value.filteredPlaces.first().id)
    }

    @Test
    fun deniedLocationOffersManualStartingLocationFallback() {
        val vm = EmergencyMapViewModel()
        assertFalse(vm.uiState.value.showManualLocationDialog)

        vm.onLocationPermissionDenied()
        assertTrue(vm.uiState.value.showManualLocationDialog)

        val option = SampleMapRepository.manualStartOptions.first()
        vm.selectManualIntersection(option)
        assertFalse(vm.uiState.value.showManualLocationDialog)
        assertNotNull(vm.uiState.value.startingLocation)
        assertEquals(option.name, vm.uiState.value.startingLocation?.label)
        assertEquals(ViewMode.MAP, vm.uiState.value.viewMode)
    }

    @Test
    fun mapControlsClampZoomAndToggleDisplayModeAndCompass() {
        val vm = EmergencyMapViewModel()
        vm.adjustZoom(5f)
        assertEquals(2.0f, vm.uiState.value.zoom, 0.001f)

        vm.adjustZoom(-5f)
        assertEquals(0.85f, vm.uiState.value.zoom, 0.001f)

        vm.toggleMapDisplayType()
        assertEquals(MapDisplayType.SATELLITE, vm.uiState.value.mapDisplayType)

        vm.toggleCompassNorth()
        assertEquals(25f, vm.uiState.value.bearingDegrees, 0.001f)

        vm.recenter()
        assertEquals(1f, vm.uiState.value.zoom, 0.001f)
        assertEquals(0f, vm.uiState.value.bearingDegrees, 0.001f)
    }
}
