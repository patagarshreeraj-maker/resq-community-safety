import type { AppLanguage } from '../types/emergencyMap';
import type {
  AlertAreaSelection,
  AlertFilterMode,
  AlertFreshnessState,
  AlertSeverity,
  CachedAlertsBundle,
  EmergencyAlert,
  VillagePanchayatArea,
} from '../types/emergencyAlerts';
import type { KeyValueStorage } from './offlineCache';

export const ALERTS_CACHE_KEY = 'resq_cached_alerts_v1';
export const ALERT_AREA_STORAGE_KEY = 'resq_alert_area_selection_v1';

/**
 * Alerts move faster than shelter lists: warn users when cached alerts are
 * 30 minutes or older so nobody assumes old alerts are still current.
 */
export const ALERTS_STALE_THRESHOLD_MINUTES = 30;

const SEVERITY_RANK: Record<AlertSeverity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function getBrowserStorage(): KeyValueStorage | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage;
}

/**
 * Sorts alerts for rapid scanning during stress:
 * 1. Active & Updated alerts ALWAYS appear above Expired alerts.
 * 2. Higher severity (High -> Medium -> Low) comes first.
 * 3. Most recently updated alert breaks ties.
 */
export function sortEmergencyAlerts(alerts: EmergencyAlert[]): EmergencyAlert[] {
  return [...alerts].sort((a, b) => {
    const aExpired = a.lifecycleStatus === 'expired' ? 1 : 0;
    const bExpired = b.lifecycleStatus === 'expired' ? 1 : 0;
    if (aExpired !== bExpired) return aExpired - bExpired;

    const sevDiff = SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity];
    if (sevDiff !== 0) return sevDiff;

    return b.updatedAtEpochMs - a.updatedAtEpochMs;
  });
}

/**
 * Filters and sorts alerts by mode, selected Village/Panchayat IDs, and search text.
 */
