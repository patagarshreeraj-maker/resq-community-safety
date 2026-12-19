import type {
  AppLanguage,
  CachedContactsDirectory,
  CachedShelterDirectory,
  CacheFreshness,
  EmergencyContact,
  FailureStateNotice,
  LocationPermissionState,
  RoutePlanStatus,
  ShelterPlace,
} from '../types/emergencyMap';

export const SHELTER_CACHE_KEY = 'resq_cached_shelters_v1';
export const CONTACTS_CACHE_KEY = 'resq_cached_contacts_v1';
export const PREFERRED_LANGUAGE_KEY = 'resq_preferred_language_v1';

/** Cached information older than 60 minutes is flagged as potentially stale. */
export const STALE_THRESHOLD_MINUTES = 60;

export const OFFLINE_BASEMAP_DISCLAIMER =
  'Saved shelter details and emergency contacts remain readable on this device without internet, but the live Google basemap requires an internet connection. Offline Google map tiles are not available.';

/**
 * Editable placeholder contacts — intentionally contains NO invented official emergency numbers.
 * Teams replace these with verified local numbers before real deployment.
 */
export const DEFAULT_PLACEHOLDER_CONTACTS: EmergencyContact[] = [
  {
    id: 'contact-local-emergency',
    label: 'Local Emergency Dispatch (Placeholder)',
    phoneNumber: '[Add verified local emergency number]',
    notes: 'Replace with your verified local emergency dispatch number before use.',
    isPlaceholder: true,
  },
  {
    id: 'contact-flood-control',
    label: 'District Flood Control Room (Placeholder)',
    phoneNumber: '[Add verified flood helpline]',
    notes: 'Editable placeholder — confirm with municipal disaster authorities.',
    isPlaceholder: true,
  },
  {
    id: 'contact-shelter-desk',
    label: 'Relief Shelter Coordinator (Placeholder)',
    phoneNumber: '[Add verified shelter coordinator phone]',
    notes: 'Editable placeholder — add verified shelter desk contact.',
    isPlaceholder: true,
  },
];

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getBrowserStorage(): KeyValueStorage | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  return window.localStorage;
}

export function loadPreferredLanguage(
  storage: KeyValueStorage | null = getBrowserStorage()
): AppLanguage {
  if (!storage) return 'en';
  try {
    const raw = storage.getItem(PREFERRED_LANGUAGE_KEY);
    return raw === 'kn' ? 'kn' : 'en';
  } catch {
    return 'en';
  }
}

export function savePreferredLanguage(
  language: AppLanguage,
  storage: KeyValueStorage | null = getBrowserStorage()
): AppLanguage {
  if (storage) {
    try {
      storage.setItem(PREFERRED_LANGUAGE_KEY, language);
    } catch {
      // Ignore storage quota errors cleanly
    }
  }
  return language;
}

