import type {
  AppLanguage,
  CacheFreshness,
  LocationPermissionState,
  MapPlace,
} from '../types/emergencyMap';
import type {
  AlertAreaSelection,
  AlertFreshnessState,
  EmergencyAlert,
  VillagePanchayatArea,
} from '../types/emergencyAlerts';
import { sortEmergencyAlerts } from './alertLogic';

export interface HomeAlertSummary {
  kind: 'no_area' | 'active_alert' | 'no_active_alerts';
  primaryArea: VillagePanchayatArea | null;
  topAlert: EmergencyAlert | null;
  activeCountInArea: number;
  activeCountAllAreas: number;
  isFromWatchedArea: boolean;
}

export interface HomePlainStatusSummary {
  networkLabel: string;
  networkTone: 'neutral' | 'offline' | 'stale';
  locationLabel: string;
  locationTone: 'neutral' | 'denied' | 'active';
  hasStaleData: boolean;
}

export interface HomeDemoMapCounts {
  openShelters: number;
  totalShelters: number;
  confirmedHazards: number;
  unconfirmedHazards: number;
  safeGrounds: number;
}

/**
 * Selects the single most relevant active alert for the resident's selected area.
 * - If no primary area is selected, returns `kind: 'no_area'`.
 * - Only non-expired alerts are shown as active alerts.
 * - Primary area active alerts take priority over watched family areas.
 * - Uses existing `sortEmergencyAlerts` (High -> Medium -> Low, newest update first).
 */
export function selectMostRelevantHomeAlert(params: {
  alerts: EmergencyAlert[];
  areas: VillagePanchayatArea[];
  areaSelection: AlertAreaSelection;
}): HomeAlertSummary {
  const { alerts, areas, areaSelection } = params;
  const activeAll = sortEmergencyAlerts(
    alerts.filter((a) => a.lifecycleStatus !== 'expired')
  );

  const primaryArea =
    areaSelection.primaryAreaId.trim().length > 0
      ? (areas.find((a) => a.id === areaSelection.primaryAreaId) ?? null)
      : null;

  if (!primaryArea) {
    return {
      kind: 'no_area',
      primaryArea: null,
      topAlert: null,
      activeCountInArea: 0,
      activeCountAllAreas: activeAll.length,
      isFromWatchedArea: false,
    };
  }

  const primaryActive = activeAll.filter((a) => a.areaId === primaryArea.id);
  if (primaryActive.length > 0) {
    return {
      kind: 'active_alert',
      primaryArea,
      topAlert: primaryActive[0],
      activeCountInArea: primaryActive.length,
      activeCountAllAreas: activeAll.length,
      isFromWatchedArea: false,
    };
  }

  // If the primary area is clear, check watched family areas only if explicitly watched
  const watchedSet = new Set(areaSelection.watchedAreaIds);
  const watchedActive =
    watchedSet.size > 0
      ? activeAll.filter((a) => watchedSet.has(a.areaId))
      : [];

  if (watchedActive.length > 0) {
    return {
      kind: 'active_alert',
      primaryArea,
      topAlert: watchedActive[0],
      activeCountInArea: 0,
      activeCountAllAreas: activeAll.length,
      isFromWatchedArea: true,
    };
  }

  return {
    kind: 'no_active_alerts',
    primaryArea,
    topAlert: null,
    activeCountInArea: 0,
    activeCountAllAreas: activeAll.length,
    isFromWatchedArea: false,
  };
}

/**
 * Produces plain-language, stress-friendly network and location status strings
 * for the Home screen header and status strip.
 */
export function buildHomePlainStatusSummary(params: {
  language: AppLanguage;
  isOffline: boolean;
  alertFreshness: AlertFreshnessState;
  shelterFreshness: CacheFreshness;
  locationPermission: LocationPermissionState;
  hasSelectedArea: boolean;
}): HomePlainStatusSummary {
  const {
    language,
    isOffline,
    alertFreshness,
    shelterFreshness,
    locationPermission,
    hasSelectedArea,
  } = params;
  const isKn = language === 'kn';
  const hasStaleData = alertFreshness.isStale || shelterFreshness.isStale;

  let networkLabel: string;
  let networkTone: 'neutral' | 'offline' | 'stale';
  if (isOffline) {
    networkLabel = isKn
      ? 'ಇಂಟರ್ನೆಟ್ ಇಲ್ಲ · ಉಳಿಸಿದ ಮಾಹಿತಿ ತೋರಿಸಲಾಗುತ್ತಿದೆ'
      : 'No internet · Showing saved information';
    networkTone = 'offline';
  } else if (hasStaleData) {
    networkLabel = isKn
      ? 'ಉಳಿಸಿದ ಮಾಹಿತಿ ಹಳೆಯದಾಗಿರಬಹುದು'
      : 'Saved information may be out of date';
    networkTone = 'stale';
  } else {
    networkLabel = isKn
      ? 'ಆನ್‌ಲೈನ್ · ಪ್ರದರ್ಶನ ಮಾದರಿ (ಲೈವ್ ಸರ್ವರ್ ಇಲ್ಲ)'
      : 'Online · Demo mode (no live server connected)';
    networkTone = 'neutral';
  }

  let locationLabel: string;
  let locationTone: 'neutral' | 'denied' | 'active';
  if (locationPermission === 'denied') {
    locationLabel = isKn
      ? 'ಸ್ಥಳ ಅನುಮತಿ ಆಫ್ ಇದೆ · ಗ್ರಾಮವನ್ನು ಕೈಯಾರೆ ಆಯ್ಕೆಮಾಡಿ'
      : 'Location permission off · Choose your area manually';
    locationTone = 'denied';
  } else if (locationPermission === 'granted') {
    locationLabel = isKn
      ? 'GPS ಸ್ಥಳ ಸಿದ್ಧವಿದೆ'
      : 'Location available when you use it';
    locationTone = 'active';
  } else if (!hasSelectedArea) {
    locationLabel = isKn
      ? 'ಇನ್ನೂ ಪ್ರದೇಶ ಆಯ್ಕೆಯಾಗಿಲ್ಲ'
      : 'No village or area chosen yet';
    locationTone = 'neutral';
  } else {
    locationLabel = isKn
      ? 'ಸ್ಥಳ ಅನುಮತಿ ಅಗತ್ಯವಿದ್ದಾಗ ಮಾತ್ರ ಕೇಳಲಾಗುತ್ತದೆ'
      : 'Location is asked only when needed';
    locationTone = 'neutral';
  }

  return {
    networkLabel,
    networkTone,
    locationLabel,
    locationTone,
    hasStaleData,
  };
}

/**
 * Counts demo shelters, hazards, and safe areas shown in the Emergency Map preview card.
 */
export function summarizeHomeMapPlaces(places: MapPlace[]): HomeDemoMapCounts {
  let openShelters = 0;
  let totalShelters = 0;
  let confirmedHazards = 0;
  let unconfirmedHazards = 0;
  let safeGrounds = 0;

  for (const place of places) {
    if (place.category === 'shelters') {
      totalShelters += 1;
      if (place.status === 'open' && place.availableBeds > 0) {
        openShelters += 1;
      }
    } else if (place.category === 'hazards') {
      if (place.confirmationStatus === 'confirmed') {
        confirmedHazards += 1;
      } else {
        unconfirmedHazards += 1;
      }
    } else if (place.category === 'safeAreas') {
      safeGrounds += 1;
    }
  }

  return {
    openShelters,
    totalShelters,
    confirmedHazards,
    unconfirmedHazards,
    safeGrounds,
  };
}
