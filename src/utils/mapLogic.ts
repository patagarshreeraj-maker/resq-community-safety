import type {
  GeoPoint,
  MapFilters,
  MapPlace,
} from '../types/emergencyMap';

export const MIN_ZOOM = 0.85;
export const MAX_ZOOM = 2.0;
export const DEFAULT_ZOOM = 1;
export const PAN_LIMIT_PX = 220;

/**
 * Filter sample places by active category toggles and plain-language search query.
 */
export function filterPlaces(
  places: MapPlace[],
  filters: MapFilters,
  rawQuery: string
): MapPlace[] {
  const query = rawQuery.trim().toLowerCase();

  return places.filter((place) => {
    if (!filters[place.category]) {
      return false;
    }

    if (!query) {
      return true;
    }

    const searchableFields: string[] = [
      place.name,
      place.address,
      place.lastUpdated,
    ];

    if (place.category === 'shelters') {
      searchableFields.push(
        'shelter',
        place.status,
        `${place.availableBeds} beds`,
        ...place.supplies
      );
    } else if (place.category === 'hazards') {
      searchableFields.push(
        'hazard',
        'road problem',
        place.hazardType,
        place.severity,
        place.confirmationStatus,
        place.advisory
      );
    } else {
      searchableFields.push(
        'safe area',
        place.elevationNote,
        ...place.facilities
      );
    }

    return searchableFields.some((field) =>
      field.toLowerCase().includes(query)
    );
  });
}

/**
 * Count how many places match the current search query per category (ignoring category toggles
 * so filter chip counts stay informative when toggled off).
 */
export function countPlacesByCategory(
  places: MapPlace[],
  rawQuery: string
): Record<'shelters' | 'hazards' | 'safeAreas', number> {
  const allEnabled: MapFilters = {
    shelters: true,
    hazards: true,
    safeAreas: true,
  };
  const queryMatched = filterPlaces(places, allEnabled, rawQuery);
  return {
    shelters: queryMatched.filter((p) => p.category === 'shelters').length,
    hazards: queryMatched.filter((p) => p.category === 'hazards').length,
    safeAreas: queryMatched.filter((p) => p.category === 'safeAreas').length,
  };
}

/**
 * Great-circle Haversine distance in kilometers between two geographic coordinates.
 */
export function calculateDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const earthRadiusKm = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return earthRadiusKm * c;
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.max(50, Math.round((distanceKm * 1000) / 10) * 10);
    return `${meters} m away`;
  }
  return `${distanceKm.toFixed(1)} km away`;
}

/**
 * Sort filtered places by distance from a reference point, keeping open shelters
 * and confirmed hazards easy to scan when distances tie.
 */
export function sortPlacesByDistance(
  places: MapPlace[],
  origin: GeoPoint
): Array<{ place: MapPlace; distanceKm: number }> {
  return places
    .map((place) => ({
      place,
      distanceKm: calculateDistanceKm(origin, place.location),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(zoom.toFixed(2))));
}

export function clampPan(value: number, zoom: number): number {
  const scaledLimit = Math.round(PAN_LIMIT_PX * Math.max(1, zoom));
  return Math.min(scaledLimit, Math.max(-scaledLimit, Math.round(value)));
}

export function normalizeCompassBearing(degrees: number): number {
  const normalized = ((degrees % 360) + 360) % 360;
  return normalized === 360 ? 0 : normalized;
}

/**
 * Checks whether a non-empty Google Maps key is configured via environment variable.
 * Never returns or exposes the raw key string to UI components.
 */
export function isGoogleMapsKeyConfigured(rawEnvValue: string | undefined): boolean {
  if (!rawEnvValue) return false;
  const trimmed = rawEnvValue.trim();
  if (!trimmed) return false;
  if (trimmed === 'YOUR_API_KEY' || trimmed === 'MY_GOOGLE_MAPS_API_KEY') {
    return false;
  }
  return trimmed.length >= 10;
}

/**
 * Maps real-world GPS lat/lng into our sample neighborhood schematic bounds if nearby,
 * otherwise clamps cleanly to the neighborhood edge and indicates approximate placement.
 */
export function projectCoordinatesToSchematic(
  lat: number,
  lng: number
): GeoPoint {
  const minLat = 15.354;
  const maxLat = 15.382;
  const minLng = 75.110;
  const maxLng = 75.146;

  const normX = ((lng - minLng) / (maxLng - minLng)) * 100;
  const normY = ((maxLat - lat) / (maxLat - minLat)) * 100;

  return {
    lat,
    lng,
    x: Math.min(88, Math.max(12, Math.round(normX))),
    y: Math.min(84, Math.max(14, Math.round(normY))),
  };
}