export function saveShelterDirectoryToCache(
  shelters: ShelterPlace[],
  savedAt: Date = new Date(),
  storage: KeyValueStorage | null = getBrowserStorage()
): CachedShelterDirectory {
  const payload: CachedShelterDirectory = {
    shelters,
    savedAtIso: savedAt.toISOString(),
    sourceNote: 'DEMO DATA — saved locally on this device',
  };
  if (storage) {
    try {
      storage.setItem(SHELTER_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }
  return payload;
}

export function loadShelterDirectoryFromCache(
  fallbackShelters: ShelterPlace[],
  storage: KeyValueStorage | null = getBrowserStorage(),
  now: Date = new Date()
): CachedShelterDirectory {
  if (storage) {
    try {
      const raw = storage.getItem(SHELTER_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CachedShelterDirectory>;
        if (
          Array.isArray(parsed.shelters) &&
          typeof parsed.savedAtIso === 'string' &&
          !Number.isNaN(Date.parse(parsed.savedAtIso))
        ) {
          return {
            shelters: parsed.shelters,
            savedAtIso: parsed.savedAtIso,
            sourceNote:
              parsed.sourceNote ?? 'DEMO DATA — saved locally on this device',
          };
        }
      }
    } catch {
      // Fall through to seed fresh local cache
    }
  }
  return saveShelterDirectoryToCache(fallbackShelters, now, storage);
}

export function saveEmergencyContactsToCache(
  contacts: EmergencyContact[],
  savedAt: Date = new Date(),
  storage: KeyValueStorage | null = getBrowserStorage()
): CachedContactsDirectory {
  const payload: CachedContactsDirectory = {
    contacts,
    savedAtIso: savedAt.toISOString(),
  };
  if (storage) {
    try {
      storage.setItem(CONTACTS_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }
  return payload;
}

export function loadEmergencyContactsFromCache(
  storage: KeyValueStorage | null = getBrowserStorage(),
  now: Date = new Date()
): CachedContactsDirectory {
  if (storage) {
    try {
      const raw = storage.getItem(CONTACTS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CachedContactsDirectory>;
        if (
          Array.isArray(parsed.contacts) &&
          parsed.contacts.length > 0 &&
          typeof parsed.savedAtIso === 'string' &&
          !Number.isNaN(Date.parse(parsed.savedAtIso))
        ) {
          return {
            contacts: parsed.contacts,
            savedAtIso: parsed.savedAtIso,
          };
        }
      }
    } catch {
      // Fall through to seed editable placeholder contacts
    }
  }
  return saveEmergencyContactsToCache(DEFAULT_PLACEHOLDER_CONTACTS, now, storage);
}

/**
 * Checks whether a saved contact number still looks like an unedited placeholder.
 */
export function isPlaceholderPhoneNumber(phone: string): boolean {
  const trimmed = phone.trim();
  return (
    trimmed.length === 0 ||
    trimmed.startsWith('[') ||
    trimmed.toLowerCase().includes('placeholder') ||
    trimmed.toLowerCase().includes('add verified')
  );
}

/**
 * Evaluates cache freshness and returns plain-language update age and stale warnings.
 */
export function evaluateCacheFreshness(
  savedAtIso: string,
  now: Date = new Date(),
  staleThresholdMinutes: number = STALE_THRESHOLD_MINUTES
): CacheFreshness {
  const savedMs = Date.parse(savedAtIso);
  if (Number.isNaN(savedMs)) {
    return {
      isStale: true,
      ageMinutes: staleThresholdMinutes + 1,
      formattedTime: 'Unknown time',
      ageLabel: 'Update time unknown',
      warningMessage:
        'Saved shelter information does not have a valid update time and may be out of date.',
    };
  }

  const diffMs = Math.max(0, now.getTime() - savedMs);
  const ageMinutes = Math.floor(diffMs / 60000);
  const savedDate = new Date(savedMs);

  const formattedTime = savedDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  let ageLabel: string;
  if (ageMinutes < 1) {
    ageLabel = 'Saved just now';
  } else if (ageMinutes < 60) {
    ageLabel = `Saved ${ageMinutes} min ago`;
  } else {
    const hours = Math.floor(ageMinutes / 60);
    const remMins = ageMinutes % 60;
    ageLabel =
      remMins > 0
        ? `Saved ${hours} hr ${remMins} min ago`
        : `Saved ${hours} hr ago`;
  }

  const isStale = ageMinutes >= staleThresholdMinutes;
  const warningMessage = isStale
    ? `Saved information may be out of date (${ageLabel}, at ${formattedTime}). Shelter bed counts and road closures can change quickly — refresh when internet is available.`
    : null;

  return {
    isStale,
    ageMinutes,
    formattedTime,
    ageLabel,
    warningMessage,
  };
}

/**
 * Builds clear, plain-language failure and status notices covering every Phase 4 state.
 */
export function buildActiveFailureNotices(params: {
  isOffline: boolean;
  hasGoogleMapsKey: boolean;
  locationPermission: LocationPermissionState;
  cacheFreshness: CacheFreshness;
  routeStatus: RoutePlanStatus | null;
  openShelterCount: number;
  isBackendConfigured?: boolean;
  trustedSosContactsCount?: number;
  failedReportUploadMessage?: string | null;
}): FailureStateNotice[] {
  const notices: FailureStateNotice[] = [];

  if (params.isOffline) {
    notices.push({
      kind: 'no_internet',
      title: 'No internet connection',
      message: OFFLINE_BASEMAP_DISCLAIMER,
      severity: 'warning',
    });
  }

  if (params.isBackendConfigured === false) {
    notices.push({
      kind: 'missing_backend',
      title: 'Local demo mode — no ResQ server connected',
      message:
        'Reports, SOS requests, and alerts currently stay on this phone only. No government agency, Panchayat, telecom gateway, or live contact is notified until a real backend is connected.',
      severity: 'info',
    });
  }

  if (params.failedReportUploadMessage) {
    notices.push({
      kind: 'failed_report_upload',
      title: 'Hazard report could not be uploaded',
      message: params.failedReportUploadMessage,
      severity: 'warning',
    });
  }

  if (
    typeof params.trustedSosContactsCount === 'number' &&
    params.trustedSosContactsCount === 0
  ) {
    notices.push({
      kind: 'no_trusted_contacts',
      title: 'No trusted SOS contacts chosen yet',
      message:
        'You have not chosen any family members or friends to receive an SOS. You can still start SOS or Call 112, or add trusted contacts in your Resident Profile.',
      severity: 'info',
    });
  }

  if (params.cacheFreshness.isStale && params.cacheFreshness.warningMessage) {
    notices.push({
      kind: 'stale_info',
      title: 'Saved information may be old',
      message: params.cacheFreshness.warningMessage,
      severity: 'warning',
    });
  }

  if (!params.hasGoogleMapsKey) {
    notices.push({
      kind: 'missing_map_key',
      title: 'No Google Maps key configured',
      message:
        'Showing the built-in schematic demo map so you can browse sample shelters, routes, and saved contacts. Add a Google Maps key in local config when ready for live map tiles.',
      severity: 'info',
    });
  }

  if (params.locationPermission === 'denied') {
    notices.push({
      kind: 'denied_location',
      title: 'Location permission denied or unavailable',
      message:
        'Your device location could not be read. Choose a manual starting location on the sample map to view distances, safe routes, and simulated guidance.',
      severity: 'warning',
    });
  }

  if (params.openShelterCount === 0 || params.routeStatus === 'no_open_shelters') {
    notices.push({
      kind: 'no_open_shelters',
      title: 'No open shelters available',
      message:
        'Every shelter in the saved directory is currently marked full (0 available beds). Check elevated safe assembly areas and call verified local emergency contacts.',
      severity: 'danger',
    });
  } else if (params.routeStatus === 'no_safe_route') {
    notices.push({
      kind: 'no_safe_route',
      title: 'No safe route available',
      message:
        'Confirmed road blockages currently close all connecting sample roads from your starting point. Stay on safe high ground and check saved emergency contacts.',
      severity: 'danger',
    });
  }

  return notices;
}