export function filterEmergencyAlerts(params: {
  alerts: EmergencyAlert[];
  filterMode: AlertFilterMode;
  monitoredAreaIds: string[];
  searchQuery?: string;
  language?: AppLanguage;
}): EmergencyAlert[] {
  const {
    alerts,
    filterMode,
    monitoredAreaIds,
    searchQuery = '',
    language = 'en',
  } = params;
  const q = searchQuery.trim().toLowerCase();
  const areaSet = new Set(monitoredAreaIds);

  const filtered = alerts.filter((alert) => {
    if (filterMode === 'my_area' && areaSet.size > 0 && !areaSet.has(alert.areaId)) {
      return false;
    }
    if (
      filterMode === 'high_risk' &&
      (alert.severity !== 'high' || alert.lifecycleStatus === 'expired')
    ) {
      return false;
    }
    if (filterMode === 'active_only' && alert.lifecycleStatus === 'expired') {
      return false;
    }

    if (q) {
      const copy = alert.copy[language] ?? alert.copy.en;
      const haystack = [
        copy.title,
        copy.plainSummary,
        copy.areaLandmarkNote,
        alert.sourceNameEn,
        alert.sourceNameKn,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });

  return sortEmergencyAlerts(filtered);
}

/**
 * Counts unread active/updated alerts (optionally scoped to monitored areas).
 */
export function countUnreadActiveAlerts(
  alerts: EmergencyAlert[],
  readAlertIds: string[],
  monitoredAreaIds?: string[]
): number {
  const readSet = new Set(readAlertIds);
  const areaSet =
    monitoredAreaIds && monitoredAreaIds.length > 0
      ? new Set(monitoredAreaIds)
      : null;

  return alerts.filter((alert) => {
    if (alert.lifecycleStatus === 'expired') return false;
    if (readSet.has(alert.id)) return false;
    if (areaSet && !areaSet.has(alert.areaId)) return false;
    return true;
  }).length;
}

/**
 * Matches device GPS coordinates to the closest sample Village / Gram Panchayat.
 */
export function findNearestVillageArea(
  lat: number,
  lng: number,
  areas: VillagePanchayatArea[]
): VillagePanchayatArea | null {
  if (areas.length === 0) return null;
  let best = areas[0];
  let bestDistSq = Number.POSITIVE_INFINITY;

  for (const area of areas) {
    const dLat = area.center.lat - lat;
    const dLng = area.center.lng - lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = area;
    }
  }
  return best;
}

/**
 * Evaluates cached alert freshness using the 30-minute threshold and returns
 * plain-language English & Kannada staleness warnings.
 */
export function evaluateAlertFreshness(
  lastCheckedIso: string,
  now: Date = new Date(),
  staleThresholdMinutes: number = ALERTS_STALE_THRESHOLD_MINUTES
): AlertFreshnessState {
  const checkedMs = Date.parse(lastCheckedIso);
  if (Number.isNaN(checkedMs)) {
    return {
      isStale: true,
      ageMinutes: staleThresholdMinutes + 1,
      formattedTime: 'Unknown time',
      ageLabel: 'Check time unknown',
      warningMessageEn:
        'Saved alerts do not have a valid check time and may be out of date.',
      warningMessageKn:
        'ಉಳಿಸಿದ ಎಚ್ಚರಿಕೆಗಳ ಸಮಯ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ; ಇವು ಹಳೆಯದಾಗಿರಬಹುದು.',
    };
  }

  const diffMs = Math.max(0, now.getTime() - checkedMs);
  const ageMinutes = Math.floor(diffMs / 60_000);
  const checkedDate = new Date(checkedMs);
  const formattedTime = checkedDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  let ageLabel: string;
  if (ageMinutes < 1) {
    ageLabel = 'Checked just now';
  } else if (ageMinutes < 60) {
    ageLabel = `Checked ${ageMinutes} min ago`;
  } else {
    const hours = Math.floor(ageMinutes / 60);
    const rem = ageMinutes % 60;
    ageLabel =
      rem > 0 ? `Checked ${hours} hr ${rem} min ago` : `Checked ${hours} hr ago`;
  }

  const isStale = ageMinutes >= staleThresholdMinutes;
  const warningMessageEn = isStale
    ? `Saved alerts are from ${formattedTime} (${ageLabel}) and may be out of date. Hazards can change quickly — refresh when internet returns.`
    : null;
  const warningMessageKn = isStale
    ? `ಉಳಿಸಿದ ಎಚ್ಚರಿಕೆಗಳು ${formattedTime} ರ ಸಮಯದವು ಮತ್ತು ಹಳೆಯದಾಗಿರಬಹುದು. ಇಂಟರ್ನೆಟ್ ಬಂದಾಗ ನವೀಕರಿಸಿ.`
    : null;

  return {
    isStale,
    ageMinutes,
    formattedTime,
    ageLabel,
    warningMessageEn,
    warningMessageKn,
  };
}

/**
 * Builds the spoken read-aloud text for an alert in English or Kannada.
 */
export function buildSpokenAlertScript(
  alert: EmergencyAlert,
  language: AppLanguage,
  areaName: string
): string {
  const copy = alert.copy[language] ?? alert.copy.en;
  if (copy.spokenScript.trim()) {
    return copy.spokenScript;
  }
  return `${copy.title}. ${areaName}. ${copy.plainSummary}`;
}

export function saveAlertsCache(
  bundle: CachedAlertsBundle,
  storage: KeyValueStorage | null = getBrowserStorage()
): CachedAlertsBundle {
  if (storage) {
    try {
      storage.setItem(ALERTS_CACHE_KEY, JSON.stringify(bundle));
    } catch {
      // Ignore quota errors safely
    }
  }
  return bundle;
}

export function loadAlertsCache(
  fallbackAlerts: EmergencyAlert[],
  storage: KeyValueStorage | null = getBrowserStorage(),
  now: Date = new Date()
): CachedAlertsBundle {
  if (storage) {
    try {
      const raw = storage.getItem(ALERTS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CachedAlertsBundle>;
        if (
          Array.isArray(parsed.alerts) &&
          parsed.alerts.length > 0 &&
          typeof parsed.lastCheckedIso === 'string' &&
          !Number.isNaN(Date.parse(parsed.lastCheckedIso))
        ) {
          return {
            alerts: parsed.alerts,
            readAlertIds: Array.isArray(parsed.readAlertIds)
              ? parsed.readAlertIds.filter((id): id is string => typeof id === 'string')
              : [],
            lastCheckedIso: parsed.lastCheckedIso,
            sourceNote:
              parsed.sourceNote ?? 'DEMO DATA — saved locally on this device',
          };
        }
      }
    } catch {
      // Fall through to seed fresh demo cache
    }
  }

  return saveAlertsCache(
    {
      alerts: fallbackAlerts,
      readAlertIds: [],
      lastCheckedIso: now.toISOString(),
      sourceNote: 'DEMO DATA — saved locally on this device',
    },
    storage
  );
}

export function saveAreaSelection(
  selection: AlertAreaSelection,
  storage: KeyValueStorage | null = getBrowserStorage()
): AlertAreaSelection {
  if (storage) {
    try {
      storage.setItem(ALERT_AREA_STORAGE_KEY, JSON.stringify(selection));
    } catch {
      // Ignore quota errors safely
    }
  }
  return selection;
}

export function loadAreaSelection(
  defaultAreaId: string,
  validAreaIds: string[],
  storage: KeyValueStorage | null = getBrowserStorage(),
  now: Date = new Date()
): AlertAreaSelection {
  const validSet = new Set(validAreaIds);
  if (storage) {
    try {
      const raw = storage.getItem(ALERT_AREA_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AlertAreaSelection>;
        if (
          typeof parsed.primaryAreaId === 'string' &&
          (parsed.primaryAreaId === '' || validSet.has(parsed.primaryAreaId))
        ) {
          const watched = Array.isArray(parsed.watchedAreaIds)
            ? parsed.watchedAreaIds.filter(
                (id): id is string =>
                  typeof id === 'string' &&
                  validSet.has(id) &&
                  id !== parsed.primaryAreaId
              )
            : [];
          return {
            primaryAreaId: parsed.primaryAreaId,
            watchedAreaIds: watched.slice(0, 2),
            selectionSource: parsed.selectionSource === 'gps' ? 'gps' : 'manual',
            savedAtIso:
              typeof parsed.savedAtIso === 'string'
                ? parsed.savedAtIso
                : now.toISOString(),
          };
        }
      }
    } catch {
      // Fall through to default
    }
  }

  return saveAreaSelection(
    {
      primaryAreaId: defaultAreaId,
      watchedAreaIds: [],
      selectionSource: 'manual',
      savedAtIso: now.toISOString(),
    },
    storage
  );
}
