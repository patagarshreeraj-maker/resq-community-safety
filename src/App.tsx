import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  Home,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  ShieldAlert,
  UserCheck,
  X,
} from 'lucide-react';
import {
  DEFAULT_REFERENCE_LOCATION,
  SAMPLE_INTERSECTIONS,
  SAMPLE_PLACES,
  SAMPLE_ROAD_SEGMENTS,
} from './data/sampleMapData';
import {
  buildInitialDemoAlerts,
  createSimulatedIncomingDemoAlert,
  DEFAULT_PRIMARY_AREA_ID,
  SAMPLE_VILLAGE_AREAS,
} from './data/sampleAlertsData';
import type {
  ActiveNavigationState,
  AppLanguage,
  CachedContactsDirectory,
  CachedShelterDirectory,
  ComputedSafeRoute,
  EmergencyContact,
  GeoPoint,
  LocationPermissionState,
  MapFilters,
  MapPlace,
  MapVisualStyle,
  NavigationGuidanceMode,
  PlaceCategory,
  RoadIntersection,
  SafeRoutePlan,
  ShelterPlace,
  UserStartingLocation,
  WorkspaceViewMode,
} from './types/emergencyMap';
import type {
  AlertAreaSelection,
  AlertFilterMode,
  CachedAlertsBundle,
  EmergencyAlert,
} from './types/emergencyAlerts';
import {
  clampPan,
  countPlacesByCategory,
  DEFAULT_ZOOM,
  filterPlaces,
  isGoogleMapsKeyConfigured,
  projectCoordinatesToSchematic,
} from './utils/mapLogic';
import {
  calculateSafeRouteToShelter,
  findBestSafeShelterRoute,
} from './utils/safeRouting';
import {
  buildSpokenDirectionText,
  evaluatePositionOnRoute,
  findDemoOffRouteIntersection,
  getCumulativeDistanceAtStep,
  getStepLocationOnRoute,
  interpolatePositionAlongRoute,
} from './utils/navigationEngine';
import {
  isSpeechSynthesisSupported,
  speakGuidanceText,
  stopSpokenGuidance,
} from './utils/speechGuidance';
import {
  buildActiveFailureNotices,
  DEFAULT_PLACEHOLDER_CONTACTS,
  evaluateCacheFreshness,
  loadEmergencyContactsFromCache,
  loadPreferredLanguage,
  loadShelterDirectoryFromCache,
  saveEmergencyContactsToCache,
  savePreferredLanguage,
  saveShelterDirectoryToCache,
} from './utils/offlineCache';
import {
  defaultResqBackend,
  type BackendReportUploadResult,
} from './services/resqBackend';
import {
  buildSpokenAlertScript,
  countUnreadActiveAlerts,
  evaluateAlertFreshness,
  filterEmergencyAlerts,
  findNearestVillageArea,
  loadAlertsCache,
  loadAreaSelection,
  saveAlertsCache,
  saveAreaSelection,
} from './utils/alertLogic';
import { TopBar } from './components/TopBar';
import { SearchAndFilters } from './components/SearchAndFilters';
import { SchematicMap } from './components/SchematicMap';
import { PlaceListView } from './components/PlaceListView';
import { PlaceDetailSheet } from './components/PlaceDetailSheet';
import { SafeRoutePanel } from './components/SafeRoutePanel';
import { GoogleMapsNavigationOverlay } from './components/GoogleMapsNavigationOverlay';
import { ManualLocationModal } from './components/ManualLocationModal';
import { OfflineDirectoryModal } from './components/OfflineDirectoryModal';
import type {
  CoordinatorReviewDecision,
  HazardReportDraft,
  HazardReportStatus,
  PublicPendingReportMapPin,
  ResidentHazardReport,
} from './types/hazardReport';
import {
  applyCoordinatorReviewDecision,
  buildDraftHazardReport,
  buildSavedHazardReport,
  describeIncidentLocation,
  ensureSampleIncomingReports,
  filterResidentReportsByStatus,
  getCoordinatorIncomingReports,
  getResidentOwnReports,
  loadSavedHazardReports,
  persistHazardReports,
  projectLatLngToGeoPoint,
  toPublicPendingMapPin,
  updateDemoReportStatus,
} from './utils/hazardReportLogic';
import { deleteLocalReportMediaBlob } from './utils/localReportMediaStore';
import { AlertInboxView } from './components/AlertInboxView';
import { AlertDetailSheet } from './components/AlertDetailSheet';
import { VillagePickerModal } from './components/VillagePickerModal';
import {
  ReportHazardModal,
  type ReportHazardModalStep,
} from './components/ReportHazardModal';
import { PendingReportDetailSheet } from './components/PendingReportDetailSheet';
import {
  MyReportsView,
  type MyReportsFilterStatus,
} from './components/MyReportsView';
import { MyReportDetailSheet } from './components/MyReportDetailSheet';
import { CoordinatorReviewView } from './components/CoordinatorReviewView';
import type {
  PersistedSosState,
  ResidentSosProfile,
  SosHelpType,
  SosResponderRole,
} from './types/sos';
import {
  acceptSosRequest,
  acknowledgeSosRequest,
  buildSosLocationCapture,
  createOneTapSosRequest,
  finishSosRequest,
  getActiveResidentSos,
  getResidentSosHistory,
  isSosActiveStatus,
  loadPersistedSosState,
  projectGpsToSosCapture,
  savePersistedSosState,
  updateSosLocation,
  updateSosOptionalDetails,
} from './utils/sosLogic';
import { SosFlowView, type SosHubSubTab } from './components/SosFlowView';
import { ResponderSosView } from './components/ResponderSosView';
import { Call112Dialog } from './components/Call112Dialog';
import { ResidentProfileModal } from './components/ResidentProfileModal';
import { ResidentHomeView } from './components/ResidentHomeView';

type RoutingTarget =
  | { mode: 'best' }
  | { mode: 'shelter'; shelterId: string }
  | null;

const BASE_SAMPLE_SHELTERS = SAMPLE_PLACES.filter(
  (p): p is ShelterPlace => p.category === 'shelters'
);

export default function App() {
  const configuredMapsKey = isGoogleMapsKeyConfigured(
    import.meta.env.VITE_GOOGLE_MAPS_API_KEY
  );

  const [language, setLanguageState] = useState<AppLanguage>(() =>
    loadPreferredLanguage()
  );
  const setLanguage = useCallback(
    (updater: AppLanguage | ((prev: AppLanguage) => AppLanguage)) => {
      setLanguageState((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        return savePreferredLanguage(next);
      });
    },
    []
  );
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [lastReportUploadError, setLastReportUploadError] = useState<
    string | null
  >(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<MapFilters>({
    shelters: true,
    hazards: true,
    safeAreas: true,
  });
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>('home');
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);

  // Map camera state
  const [zoom, setZoom] = useState<number>(DEFAULT_ZOOM);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [bearing, setBearing] = useState<number>(0);
  const [mapStyle, setMapStyle] = useState<MapVisualStyle>('normal');

  // Location state (permission requested ONLY when user taps "My location" or "Start Navigation")
  const [locationPermission, setLocationPermission] =
    useState<LocationPermissionState>('idle');
  const [userLocation, setUserLocation] =
    useState<UserStartingLocation | null>(null);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualModalReason, setManualModalReason] = useState('');
  const [pendingNavStart, setPendingNavStart] = useState(false);

  // Phase 2: Safe Routing state
  const [routingTarget, setRoutingTarget] = useState<RoutingTarget>(null);
  const [routePlan, setRoutePlan] = useState<SafeRoutePlan | null>(null);
  const [selectedRouteVariant, setSelectedRouteVariant] = useState<
    'primary' | 'alternate'
  >('primary');
  const [extraBlockedRoadIds, setExtraBlockedRoadIds] = useState<string[]>([]);

  // Phase 3: Active Navigation & Voice Guidance state
  const [navigation, setNavigation] = useState<ActiveNavigationState | null>(
    null
  );

  // Phase 4: Offline Cache, Editable Emergency Contacts & Failure States
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [cachedShelters, setCachedShelters] = useState<CachedShelterDirectory>(
    () => loadShelterDirectoryFromCache(BASE_SAMPLE_SHELTERS)
  );
  const [cachedContacts, setCachedContacts] = useState<CachedContactsDirectory>(
    () => loadEmergencyContactsFromCache()
  );
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [simulateStaleCache, setSimulateStaleCache] = useState(false);
  const [simulateAllSheltersFull, setSimulateAllSheltersFull] = useState(false);
  const [simulateMissingMapKey, setSimulateMissingMapKey] = useState(false);
  const [clockTick, setClockTick] = useState(() => Date.now());

  // Emergency Alerts (v1 In-App Demo Edition) state
  const [alertsCache, setAlertsCache] = useState<CachedAlertsBundle>(() =>
    loadAlertsCache(buildInitialDemoAlerts())
  );
  const [areaSelection, setAreaSelection] = useState<AlertAreaSelection>(() =>
    loadAreaSelection(
      DEFAULT_PRIMARY_AREA_ID,
      SAMPLE_VILLAGE_AREAS.map((a) => a.id)
    )
  );
  const [alertFilterMode, setAlertFilterMode] =
    useState<AlertFilterMode>('my_area');
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);
  const [focusedMapAlertId, setFocusedMapAlertId] = useState<string | null>(
    null
  );
  const [villagePickerOpen, setVillagePickerOpen] = useState(false);
  const [alertGpsMessage, setAlertGpsMessage] = useState<string | null>(null);
  const [simulateStaleAlerts, setSimulateStaleAlerts] = useState(false);
  const [speakingAlertId, setSpeakingAlertId] = useState<string | null>(null);
  const [isAlertVoiceMuted, setIsAlertVoiceMuted] = useState(false);

  const isMutedRef = useRef(false);
  const activeRouteRef = useRef<ComputedSafeRoute | null>(null);
  const extraBlockedRef = useRef<string[]>([]);
  const navigationRef = useRef<ActiveNavigationState | null>(null);
  const desktopSidebarRef = useRef<HTMLDivElement | null>(null);

  // Resident "Report a hazard" state (local demo data only; never sent to authorities or auto-blocking roads)
  const [residentReports, setResidentReports] = useState<ResidentHazardReport[]>(
    () => ensureSampleIncomingReports(loadSavedHazardReports())
  );
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportModalStep, setReportModalStep] =
    useState<ReportHazardModalStep>('form');
  const [reportDraft, setReportDraft] = useState<HazardReportDraft>({
    category: null,
    incidentLocation: null,
    incidentLocationLabel: '',
    locationChosenBy: 'map_pin',
    description: '',
    privatePhoto: null,
    privateVideoClip: null,
  });
  const [lastSavedReport, setLastSavedReport] =
    useState<ResidentHazardReport | null>(null);
  const [pinPickerActive, setPinPickerActive] = useState(false);
  const [reportGpsRequesting, setReportGpsRequesting] = useState(false);
  const [reportGpsMessage, setReportGpsMessage] = useState<string | null>(null);
  const [selectedPendingReportId, setSelectedPendingReportId] = useState<
    string | null
  >(null);
  const [selectedMyReportId, setSelectedMyReportId] = useState<string | null>(
    null
  );
  const [myReportsStatusFilter, setMyReportsStatusFilter] =
    useState<MyReportsFilterStatus>('all');
  const [selectedCoordinatorReportId, setSelectedCoordinatorReportId] =
    useState<string | null>(null);

  // Resident SOS, Trusted Contacts & Responder SOS state (local demo only; exact coords scrubbed when inactive)
  const [sosState, setSosState] = useState<PersistedSosState>(() =>
    loadPersistedSosState()
  );
  const [sosSubTab, setSosSubTab] = useState<SosHubSubTab>('status');
  const [call112Open, setCall112Open] = useState(false);
  const [sosPinPickerActive, setSosPinPickerActive] = useState(false);
  const [sosGpsRequesting, setSosGpsRequesting] = useState(false);
  const [sosGpsMessage, setSosGpsMessage] = useState<string | null>(null);

  const activeResidentSos = useMemo(
    () => getActiveResidentSos(sosState.requests),
    [sosState.requests]
  );

  const residentSosHistory = useMemo(
    () => getResidentSosHistory(sosState.requests),
    [sosState.requests]
  );

  const incomingActiveSosCount = useMemo(
    () => sosState.requests.filter((r) => isSosActiveStatus(r.status)).length,
    [sosState.requests]
  );

  const updateSosState = useCallback(
    (updater: (prev: PersistedSosState) => PersistedSosState) => {
      setSosState((prev) => savePersistedSosState(updater(prev)));
    },
    []
  );

  const pendingReportPins: PublicPendingReportMapPin[] = useMemo(
    () =>
      residentReports
        .map(toPublicPendingMapPin)
        .filter((pin): pin is PublicPendingReportMapPin => pin !== null),
    [residentReports]
  );

  const residentOwnReports = useMemo(
    () => getResidentOwnReports(residentReports),
    [residentReports]
  );

  const coordinatorIncomingReports = useMemo(
    () => getCoordinatorIncomingReports(residentReports),
    [residentReports]
  );

  const coordinatorPendingCount = useMemo(
    () =>
      coordinatorIncomingReports.filter(
        (r) => r.status === 'pending_review' || r.status === 'waiting_to_send'
      ).length,
    [coordinatorIncomingReports]
  );

  const filteredMyReports = useMemo(
    () =>
      filterResidentReportsByStatus(residentOwnReports, myReportsStatusFilter),
    [residentOwnReports, myReportsStatusFilter]
  );

  const selectedMyReport = useMemo(
    () => residentOwnReports.find((r) => r.id === selectedMyReportId) ?? null,
    [residentOwnReports, selectedMyReportId]
  );

  const desktopMyReportDetail = useMemo(
    () => selectedMyReport ?? filteredMyReports[0] ?? null,
    [selectedMyReport, filteredMyReports]
  );

  const selectedPendingReportPin = useMemo(
    () =>
      pendingReportPins.find((p) => p.id === selectedPendingReportId) ?? null,
    [pendingReportPins, selectedPendingReportId]
  );

  useEffect(() => {
    if (
      selectedPlaceId ||
      selectedPendingReportId ||
      routePlan ||
      navigation?.isActive
    ) {
      desktopSidebarRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [selectedPlaceId, selectedPendingReportId, routePlan, navigation?.isActive]);

  const isOffline = !browserOnline || simulateOffline;
  const hasGoogleMapsKey = configuredMapsKey && !simulateMissingMapKey;

  // Listen to browser online/offline events & periodic freshness clock tick
  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const timer = window.setInterval(() => setClockTick(Date.now()), 60000);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.clearInterval(timer);
    };
  }, []);

  // Effective places dataset (reflects locally cached shelters or demo "all shelters full" state)
  const effectivePlaces: MapPlace[] = useMemo(() => {
    const cachedById = new Map(cachedShelters.shelters.map((s) => [s.id, s]));
    return SAMPLE_PLACES.map((place) => {
      if (place.category !== 'shelters') return place;
      const base = cachedById.get(place.id) ?? place;
      if (simulateAllSheltersFull) {
        return {
          ...base,
          status: 'full' as const,
          availableBeds: 0,
        };
      }
      return base;
    });
  }, [cachedShelters.shelters, simulateAllSheltersFull]);

  const effectiveCachedShelters: CachedShelterDirectory = useMemo(() => {
    const shelters = effectivePlaces.filter(
      (p): p is ShelterPlace => p.category === 'shelters'
    );
    const savedAtIso = simulateStaleCache
      ? new Date(clockTick - 3 * 60 * 60000).toISOString()
      : cachedShelters.savedAtIso;
    return {
      ...cachedShelters,
      shelters,
      savedAtIso,
    };
  }, [cachedShelters, effectivePlaces, simulateStaleCache, clockTick]);

  const shelterFreshness = useMemo(
    () =>
      evaluateCacheFreshness(
        effectiveCachedShelters.savedAtIso,
        new Date(clockTick)
      ),
    [effectiveCachedShelters.savedAtIso, clockTick]
  );

  const contactsFreshness = useMemo(
    () =>
      evaluateCacheFreshness(cachedContacts.savedAtIso, new Date(clockTick)),
    [cachedContacts.savedAtIso, clockTick]
  );

  const openShelterCount = useMemo(
    () =>
      effectivePlaces.filter(
        (p) =>
          p.category === 'shelters' && p.status === 'open' && p.availableBeds > 0
      ).length,
    [effectivePlaces]
  );

  const trustedSosContactsCount = useMemo(
    () =>
      cachedContacts.contacts.filter((c) => Boolean(c.isTrustedSosContact))
        .length,
    [cachedContacts.contacts]
  );

  const activeFailureNotices = useMemo(
    () =>
      buildActiveFailureNotices({
        isOffline,
        hasGoogleMapsKey,
        locationPermission,
        cacheFreshness: shelterFreshness,
        routeStatus: routePlan?.status ?? null,
        openShelterCount,
        isBackendConfigured: defaultResqBackend.isConfigured,
        trustedSosContactsCount,
        failedReportUploadMessage: lastReportUploadError,
      }),
    [
      isOffline,
      hasGoogleMapsKey,
      locationPermission,
      shelterFreshness,
      routePlan?.status,
      openShelterCount,
      trustedSosContactsCount,
      lastReportUploadError,
    ]
  );

  const manualStartOptions = useMemo(
    () => SAMPLE_INTERSECTIONS.filter((n) => n.isManualStartOption),
    []
  );

  const filteredPlaces = useMemo(
    () => filterPlaces(effectivePlaces, filters, searchQuery),
    [effectivePlaces, filters, searchQuery]
  );

  const categoryCounts = useMemo(
    () => countPlacesByCategory(effectivePlaces, searchQuery),
    [effectivePlaces, searchQuery]
  );

  const selectedPlace = useMemo(
    () => effectivePlaces.find((p) => p.id === selectedPlaceId) ?? null,
    [effectivePlaces, selectedPlaceId]
  );

  const activeOrigin = userLocation?.location ?? DEFAULT_REFERENCE_LOCATION;
  const activeOriginLabel =
    userLocation?.label ?? 'Central Bus Stand (sample center)';

  const activeRoute = useMemo(() => {
    if (!routePlan || routePlan.status !== 'ok') return null;
    if (selectedRouteVariant === 'alternate' && routePlan.alternateRoute) {
      return routePlan.alternateRoute;
    }
    return routePlan.primaryRoute;
  }, [routePlan, selectedRouteVariant]);

  const secondaryRoute = useMemo(() => {
    if (
      !routePlan ||
      routePlan.status !== 'ok' ||
      !routePlan.primaryRoute ||
      !routePlan.alternateRoute
    ) {
      return null;
    }
    return selectedRouteVariant === 'alternate'
      ? routePlan.primaryRoute
      : routePlan.alternateRoute;
  }, [routePlan, selectedRouteVariant]);

  const effectivePlacesRef = useRef<MapPlace[]>(effectivePlaces);
  useEffect(() => {
    effectivePlacesRef.current = effectivePlaces;
  }, [effectivePlaces]);

  useEffect(() => {
    activeRouteRef.current = activeRoute;
  }, [activeRoute]);

  useEffect(() => {
    extraBlockedRef.current = extraBlockedRoadIds;
  }, [extraBlockedRoadIds]);

  useEffect(() => {
    navigationRef.current = navigation;
    if (navigation) {
      isMutedRef.current = navigation.isMuted;
    }
  }, [navigation]);

  useEffect(() => {
    return () => {
      stopSpokenGuidance();
    };
  }, []);

  const computeRoutePlan = useCallback(
    (
      target: RoutingTarget,
      originPoint: GeoPoint,
      originLabel: string,
      originNodeId: string | undefined,
      blockedIds: string[],
      recalculatedReason?: string,
      placesSource: MapPlace[] = effectivePlacesRef.current
    ): SafeRoutePlan | null => {
      if (!target) return null;
      if (target.mode === 'best') {
        return findBestSafeShelterRoute(
          originPoint,
          originLabel,
          originNodeId,
          SAMPLE_INTERSECTIONS,
          SAMPLE_ROAD_SEGMENTS,
          placesSource,
          { extraBlockedRoadIds: blockedIds, recalculatedReason }
        );
      }

      const shelter = placesSource.find(
        (p): p is ShelterPlace =>
          p.id === target.shelterId && p.category === 'shelters'
      );
      if (!shelter) return null;

      return calculateSafeRouteToShelter(
        originPoint,
        originLabel,
        originNodeId,
        shelter,
        SAMPLE_INTERSECTIONS,
        SAMPLE_ROAD_SEGMENTS,
        placesSource,
        { extraBlockedRoadIds: blockedIds, recalculatedReason }
      );
    },
    []
  );

  // Recalculate active route whenever the "All shelters full" demo toggle changes
  useEffect(() => {
    if (!routingTarget) return;
    const updated = computeRoutePlan(
      routingTarget,
      activeOrigin,
      activeOriginLabel,
      userLocation?.nodeId,
      extraBlockedRoadIds,
      undefined,
      effectivePlaces
    );
    setRoutePlan(updated);
    if (updated && updated.status !== 'ok') {
      stopSpokenGuidance();
      setNavigation(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulateAllSheltersFull]);

  const resetCameraToFullMap = () => {
    setZoom(DEFAULT_ZOOM);
    setPanX(0);
    setPanY(0);
    setBearing(0);
  };

  const focusMapOn = (xPct: number, yPct: number, nextZoom = 1.2) => {
    setZoom(nextZoom);
    setBearing(0);
    setPanX(clampPan((50 - xPct) * 3.2, nextZoom));
    setPanY(clampPan((50 - yPct) * 3.2, nextZoom));
  };

  const beginActiveNavigation = useCallback(
    (
      route: ComputedSafeRoute,
      mode: NavigationGuidanceMode,
      startPosition: GeoPoint,
      rerouteNotice: string | null = null
    ) => {
      const initialSample =
        mode === 'live_gps'
          ? evaluatePositionOnRoute(
              startPosition,
              route,
              SAMPLE_INTERSECTIONS,
              SAMPLE_ROAD_SEGMENTS
            )
          : interpolatePositionAlongRoute(
              route,
              0,
              SAMPLE_INTERSECTIONS,
              SAMPLE_ROAD_SEGMENTS
            );

      const firstStep = route.steps[initialSample.currentStepIndex] ?? route.steps[0];
      const spokenText = firstStep
        ? buildSpokenDirectionText(firstStep, rerouteNotice, language)
        : '';
      const muted = isMutedRef.current;

      if (spokenText) {
        speakGuidanceText(spokenText, {
          isMuted: muted,
          lang: language === 'kn' ? 'kn-IN' : 'en-US',
        });
      }

      setNavigation({
        isActive: true,
        mode,
        currentStepIndex: initialSample.currentStepIndex,
        currentPosition:
          mode === 'live_gps'
            ? startPosition
            : 'position' in initialSample
              ? initialSample.position
              : startPosition,
        headingDeg: initialSample.headingDeg,
        distanceTraveledMeters: initialSample.distanceTraveledMeters,
        distanceToNextTurnMeters: initialSample.distanceToNextTurnMeters,
        remainingDistanceMeters: initialSample.remainingDistanceMeters,
        remainingWalkMinutes: initialSample.remainingWalkMinutes,
        remainingDriveMinutes: initialSample.remainingDriveMinutes,
        traveledPoints: initialSample.traveledPoints,
        remainingPoints: initialSample.remainingPoints,
        isPaused: false,
        cameraMode: 'follow_heading',
        isMuted: muted,
        hasArrived: initialSample.hasArrived,
        rerouteNotice,
        lastSpokenText: spokenText,
        speakCount: 1,
      });
      setSelectedPlaceId(null);
      setViewMode('map');
      resetCameraToFullMap();
    },
    [language]
  );

  const handleStopNavigation = useCallback(() => {
    stopSpokenGuidance();
    setPendingNavStart(false);
    setNavigation(null);
    resetCameraToFullMap();
  }, []);

  const applyNavigationMovement = useCallback(
    (nextPosition: GeoPoint, sourceLabel: string) => {
      const currentRoute = activeRouteRef.current;
      const currentNav = navigationRef.current;
      if (!currentRoute || !currentNav || !currentNav.isActive) return;

      const progress = evaluatePositionOnRoute(
        nextPosition,
        currentRoute,
        SAMPLE_INTERSECTIONS,
        SAMPLE_ROAD_SEGMENTS
      );

      if (progress.isOffRoute) {
        const nearestNode =
          SAMPLE_INTERSECTIONS.find((n) => n.id === progress.nearestNodeId) ??
          SAMPLE_INTERSECTIONS[0];
        const rerouteReason = `Off-route near ${nearestNode.name}. Rerouted onto a safe sample road.`;

        let nextPlan = calculateSafeRouteToShelter(
          nextPosition,
          nearestNode.name,
          nearestNode.id,
          currentRoute.destinationShelter,
          SAMPLE_INTERSECTIONS,
          SAMPLE_ROAD_SEGMENTS,
          effectivePlacesRef.current,
          {
            extraBlockedRoadIds: extraBlockedRef.current,
            recalculatedReason: rerouteReason,
          }
        );

        if (nextPlan.status !== 'ok') {
          nextPlan = findBestSafeShelterRoute(
            nextPosition,
            nearestNode.name,
            nearestNode.id,
            SAMPLE_INTERSECTIONS,
            SAMPLE_ROAD_SEGMENTS,
            effectivePlacesRef.current,
            {
              extraBlockedRoadIds: extraBlockedRef.current,
              recalculatedReason: rerouteReason,
            }
          );
        }

        setRoutePlan(nextPlan);
        setSelectedRouteVariant('primary');

        if (nextPlan.status === 'ok' && nextPlan.primaryRoute) {
          const rerouted = nextPlan.primaryRoute;
          setRoutingTarget({
            mode: 'shelter',
            shelterId: rerouted.destinationShelter.id,
          });
          const reroutedStart = interpolatePositionAlongRoute(
            rerouted,
            0,
            SAMPLE_INTERSECTIONS,
            SAMPLE_ROAD_SEGMENTS
          );
          const firstStep = rerouted.steps[0];
          const spoken = firstStep
            ? buildSpokenDirectionText(firstStep, rerouteReason, language)
            : rerouteReason;
          speakGuidanceText(spoken, {
            isMuted: currentNav.isMuted,
            lang: language === 'kn' ? 'kn-IN' : 'en-US',
          });

          setNavigation((prev) =>
            prev
              ? {
                  ...prev,
                  currentStepIndex: 0,
                  currentPosition: reroutedStart.position,
                  headingDeg: reroutedStart.headingDeg,
                  distanceTraveledMeters: 0,
                  distanceToNextTurnMeters: reroutedStart.distanceToNextTurnMeters,
                  remainingDistanceMeters: reroutedStart.remainingDistanceMeters,
                  remainingWalkMinutes: reroutedStart.remainingWalkMinutes,
                  remainingDriveMinutes: reroutedStart.remainingDriveMinutes,
                  traveledPoints: reroutedStart.traveledPoints,
                  remainingPoints: reroutedStart.remainingPoints,
                  hasArrived: reroutedStart.hasArrived,
                  rerouteNotice: rerouteReason,
                  lastSpokenText: spoken,
                  speakCount: prev.speakCount + 1,
                }
              : null
          );
        } else {
          speakGuidanceText(nextPlan.explanation, {
            isMuted: currentNav.isMuted,
            lang: language === 'kn' ? 'kn-IN' : 'en-US',
          });
          setNavigation(null);
        }
        return;
      }

      const stepChanged =
        progress.currentStepIndex !== currentNav.currentStepIndex ||
        (progress.hasArrived && !currentNav.hasArrived);

      const nextStep = currentRoute.steps[progress.currentStepIndex];
      let nextSpoken = currentNav.lastSpokenText;
      let nextSpeakCount = currentNav.speakCount;

      if (stepChanged && nextStep) {
        nextSpoken = buildSpokenDirectionText(nextStep, null, language);
        speakGuidanceText(nextSpoken, {
          isMuted: currentNav.isMuted,
          lang: language === 'kn' ? 'kn-IN' : 'en-US',
        });
        nextSpeakCount += 1;
      }

      setNavigation((prev) =>
        prev
          ? {
              ...prev,
              currentStepIndex: progress.currentStepIndex,
              currentPosition: nextPosition,
              headingDeg: progress.headingDeg,
              distanceTraveledMeters: progress.distanceTraveledMeters,
              distanceToNextTurnMeters: progress.distanceToNextTurnMeters,
              remainingDistanceMeters: progress.remainingDistanceMeters,
              remainingWalkMinutes: progress.remainingWalkMinutes,
              remainingDriveMinutes: progress.remainingDriveMinutes,
              traveledPoints: progress.traveledPoints,
              remainingPoints: progress.remainingPoints,
              hasArrived: progress.hasArrived,
              rerouteNotice: stepChanged ? null : prev.rerouteNotice,
              lastSpokenText: nextSpoken,
              speakCount: nextSpeakCount,
            }
          : null
      );

      if (currentNav.mode === 'live_gps') {
        setUserLocation({
          label: sourceLabel,
          source: 'gps',
          location: nextPosition,
        });
      }
    },
    [language]
  );

  // Continuous smooth Google Maps-style demo navigation movement loop (250ms smooth tick)
  useEffect(() => {
    if (
      !navigation?.isActive ||
      navigation.mode !== 'simulated_demo' ||
      navigation.isPaused ||
      navigation.hasArrived
    ) {
      return;
    }

    const TICK_MS = 250;
    const METERS_PER_TICK = 18; // ~72 m/s preview speed so turns & countdowns unfold smoothly

    const timer = window.setInterval(() => {
      const currentRoute = activeRouteRef.current;
      const currentNav = navigationRef.current;
      if (
        !currentRoute ||
        !currentNav ||
        !currentNav.isActive ||
        currentNav.isPaused ||
        currentNav.hasArrived
      ) {
        return;
      }

      const nextTraveled = currentNav.distanceTraveledMeters + METERS_PER_TICK;
      const sample = interpolatePositionAlongRoute(
        currentRoute,
        nextTraveled,
        SAMPLE_INTERSECTIONS,
        SAMPLE_ROAD_SEGMENTS
      );

      const stepChanged =
        sample.currentStepIndex !== currentNav.currentStepIndex ||
        (sample.hasArrived && !currentNav.hasArrived);

      let nextSpoken = currentNav.lastSpokenText;
      let nextSpeakCount = currentNav.speakCount;

      if (stepChanged) {
        const nextStep = currentRoute.steps[sample.currentStepIndex];
        if (nextStep) {
          nextSpoken = buildSpokenDirectionText(nextStep, null, language);
          speakGuidanceText(nextSpoken, {
            isMuted: currentNav.isMuted,
            lang: language === 'kn' ? 'kn-IN' : 'en-US',
          });
          nextSpeakCount += 1;
        }
      }

      setNavigation((prev) =>
        prev
          ? {
              ...prev,
              currentStepIndex: sample.currentStepIndex,
              currentPosition: sample.position,
              headingDeg: sample.headingDeg,
              distanceTraveledMeters: sample.distanceTraveledMeters,
              distanceToNextTurnMeters: sample.distanceToNextTurnMeters,
              remainingDistanceMeters: sample.remainingDistanceMeters,
              remainingWalkMinutes: sample.remainingWalkMinutes,
              remainingDriveMinutes: sample.remainingDriveMinutes,
              traveledPoints: sample.traveledPoints,
              remainingPoints: sample.remainingPoints,
              hasArrived: sample.hasArrived,
              rerouteNotice: stepChanged ? null : prev.rerouteNotice,
              lastSpokenText: nextSpoken,
              speakCount: nextSpeakCount,
            }
          : null
      );
    }, TICK_MS);

    return () => {
      window.clearInterval(timer);
    };
  }, [
    navigation?.isActive,
    navigation?.mode,
    navigation?.isPaused,
    navigation?.hasArrived,
    language,
  ]);

  // Live GPS tracking while active navigation runs in 'live_gps' mode
  useEffect(() => {
    if (!navigation?.isActive || navigation.mode !== 'live_gps') return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const projected = projectCoordinatesToSchematic(
          position.coords.latitude,
          position.coords.longitude
        );
        applyNavigationMovement(projected, 'Current GPS position');
      },
      () => {
        setNavigation((prev) =>
          prev
            ? {
                ...prev,
                mode: 'simulated_demo',
                rerouteNotice:
                  'Live GPS signal became unavailable. Switched to simulated demo guidance — not real emergency navigation.',
              }
            : null
        );
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [navigation?.isActive, navigation?.mode, applyNavigationMovement]);

  // Immediately speak and refresh active route direction when switching English <-> Kannada mid-navigation
  const prevNavLangRef = useRef<AppLanguage>(language);
  useEffect(() => {
    if (prevNavLangRef.current === language) return;
    prevNavLangRef.current = language;
    const currentNav = navigationRef.current;
    const currentRoute = activeRouteRef.current;
    if (!currentNav?.isActive || !currentRoute) return;
    const step =
      currentRoute.steps[
        Math.min(currentNav.currentStepIndex, currentRoute.steps.length - 1)
      ];
    if (!step) return;
    const localizedSpoken = buildSpokenDirectionText(step, null, language);
    if (!currentNav.isMuted) {
      speakGuidanceText(localizedSpoken, {
        isMuted: false,
        lang: language === 'kn' ? 'kn-IN' : 'en-US',
      });
    }
    setNavigation((prev) =>
      prev
        ? {
            ...prev,
            lastSpokenText: localizedSpoken,
            speakCount: prev.speakCount + 1,
          }
        : null
    );
  }, [language]);

  // --- Phase 4 Offline Cache & Contacts Handlers ---

  const handleRefreshOfflineCache = () => {
    if (isOffline) return;
    const now = new Date();
    const refreshed = saveShelterDirectoryToCache(BASE_SAMPLE_SHELTERS, now);
    setCachedShelters(refreshed);
    setSimulateStaleCache(false);
    setClockTick(now.getTime());
  };

  const handleSaveContacts = (nextContacts: EmergencyContact[]) => {
    const now = new Date();
    const saved = saveEmergencyContactsToCache(nextContacts, now);
    setCachedContacts(saved);
    setClockTick(now.getTime());
    updateSosState((prev) => {
      const currentActive = getActiveResidentSos(prev.requests);
      if (!currentActive) return prev;
      return {
        ...prev,
        requests: updateSosOptionalDetails(
          prev.requests,
          currentActive.id,
          { contacts: nextContacts, isOffline },
          now
        ),
      };
    });
  };

  const handleResetContacts = () => {
    const now = new Date();
    const saved = saveEmergencyContactsToCache(DEFAULT_PLACEHOLDER_CONTACTS, now);
    setCachedContacts(saved);
    setClockTick(now.getTime());
    updateSosState((prev) => {
      const currentActive = getActiveResidentSos(prev.requests);
      if (!currentActive) return prev;
      return {
        ...prev,
        requests: updateSosOptionalDetails(
          prev.requests,
          currentActive.id,
          { contacts: DEFAULT_PLACEHOLDER_CONTACTS, isOffline },
          now
        ),
      };
    });
  };

  const handleResetAllSimulations = () => {
    setSimulateOffline(false);
    setSimulateStaleCache(false);
    setSimulateAllSheltersFull(false);
    setSimulateMissingMapKey(false);
    setClockTick(Date.now());
  };

  // --- Map, Routing & Navigation Handlers ---

  const handleToggleFilter = (category: PlaceCategory) => {
    setFilters((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilters({ shelters: true, hazards: true, safeAreas: true });
  };

  const handleSelectPlace = (place: MapPlace, switchToMap = false) => {
    setSelectedPlaceId(place.id);
    if (switchToMap) {
      setViewMode('map');
      focusMapOn(place.location.x, place.location.y, 1.2);
    }
  };

  const handleRecenter = () => {
    setBearing(0);
    if (navigation?.isActive) {
      focusMapOn(
        navigation.currentPosition.x,
        navigation.currentPosition.y,
        1.1
      );
      return;
    }
    if (routePlan && activeRoute) {
      resetCameraToFullMap();
      return;
    }
    if (userLocation) {
      focusMapOn(userLocation.location.x, userLocation.location.y, 1.1);
    } else {
      resetCameraToFullMap();
    }
  };

  const handleRouteToShelter = (shelter: ShelterPlace) => {
    handleStopNavigation();
    const nextTarget: RoutingTarget = {
      mode: 'shelter',
      shelterId: shelter.id,
    };
    const plan = computeRoutePlan(
      nextTarget,
      activeOrigin,
      activeOriginLabel,
      userLocation?.nodeId,
      extraBlockedRoadIds
    );
    setRoutingTarget(nextTarget);
    setRoutePlan(plan);
    setSelectedRouteVariant('primary');
    setSelectedPlaceId(null);
    setViewMode('map');
    resetCameraToFullMap();
  };

  const handleFindSafestShelter = () => {
    handleStopNavigation();
    const nextTarget: RoutingTarget = { mode: 'best' };
    const plan = computeRoutePlan(
      nextTarget,
      activeOrigin,
      activeOriginLabel,
      userLocation?.nodeId,
      extraBlockedRoadIds
    );
    setRoutingTarget(nextTarget);
    setRoutePlan(plan);
    setSelectedRouteVariant('primary');
    setSelectedPlaceId(null);
    setViewMode('map');
    resetCameraToFullMap();
  };

  const handleSimulateBlockage = () => {
    if (!activeRoute || activeRoute.roadSegmentIds.length === 0) return;

    const currentStepIdx = navigation?.isActive
      ? Math.min(
          navigation.currentStepIndex,
          activeRoute.roadSegmentIds.length - 1
        )
      : Math.floor(activeRoute.roadSegmentIds.length / 2);

    const segmentIdToBlock = activeRoute.roadSegmentIds[currentStepIdx];
    const blockedSegment = SAMPLE_ROAD_SEGMENTS.find(
      (r) => r.id === segmentIdToBlock
    );
    const nextBlocked = Array.from(
      new Set([...extraBlockedRoadIds, segmentIdToBlock])
    );
    const roadLabel = blockedSegment?.name ?? 'selected road';
    const reason = `Route recalculated — avoiding newly confirmed blockage on ${roadLabel}.`;

    const originPointForReroute = navigation?.isActive
      ? navigation.currentPosition
      : activeOrigin;
    const originNodeForReroute = navigation?.isActive
      ? undefined
      : userLocation?.nodeId;
    const originLabelForReroute = navigation?.isActive
      ? 'current position'
      : activeOriginLabel;

    const activeTarget: RoutingTarget = routingTarget ?? { mode: 'best' };
    let nextPlan = computeRoutePlan(
      activeTarget,
      originPointForReroute,
      originLabelForReroute,
      originNodeForReroute,
      nextBlocked,
      reason
    );

    if (
      navigation?.isActive &&
      nextPlan &&
      nextPlan.status !== 'ok' &&
      activeTarget.mode === 'shelter'
    ) {
      const fallbackPlan = findBestSafeShelterRoute(
        originPointForReroute,
        originLabelForReroute,
        originNodeForReroute,
        SAMPLE_INTERSECTIONS,
        SAMPLE_ROAD_SEGMENTS,
        effectivePlacesRef.current,
        {
          extraBlockedRoadIds: nextBlocked,
          recalculatedReason: `Confirmed blockage on ${roadLabel} closed the previous route. Rerouted to the safest reachable open shelter.`,
        }
      );
      if (fallbackPlan.status === 'ok' && fallbackPlan.primaryRoute) {
        nextPlan = fallbackPlan;
        setRoutingTarget({
          mode: 'shelter',
          shelterId: fallbackPlan.primaryRoute.destinationShelter.id,
        });
      }
    }

    setExtraBlockedRoadIds(nextBlocked);
    setRoutePlan(nextPlan);
    setSelectedRouteVariant('primary');

    if (navigation?.isActive) {
      if (nextPlan?.status === 'ok' && nextPlan.primaryRoute) {
        const rerouted = nextPlan.primaryRoute;
        const reroutedStart = interpolatePositionAlongRoute(
          rerouted,
          0,
          SAMPLE_INTERSECTIONS,
          SAMPLE_ROAD_SEGMENTS
        );
        const notice = nextPlan.recalculatedReason ?? reason;
        const firstStep = rerouted.steps[0];
        const spoken = firstStep
          ? buildSpokenDirectionText(firstStep, notice, language)
          : notice;
        speakGuidanceText(spoken, {
          isMuted: navigation.isMuted,
          lang: language === 'kn' ? 'kn-IN' : 'en-US',
        });
        setNavigation((prev) =>
          prev
            ? {
                ...prev,
                currentStepIndex: 0,
                currentPosition: reroutedStart.position,
                headingDeg: reroutedStart.headingDeg,
                distanceTraveledMeters: 0,
                distanceToNextTurnMeters: reroutedStart.distanceToNextTurnMeters,
                remainingDistanceMeters: reroutedStart.remainingDistanceMeters,
                remainingWalkMinutes: reroutedStart.remainingWalkMinutes,
                remainingDriveMinutes: reroutedStart.remainingDriveMinutes,
                traveledPoints: reroutedStart.traveledPoints,
                remainingPoints: reroutedStart.remainingPoints,
                hasArrived: reroutedStart.hasArrived,
                rerouteNotice: notice,
                lastSpokenText: spoken,
                speakCount: prev.speakCount + 1,
              }
            : null
        );
      } else if (nextPlan) {
        speakGuidanceText(nextPlan.explanation, {
          isMuted: navigation.isMuted,
          lang: language === 'kn' ? 'kn-IN' : 'en-US',
        });
        setNavigation(null);
      }
    }
  };

  const handleResetBlockages = () => {
    const nextBlocked: string[] = [];
    setExtraBlockedRoadIds(nextBlocked);
    if (routingTarget) {
      const originPoint = navigation?.isActive
        ? navigation.currentPosition
        : activeOrigin;
      const originLabel = navigation?.isActive
        ? 'current position'
        : activeOriginLabel;
      const originNode = navigation?.isActive ? undefined : userLocation?.nodeId;

      const nextPlan = computeRoutePlan(
        routingTarget,
        originPoint,
        originLabel,
        originNode,
        nextBlocked,
        'Demo blockages cleared — showing standard safe route.'
      );
      setRoutePlan(nextPlan);
      setSelectedRouteVariant('primary');

      if (
        navigation?.isActive &&
        nextPlan?.status === 'ok' &&
        nextPlan.primaryRoute
      ) {
        const nextRoute = nextPlan.primaryRoute;
        const resetStart = interpolatePositionAlongRoute(
          nextRoute,
          0,
          SAMPLE_INTERSECTIONS,
          SAMPLE_ROAD_SEGMENTS
        );
        const firstStep = nextRoute.steps[0];
        const spoken = firstStep
          ? buildSpokenDirectionText(firstStep, 'Demo blockages cleared.', language)
          : 'Demo blockages cleared.';
        speakGuidanceText(spoken, {
          isMuted: navigation.isMuted,
          lang: language === 'kn' ? 'kn-IN' : 'en-US',
        });
        setNavigation((prev) =>
          prev
            ? {
                ...prev,
                currentStepIndex: 0,
                currentPosition: resetStart.position,
                headingDeg: resetStart.headingDeg,
                distanceTraveledMeters: 0,
                distanceToNextTurnMeters: resetStart.distanceToNextTurnMeters,
                remainingDistanceMeters: resetStart.remainingDistanceMeters,
                remainingWalkMinutes: resetStart.remainingWalkMinutes,
                remainingDriveMinutes: resetStart.remainingDriveMinutes,
                traveledPoints: resetStart.traveledPoints,
                remainingPoints: resetStart.remainingPoints,
                hasArrived: resetStart.hasArrived,
                rerouteNotice:
                  'Demo blockages cleared — showing standard safe route.',
                lastSpokenText: spoken,
                speakCount: prev.speakCount + 1,
              }
            : null
        );
      }
    }
  };

  const handleCloseRoutePanel = () => {
    handleStopNavigation();
    setRoutePlan(null);
    setRoutingTarget(null);
    setSelectedRouteVariant('primary');
  };

  const handleStartNavigationClick = () => {
    if (!activeRoute) return;

    if (locationPermission === 'granted' && userLocation?.source === 'gps') {
      beginActiveNavigation(activeRoute, 'live_gps', userLocation.location);
      return;
    }

    if (locationPermission === 'manual' && userLocation) {
      const startPos =
        getStepLocationOnRoute(activeRoute, 0, SAMPLE_INTERSECTIONS) ??
        userLocation.location;
      beginActiveNavigation(activeRoute, 'simulated_demo', startPos);
      return;
    }

    if (locationPermission === 'denied') {
      setPendingNavStart(true);
      setManualModalReason(
        'Location permission was denied or is unavailable. Pick a manual demo starting point to preview simulated navigation (not real emergency guidance).'
      );
      setManualModalOpen(true);
      return;
    }

    setPendingNavStart(true);
    requestDeviceLocation(true);
  };

  const handleToggleMute = () => {
    setNavigation((prev) => {
      if (!prev) return null;
      const nextMuted = !prev.isMuted;
      isMutedRef.current = nextMuted;
      if (nextMuted) {
        stopSpokenGuidance();
      }
      return { ...prev, isMuted: nextMuted };
    });
  };

  const handleRepeatDirection = () => {
    if (!navigation || !activeRoute || navigation.isMuted) return;
    const step =
      activeRoute.steps[
        Math.min(navigation.currentStepIndex, activeRoute.steps.length - 1)
      ];
    if (!step) return;
    const spoken = buildSpokenDirectionText(step, null, language);
    speakGuidanceText(spoken, {
      isMuted: false,
      lang: language === 'kn' ? 'kn-IN' : 'en-US',
    });
    setNavigation((prev) =>
      prev
        ? {
            ...prev,
            lastSpokenText: spoken,
            speakCount: prev.speakCount + 1,
          }
        : null
    );
  };

  const handleAdvanceDemoStep = () => {
    if (!navigation || !activeRoute || navigation.hasArrived) return;
    const nextNodeIndex = Math.min(
      navigation.currentStepIndex + 1,
      activeRoute.nodeIds.length - 1
    );
    const targetDistance = getCumulativeDistanceAtStep(
      activeRoute,
      nextNodeIndex,
      SAMPLE_ROAD_SEGMENTS
    );
    const sample = interpolatePositionAlongRoute(
      activeRoute,
      targetDistance,
      SAMPLE_INTERSECTIONS,
      SAMPLE_ROAD_SEGMENTS
    );
    const nextStep = activeRoute.steps[sample.currentStepIndex];
    const spoken = nextStep
      ? buildSpokenDirectionText(nextStep, null, language)
      : navigation.lastSpokenText;
    if (nextStep) {
      speakGuidanceText(spoken, {
        isMuted: navigation.isMuted,
        lang: language === 'kn' ? 'kn-IN' : 'en-US',
      });
    }
    setNavigation((prev) =>
      prev
        ? {
            ...prev,
            currentStepIndex: sample.currentStepIndex,
            currentPosition: sample.position,
            headingDeg: sample.headingDeg,
            distanceTraveledMeters: sample.distanceTraveledMeters,
            distanceToNextTurnMeters: sample.distanceToNextTurnMeters,
            remainingDistanceMeters: sample.remainingDistanceMeters,
            remainingWalkMinutes: sample.remainingWalkMinutes,
            remainingDriveMinutes: sample.remainingDriveMinutes,
            traveledPoints: sample.traveledPoints,
            remainingPoints: sample.remainingPoints,
            hasArrived: sample.hasArrived,
            rerouteNotice: null,
            lastSpokenText: spoken,
            speakCount: prev.speakCount + 1,
          }
        : null
    );
  };

  const handleToggleNavPause = () => {
    setNavigation((prev) => (prev ? { ...prev, isPaused: !prev.isPaused } : null));
  };

  const handleToggleNavCompassMode = () => {
    setNavigation((prev) =>
      prev
        ? {
            ...prev,
            cameraMode:
              prev.cameraMode === 'follow_heading'
                ? 'follow_north'
                : 'follow_heading',
          }
        : null
    );
  };

  const handleToggleNavOverview = () => {
    setNavigation((prev) =>
      prev
        ? {
            ...prev,
            cameraMode:
              prev.cameraMode === 'overview' ? 'follow_heading' : 'overview',
          }
        : null
    );
  };

  const handleRecenterNavFollow = () => {
    setNavigation((prev) =>
      prev ? { ...prev, cameraMode: 'follow_heading' } : null
    );
  };

  const handleUserPanAwayDuringNav = () => {
    setNavigation((prev) =>
      prev && prev.cameraMode !== 'free'
        ? { ...prev, cameraMode: 'free' }
        : prev
    );
  };

  const handleSimulateOffRoute = () => {
    if (!navigation || !activeRoute) return;
    const offRouteNode = findDemoOffRouteIntersection(
      activeRoute,
      SAMPLE_INTERSECTIONS,
      navigation.currentStepIndex
    );
    if (!offRouteNode) return;
    applyNavigationMovement(offRouteNode.location, offRouteNode.name);
  };

  const recomputeRouteForNewOrigin = (
    nextLocation: UserStartingLocation,
    autoStartMode?: NavigationGuidanceMode
  ) => {
    if (!routingTarget) return;
    const updatedPlan = computeRoutePlan(
      routingTarget,
      nextLocation.location,
      nextLocation.label,
      nextLocation.nodeId,
      extraBlockedRoadIds,
      `Route updated from starting location (${nextLocation.label}).`
    );
    setRoutePlan(updatedPlan);
    setSelectedRouteVariant('primary');

    if (
      updatedPlan?.status === 'ok' &&
      updatedPlan.primaryRoute &&
      (autoStartMode || navigation?.isActive)
    ) {
      const modeToUse = autoStartMode ?? navigation?.mode ?? 'simulated_demo';
      beginActiveNavigation(
        updatedPlan.primaryRoute,
        modeToUse,
        nextLocation.location,
        `Starting from ${nextLocation.label}.`
      );
    }
  };

  const requestDeviceLocation = (forNavigation = false) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationPermission('denied');
      setManualModalReason(
        forNavigation
          ? 'Device location is unavailable in this browser. Pick a manual demo starting point for simulated guidance (not real emergency navigation).'
          : 'Device location is not available in this browser. Pick a sample intersection below to set a manual starting location.'
      );
      setManualModalOpen(true);
      return;
    }

    setLocationPermission('requesting');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const projected = projectCoordinatesToSchematic(
          position.coords.latitude,
          position.coords.longitude
        );
        const nextUserLoc: UserStartingLocation = {
          label: 'Current GPS position',
          source: 'gps',
          location: projected,
        };
        setLocationPermission('granted');
        setUserLocation(nextUserLoc);
        setManualModalOpen(false);
        setViewMode('map');

        if (forNavigation || pendingNavStart) {
          setPendingNavStart(false);
          recomputeRouteForNewOrigin(nextUserLoc, 'live_gps');
        } else {
          recomputeRouteForNewOrigin(nextUserLoc);
          focusMapOn(projected.x, projected.y, 1.15);
        }
      },
      () => {
        setLocationPermission('denied');
        setManualModalReason(
          forNavigation || pendingNavStart
            ? 'Location permission was denied or could not be read. Choose a manual demo starting point below to preview simulated guidance (not real emergency navigation).'
            : 'Location permission was denied or could not be read. You can choose a manual starting location on the sample map instead.'
        );
        setManualModalOpen(true);
      },
      { enableHighAccuracy: false, timeout: 2500, maximumAge: 60000 }
    );
  };

  const handleMyLocationClick = () => {
    if (userLocation) {
      setViewMode('map');
      focusMapOn(userLocation.location.x, userLocation.location.y, 1.15);
      return;
    }
    requestDeviceLocation(false);
  };

  const handleSelectManualIntersection = (intersection: RoadIntersection) => {
    const nextUserLoc: UserStartingLocation = {
      label: intersection.name,
      source: 'manual',
      location: intersection.location,
      nodeId: intersection.id,
    };
    setLocationPermission('manual');
    setUserLocation(nextUserLoc);
    setManualModalOpen(false);
    setViewMode('map');

    if (pendingNavStart || navigation?.isActive) {
      setPendingNavStart(false);
      recomputeRouteForNewOrigin(nextUserLoc, 'simulated_demo');
    } else {
      recomputeRouteForNewOrigin(nextUserLoc);
      focusMapOn(intersection.location.x, intersection.location.y, 1.15);
    }
  };

  const handleSetPlaceAsManualStart = (place: MapPlace) => {
    const nextUserLoc: UserStartingLocation = {
      label: place.name,
      source: 'manual',
      location: place.location,
      nodeId: place.nearestNodeId,
    };
    setLocationPermission('manual');
    setUserLocation(nextUserLoc);
    setViewMode('map');
    recomputeRouteForNewOrigin(
      nextUserLoc,
      navigation?.isActive ? 'simulated_demo' : undefined
    );
    focusMapOn(place.location.x, place.location.y, 1.15);
  };

  const openChangeManualStartModal = () => {
    setManualModalReason(
      navigation?.isActive
        ? 'Choose a manual demo starting point to restart simulated guidance (not real emergency navigation).'
        : 'Choose any sample neighborhood intersection as your starting location.'
    );
    setManualModalOpen(true);
  };

  // --- Emergency Alerts derived state & handlers ---
  const monitoredAreaIds = useMemo(
    () =>
      [areaSelection.primaryAreaId, ...areaSelection.watchedAreaIds].filter(
        Boolean
      ),
    [areaSelection.primaryAreaId, areaSelection.watchedAreaIds]
  );

  const areaById = useMemo(
    () => new Map(SAMPLE_VILLAGE_AREAS.map((a) => [a.id, a])),
    []
  );

  const filteredAlerts = useMemo(
    () =>
      filterEmergencyAlerts({
        alerts: alertsCache.alerts,
        filterMode: alertFilterMode,
        monitoredAreaIds,
        language,
      }),
    [alertsCache.alerts, alertFilterMode, monitoredAreaIds, language]
  );

  const unreadAlertsCount = useMemo(
    () => countUnreadActiveAlerts(alertsCache.alerts, alertsCache.readAlertIds),
    [alertsCache.alerts, alertsCache.readAlertIds]
  );

  const alertFreshness = useMemo(() => {
    const effectiveCheckedIso =
      simulateStaleAlerts || simulateStaleCache
        ? new Date(clockTick - 48 * 60_000).toISOString()
        : alertsCache.lastCheckedIso;
    return evaluateAlertFreshness(effectiveCheckedIso, new Date(clockTick));
  }, [alertsCache.lastCheckedIso, simulateStaleAlerts, simulateStaleCache, clockTick]);

  const selectedAlert: EmergencyAlert | null = useMemo(() => {
    if (!selectedAlertId) return null;
    return alertsCache.alerts.find((a) => a.id === selectedAlertId) ?? null;
  }, [alertsCache.alerts, selectedAlertId]);

  const desktopDetailAlert: EmergencyAlert | null = useMemo(() => {
    if (selectedAlert) return selectedAlert;
    return filteredAlerts[0] ?? null;
  }, [selectedAlert, filteredAlerts]);

  const focusedMapAlert: EmergencyAlert | null = useMemo(() => {
    if (!focusedMapAlertId) return null;
    return alertsCache.alerts.find((a) => a.id === focusedMapAlertId) ?? null;
  }, [alertsCache.alerts, focusedMapAlertId]);

  const handleSelectAlert = (alert: EmergencyAlert) => {
    setSelectedAlertId(alert.id);
    if (!alertsCache.readAlertIds.includes(alert.id)) {
      const updated = saveAlertsCache({
        ...alertsCache,
        readAlertIds: [...alertsCache.readAlertIds, alert.id],
      });
      setAlertsCache(updated);
    }
  };

  const handleStopAlertSpeech = () => {
    stopSpokenGuidance();
    setSpeakingAlertId(null);
  };

  const handleListenAlert = (alert: EmergencyAlert) => {
    if (isAlertVoiceMuted) {
      setIsAlertVoiceMuted(false);
    }
    const area = areaById.get(alert.areaId);
    const areaName = area
      ? language === 'kn'
        ? area.nameKn
        : area.nameEn
      : alert.areaId;
    const script = buildSpokenAlertScript(alert, language, areaName);
    const started = speakGuidanceText(script, {
      isMuted: false,
      lang: language === 'kn' ? 'kn-IN' : 'en-US',
    });
    setSpeakingAlertId(started ? alert.id : null);
  };

  const handleToggleAlertMute = () => {
    setIsAlertVoiceMuted((prev) => {
      const next = !prev;
      if (next) {
        stopSpokenGuidance();
        setSpeakingAlertId(null);
      }
      return next;
    });
  };

  const handleOpenAlertOnMap = (alert: EmergencyAlert) => {
    handleStopAlertSpeech();
    setFocusedMapAlertId(alert.id);
    setViewMode('map');
    setFilters((prev) => ({ ...prev, hazards: true, shelters: true }));
    if (alert.linkedPlaceId) {
      setSelectedPlaceId(alert.linkedPlaceId);
    } else {
      setSelectedPlaceId(null);
    }
    focusMapOn(alert.mapFocusPoint.x, alert.mapFocusPoint.y, 1.35);
  };

  const handleSelectPrimaryVillage = (areaId: string) => {
    const nextWatched = areaSelection.watchedAreaIds.filter(
      (id) => id !== areaId
    );
    const saved = saveAreaSelection({
      primaryAreaId: areaId,
      watchedAreaIds: nextWatched,
      selectionSource: 'manual',
      savedAtIso: new Date().toISOString(),
    });
    setAreaSelection(saved);
    setAlertGpsMessage(null);
  };

  const handleClearPrimaryVillage = () => {
    const saved = saveAreaSelection({
      primaryAreaId: '',
      watchedAreaIds: [],
      selectionSource: 'manual',
      savedAtIso: new Date().toISOString(),
    });
    setAreaSelection(saved);
    setAlertGpsMessage(null);
  };

  const handleToggleWatchedVillage = (areaId: string) => {
    if (areaId === areaSelection.primaryAreaId) return;
    const exists = areaSelection.watchedAreaIds.includes(areaId);
    const nextWatched = exists
      ? areaSelection.watchedAreaIds.filter((id) => id !== areaId)
      : [...areaSelection.watchedAreaIds, areaId].slice(0, 2);
    const saved = saveAreaSelection({
      ...areaSelection,
      watchedAreaIds: nextWatched,
      savedAtIso: new Date().toISOString(),
    });
    setAreaSelection(saved);
  };

  const handleUseGpsForVillage = () => {
    setAlertGpsMessage(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationPermission('denied');
      setAlertGpsMessage(
        language === 'kn'
          ? 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ GPS ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗಿನ ಪಟ್ಟಿಯಿಂದ ನಿಮ್ಮ ಗ್ರಾಮವನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
          : 'GPS is unavailable in this browser. Pick your Village or Gram Panchayat from the list below.'
      );
      return;
    }

    setLocationPermission('requesting');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocationPermission('granted');
        const nearest = findNearestVillageArea(
          pos.coords.latitude,
          pos.coords.longitude,
          SAMPLE_VILLAGE_AREAS
        );
        if (nearest) {
          const saved = saveAreaSelection({
            primaryAreaId: nearest.id,
            watchedAreaIds: areaSelection.watchedAreaIds.filter(
              (id) => id !== nearest.id
            ),
            selectionSource: 'gps',
            savedAtIso: new Date().toISOString(),
          });
          setAreaSelection(saved);
          setAlertGpsMessage(
            language === 'kn'
              ? `GPS ಮೂಲಕ ಹತ್ತಿರದ ಪ್ರದೇಶ ಆಯ್ಕೆಯಾಗಿದೆ: ${nearest.nameKn}`
              : `Matched closest sample area via GPS: ${nearest.nameEn}`
          );
        }
      },
      () => {
        setLocationPermission('denied');
        setAlertGpsMessage(
          language === 'kn'
            ? 'ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಕೆಳಗಿನ ಪಟ್ಟಿಯಿಂದ ನಿಮ್ಮ ಗ್ರಾಮ ಅಥವಾ ಪಂಚಾಯತ್ ಆಯ್ಕೆಮಾಡಿ.'
            : 'Location permission was denied or unavailable. Choose your Village or Gram Panchayat from the list below.'
        );
      },
      { enableHighAccuracy: false, timeout: 2500, maximumAge: 60000 }
    );
  };

  const handleRefreshAlerts = () => {
    if (isOffline) return;
    setSimulateStaleAlerts(false);
    const now = new Date();
    const updated = saveAlertsCache({
      ...alertsCache,
      lastCheckedIso: now.toISOString(),
    });
    setAlertsCache(updated);
    setClockTick(now.getTime());
  };

  const handleSimulateIncomingAlert = () => {
    const primary =
      areaById.get(areaSelection.primaryAreaId) ?? SAMPLE_VILLAGE_AREAS[0];
    const now = Date.now();
    const newAlert = createSimulatedIncomingDemoAlert(primary, now);
    const updated = saveAlertsCache({
      ...alertsCache,
      alerts: [newAlert, ...alertsCache.alerts],
      lastCheckedIso: new Date(now).toISOString(),
    });
    setAlertsCache(updated);
    setSelectedAlertId(newAlert.id);
    setClockTick(now);
  };

  const handleSimulateExpireTopAlert = () => {
    const activeTarget = filteredAlerts.find(
      (a) => a.lifecycleStatus !== 'expired'
    );
    if (!activeTarget) return;
    const nextAlerts = alertsCache.alerts.map((a) =>
      a.id === activeTarget.id
        ? {
            ...a,
            lifecycleStatus: 'expired' as const,
            expiresLabel: 'Ended (Demo)',
          }
        : a
    );
    const updated = saveAlertsCache({
      ...alertsCache,
      alerts: nextAlerts,
    });
    setAlertsCache(updated);
  };

  const handleResetDemoAlerts = () => {
    handleStopAlertSpeech();
    setSimulateStaleAlerts(false);
    setSimulateOffline(false);
    const now = new Date();
    const fresh = saveAlertsCache({
      alerts: buildInitialDemoAlerts(now.getTime()),
      readAlertIds: [],
      lastCheckedIso: now.toISOString(),
      sourceNote: 'DEMO DATA — saved locally on this device',
    });
    setAlertsCache(fresh);
    setSelectedAlertId(null);
    setFocusedMapAlertId(null);
    setClockTick(now.getTime());
  };

  // --- Resident "Report a hazard" handlers (local demo data only) ---
  const createEmptyReportDraft = (): HazardReportDraft => ({
    category: null,
    incidentLocation: null,
    incidentLocationLabel: '',
    locationChosenBy: 'map_pin',
    description: '',
    privatePhoto: null,
    privateVideoClip: null,
  });

  const handleOpenReportHazard = () => {
    handleStopAlertSpeech();
    setSelectedPlaceId(null);
    setSelectedPendingReportId(null);
    setPinPickerActive(false);
    setReportGpsMessage(null);
    setReportModalStep('form');
    setReportModalOpen(true);
  };

  const handleCloseReportHazard = () => {
    setReportModalOpen(false);
    setPinPickerActive(false);
    setReportGpsMessage(null);
  };

  const handleStartMapPinPicker = () => {
    setReportModalOpen(false);
    setViewMode('map');
    setSelectedPlaceId(null);
    setSelectedPendingReportId(null);
    setPinPickerActive(true);
  };

  const handlePickIncidentPinOnMap = (point: GeoPoint) => {
    const label = describeIncidentLocation(point, SAMPLE_INTERSECTIONS);
    setReportDraft((prev) => ({
      ...prev,
      incidentLocation: point,
      incidentLocationLabel: label,
      locationChosenBy: 'map_pin',
    }));
    setReportGpsMessage(null);
  };

  const handleSelectManualLandmarkForReport = (intersection: RoadIntersection) => {
    setReportDraft((prev) => ({
      ...prev,
      incidentLocation: intersection.location,
      incidentLocationLabel: `At ${intersection.name}`,
      locationChosenBy: 'map_pin',
    }));
    setReportGpsMessage(null);
  };

  const handleRequestMyLocationForIncident = () => {
    setReportGpsMessage(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setReportGpsMessage(
        'Location is not available on this device. Tap "Place pin on map" or choose a nearby landmark manually.'
      );
      return;
    }

    setReportGpsRequesting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setReportGpsRequesting(false);
        const point = projectLatLngToGeoPoint(
          pos.coords.latitude,
          pos.coords.longitude
        );
        const label = describeIncidentLocation(point, SAMPLE_INTERSECTIONS);
        setReportDraft((prev) => ({
          ...prev,
          incidentLocation: point,
          incidentLocationLabel: label,
          locationChosenBy: 'gps_then_map',
        }));
        setReportGpsMessage(
          'Pin moved near your GPS location. If the hazard is somewhere else, tap "Adjust pin on map".'
        );
        if (pinPickerActive) {
          focusMapOn(point.x, point.y, Math.max(zoom, 1.2));
        }
      },
      () => {
        setReportGpsRequesting(false);
        setReportGpsMessage(
          'Location permission was denied or unavailable. You can always place the incident pin manually on the map.'
        );
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const handleConfirmPinPicker = () => {
    setPinPickerActive(false);
    setReportModalStep('form');
    setReportModalOpen(true);
  };

  const handleSaveReportDraft = () => {
    const savedDraft = buildDraftHazardReport(
      reportDraft,
      residentReports,
      new Date()
    );
    const exists = residentReports.some((r) => r.id === savedDraft.id);
    const nextReports = exists
      ? residentReports.map((r) => (r.id === savedDraft.id ? savedDraft : r))
      : [savedDraft, ...residentReports];
    setResidentReports(nextReports);
    persistHazardReports(nextReports);
    setReportModalOpen(false);
    setPinPickerActive(false);
    setReportDraft(createEmptyReportDraft());
    setSelectedMyReportId(savedDraft.id);
    setMyReportsStatusFilter('all');
    setViewMode('my_reports');
  };

  const handleSubmitResidentHazardReport = () => {
    const saved = buildSavedHazardReport(
      reportDraft,
      residentReports,
      new Date(),
      { isOffline }
    );
    const exists = residentReports.some((r) => r.id === saved.id);
    const nextReports = exists
      ? residentReports.map((r) => (r.id === saved.id ? saved : r))
      : [saved, ...residentReports];
    setResidentReports(nextReports);
    persistHazardReports(nextReports);
    setLastSavedReport(saved);
    setReportModalStep('confirmed');
  };

  const handleViewSavedPinOnMap = (report: ResidentHazardReport) => {
    setReportModalOpen(false);
    setPinPickerActive(false);
    setViewMode('map');
    setSelectedPlaceId(null);
    if (report.incidentLocation && report.status !== 'draft') {
      setSelectedPendingReportId(report.id);
      focusMapOn(report.incidentLocation.x, report.incidentLocation.y, 1.25);
    }
    setReportDraft(createEmptyReportDraft());
  };

  const handleOpenSavedInMyReports = (report: ResidentHazardReport) => {
    setReportModalOpen(false);
    setPinPickerActive(false);
    setReportDraft(createEmptyReportDraft());
    setMyReportsStatusFilter('all');
    setSelectedMyReportId(report.id);
    setViewMode('my_reports');
  };

  const handleResumeDraftReport = (report: ResidentHazardReport) => {
    setReportDraft({
      editingReportId: report.id,
      category: report.category,
      incidentLocation: report.incidentLocation,
      incidentLocationLabel:
        report.incidentLocation ? report.incidentLocationLabel : '',
      locationChosenBy: report.locationChosenBy,
      description: report.description,
      privatePhoto: report.privatePhoto,
      privateVideoClip: report.privateVideoClip,
    });
    setLastSavedReport(null);
    setReportGpsMessage(null);
    setReportModalStep('form');
    setReportModalOpen(true);
  };

  const handleChangeDemoReportStatus = (
    reportId: string,
    nextStatus: HazardReportStatus
  ) => {
    const nextReports = updateDemoReportStatus(
      residentReports,
      reportId,
      nextStatus,
      new Date()
    );
    setResidentReports(nextReports);
    persistHazardReports(nextReports);
  };

  const handleDeleteLocalReport = (report: ResidentHazardReport) => {
    if (report.privatePhoto?.localMediaKey) {
      void deleteLocalReportMediaBlob(report.privatePhoto.localMediaKey);
    }
    if (report.privateVideoClip?.localMediaKey) {
      void deleteLocalReportMediaBlob(report.privateVideoClip.localMediaKey);
    }
    const nextReports = residentReports.filter((r) => r.id !== report.id);
    setResidentReports(nextReports);
    persistHazardReports(nextReports);
    if (selectedMyReportId === report.id) {
      setSelectedMyReportId(null);
    }
    if (selectedPendingReportId === report.id) {
      setSelectedPendingReportId(null);
    }
  };

  const handleCoordinatorReviewDecision = (input: {
    reportId: string;
    decision: CoordinatorReviewDecision;
    reviewerName: string;
    reviewerRole: string;
    reason: string;
  }) => {
    const nextReports = applyCoordinatorReviewDecision(residentReports, {
      ...input,
      now: new Date(),
    });
    setResidentReports(nextReports);
    persistHazardReports(nextReports);
    if (
      selectedPendingReportId === input.reportId &&
      (input.decision === 'not_confirmed' || input.decision === 'duplicate')
    ) {
      setSelectedPendingReportId(null);
    }
  };

  const handleStartAnotherReport = () => {
    setReportDraft(createEmptyReportDraft());
    setLastSavedReport(null);
    setReportGpsMessage(null);
    setReportModalStep('form');
  };

  // --- Resident SOS, Trusted Contacts & Responder SOS handlers ---

  const handleRequestSosGps = useCallback(
    (explicitSosId?: string) => {
      setSosGpsMessage(null);
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setLocationPermission('denied');
        setSosGpsMessage(
          language === 'kn'
            ? 'ಈ ಸಾಧನದಲ್ಲಿ GPS ಲಭ್ಯವಿಲ್ಲ. ನಕ್ಷೆಯಲ್ಲಿ ಕೈಯಾರೆ ಪಿನ್ ಇರಿಸಿ ಅಥವಾ ಕೆಳಗಿನ ಹತ್ತಿರದ ಗುರುತನ್ನು ಆಯ್ಕೆಮಾಡಿ (ಕೈಯಾರೆ ಆಯ್ಕೆ).'
            : 'GPS is not available on this device. Tap "Place pin manually on map" or choose a nearby landmark below (labeled Manually selected).'
        );
        return;
      }

      setSosGpsRequesting(true);
      setLocationPermission('requesting');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setSosGpsRequesting(false);
          setLocationPermission('granted');
          const capture = projectGpsToSosCapture({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyMeters:
              typeof pos.coords.accuracy === 'number'
                ? pos.coords.accuracy
                : null,
            intersections: SAMPLE_INTERSECTIONS,
            now: new Date(),
          });
          updateSosState((prev) => {
            const targetId =
              explicitSosId ?? getActiveResidentSos(prev.requests)?.id;
            if (!targetId) return prev;
            return {
              ...prev,
              requests: updateSosLocation(
                prev.requests,
                targetId,
                capture,
                new Date()
              ),
            };
          });
          setSosGpsMessage(
            language === 'kn'
              ? `GPS ಸ್ಥಳವನ್ನು ಸೆರೆಹಿಡಿಯಲಾಗಿದೆ (±${capture.accuracyMeters ?? '?'}m).`
              : `GPS location captured (${capture.point.lat.toFixed(4)}, ${capture.point.lng.toFixed(4)} · ±${capture.accuracyMeters ?? '?'}m).`
          );
          if (sosPinPickerActive) {
            focusMapOn(capture.point.x, capture.point.y, Math.max(zoom, 1.25));
          }
        },
        () => {
          setSosGpsRequesting(false);
          setLocationPermission('denied');
          setSosGpsMessage(
            language === 'kn'
              ? 'ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ ಅಥವಾ ಲಭ್ಯವಿಲ್ಲ. ನಕ್ಷೆಯಲ್ಲಿ ಕೈಯಾರೆ ಪಿನ್ ಇರಿಸಿ — ಇದನ್ನು "ಕೈಯಾರೆ ಆಯ್ಕೆ" ಎಂದು ಗುರುತಿಸಲಾಗುತ್ತದೆ.'
              : 'Location permission was denied or unavailable. Place a pin manually on the map or pick a nearby landmark — it will be labeled Manually selected.'
          );
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 15000 }
      );
    },
    [language, sosPinPickerActive, updateSosState, zoom]
  );

  const handleOneTapSos = () => {
    handleStopAlertSpeech();
    setPinPickerActive(false);
    setSosPinPickerActive(false);
    setSosGpsMessage(null);
    setSosSubTab('status');
    setViewMode('sos');

    if (activeResidentSos) {
      return;
    }

    const now = new Date();
    const initialCapture = userLocation
      ? buildSosLocationCapture({
          point: userLocation.location,
          accuracyMeters: userLocation.source === 'gps' ? 20 : null,
          source: userLocation.source === 'gps' ? 'gps' : 'manual_pin',
          intersections: SAMPLE_INTERSECTIONS,
          now,
        })
      : null;

    const created = createOneTapSosRequest({
      existingRequests: sosState.requests,
      profile: sosState.profile,
      contacts: cachedContacts.contacts,
      locationCapture: initialCapture,
      isOffline,
      now,
    });

    updateSosState((prev) => ({
      ...prev,
      requests: [created, ...prev.requests],
    }));

    if (!initialCapture && locationPermission !== 'denied') {
      handleRequestSosGps(created.id);
    }
  };

  const handleUpdateActiveSosDetails = (updates: {
    helpType?: SosHelpType | null;
    note?: string;
  }) => {
    if (!activeResidentSos) return;
    updateSosState((prev) => ({
      ...prev,
      requests: updateSosOptionalDetails(
        prev.requests,
        activeResidentSos.id,
        updates,
        new Date()
      ),
    }));
  };

  const handleStartManualSosPinPicker = () => {
    if (!activeResidentSos) return;
    setPinPickerActive(false);
    setReportModalOpen(false);
    setSelectedPlaceId(null);
    setSelectedPendingReportId(null);
    setSosPinPickerActive(true);
    setViewMode('map');
    if (activeResidentSos.exactLocation) {
      focusMapOn(
        activeResidentSos.exactLocation.point.x,
        activeResidentSos.exactLocation.point.y,
        1.25
      );
    }
  };

  const handlePickSosPinOnMap = (point: GeoPoint) => {
    if (!activeResidentSos) return;
    const capture = buildSosLocationCapture({
      point,
      accuracyMeters: null,
      source: 'manual_pin',
      intersections: SAMPLE_INTERSECTIONS,
      now: new Date(),
    });
    updateSosState((prev) => ({
      ...prev,
      requests: updateSosLocation(
        prev.requests,
        activeResidentSos.id,
        capture,
        new Date()
      ),
    }));
    setSosGpsMessage(null);
  };

  const handleConfirmSosPinPicker = () => {
    setSosPinPickerActive(false);
    setViewMode('sos');
    setSosSubTab('status');
  };

  const handleSelectManualLandmarkForSos = (node: RoadIntersection) => {
    if (!activeResidentSos) return;
    const capture = buildSosLocationCapture({
      point: node.location,
      accuracyMeters: null,
      source: 'manual_pin',
      intersections: SAMPLE_INTERSECTIONS,
      now: new Date(),
    });
    updateSosState((prev) => ({
      ...prev,
      requests: updateSosLocation(
        prev.requests,
        activeResidentSos.id,
        capture,
        new Date()
      ),
    }));
    setSosGpsMessage(null);
  };

  const handleCancelActiveSos = () => {
    if (!activeResidentSos) return;
    updateSosState((prev) => ({
      ...prev,
      requests: finishSosRequest(
        prev.requests,
        activeResidentSos.id,
        'cancelled',
        new Date()
      ),
    }));
    setSosPinPickerActive(false);
    setSosGpsMessage(null);
  };

  const handleResolveActiveSos = () => {
    if (!activeResidentSos) return;
    updateSosState((prev) => ({
      ...prev,
      requests: finishSosRequest(
        prev.requests,
        activeResidentSos.id,
        'resolved',
        new Date()
      ),
    }));
    setSosPinPickerActive(false);
    setSosGpsMessage(null);
  };

  const handleSaveSosProfile = (nextProfile: ResidentSosProfile) => {
    const now = new Date();
    updateSosState((prev) => {
      const currentActive = getActiveResidentSos(prev.requests);
      return {
        ...prev,
        profile: nextProfile,
        requests: currentActive
          ? updateSosOptionalDetails(
              prev.requests,
              currentActive.id,
              { profile: nextProfile },
              now
            )
          : prev.requests,
      };
    });
  };

  const handleToggleVolunteerOptIn = (optedIn: boolean) => {
    updateSosState((prev) => ({
      ...prev,
      isVolunteerOptedIn: optedIn,
    }));
  };

  const handleAcknowledgeSos = (
    sosId: string,
    responderName: string,
    responderRoleLabel: string,
    note: string
  ) => {
    updateSosState((prev) => ({
      ...prev,
      requests: acknowledgeSosRequest(prev.requests, sosId, {
        responderName,
        responderRoleLabel,
        note,
        now: new Date(),
      }),
    }));
  };

  const handleAcceptSos = (
    sosId: string,
    responderName: string,
    responderRoleLabel: string,
    responderKind: SosResponderRole,
    note: string
  ) => {
    updateSosState((prev) => ({
      ...prev,
      requests: acceptSosRequest(prev.requests, sosId, {
        responderName,
        responderRoleLabel,
        responderKind,
        note,
        now: new Date(),
      }),
    }));
  };

  const handleResolveAnySos = (sosId: string) => {
    updateSosState((prev) => ({
      ...prev,
      requests: finishSosRequest(prev.requests, sosId, 'resolved', new Date()),
    }));
  };

  const handleTryUploadReport = async (
    report: ResidentHazardReport
  ): Promise<BackendReportUploadResult> => {
    const result = await defaultResqBackend.submitHazardReport(report, {
      isOffline,
      language,
    });
    if (!result.receivedByServer) {
      setLastReportUploadError(
        language === 'kn' ? result.messageKn : result.messageEn
      );
    } else {
      setLastReportUploadError(null);
    }
    return result;
  };

  const isNavigating = Boolean(navigation?.isActive && activeRoute);

  return (
    <div className="h-dvh w-full flex flex-col bg-[#f4f6f9] text-[#14212e] overflow-hidden">
      <TopBar
        language={language}
        onToggleLanguage={() =>
          setLanguage((prev) => (prev === 'en' ? 'kn' : 'en'))
        }
        hasGoogleMapsKey={hasGoogleMapsKey}
        isOffline={isOffline}
        cacheFreshness={shelterFreshness}
        onOpenOfflineDirectory={() => setOfflineModalOpen(true)}
        onOpenResidentProfile={() => setProfileModalOpen(true)}
        activeView={viewMode}
        unreadAlertsCount={unreadAlertsCount}
        savedReportsCount={residentOwnReports.length}
        coordinatorPendingCount={coordinatorPendingCount}
        hasActiveSos={Boolean(activeResidentSos)}
        onSelectView={(mode) => {
          handleStopAlertSpeech();
          setSosPinPickerActive(false);
          setViewMode(mode);
          if (mode === 'my_reports') {
            setSelectedMyReportId(null);
          }
        }}
        onQuickSosClick={handleOneTapSos}
      />

      {/* Responsive Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {viewMode === 'home' && !isNavigating ? (
          <ResidentHomeView
            language={language}
            areas={SAMPLE_VILLAGE_AREAS}
            areaSelection={areaSelection}
            alerts={alertsCache.alerts}
            alertFreshness={alertFreshness}
            shelterFreshness={shelterFreshness}
            isOffline={isOffline}
            locationPermission={locationPermission}
            places={effectivePlaces}
            intersections={SAMPLE_INTERSECTIONS}
            roads={SAMPLE_ROAD_SEGMENTS}
            userLocation={userLocation}
            pendingReportPins={pendingReportPins}
            hasGoogleMapsKey={hasGoogleMapsKey}
            savedReportsCount={residentOwnReports.length}
            activeSos={activeResidentSos}
            trustedContactsCount={trustedSosContactsCount}
            onOpenVillagePicker={() => setVillagePickerOpen(true)}
            onOpenAlertDetails={(alert) => {
              handleSelectAlert(alert);
              setViewMode('alerts');
            }}
            onOpenAlertOnMap={handleOpenAlertOnMap}
            onOpenAlertsInbox={() => {
              setSelectedAlertId(null);
              setViewMode('alerts');
            }}
            onRefreshAlerts={handleRefreshAlerts}
            onTriggerOneTapSos={handleOneTapSos}
            onOpenSosScreen={() => {
              handleStopAlertSpeech();
              setSosPinPickerActive(false);
              setViewMode('sos');
            }}
            onOpenCall112={() => setCall112Open(true)}
            onOpenEmergencyMap={() => {
              handleStopAlertSpeech();
              setViewMode('map');
            }}
            onOpenReportHazard={handleOpenReportHazard}
            onFindSafestShelter={handleFindSafestShelter}
            onOpenMyReports={() => {
              handleStopAlertSpeech();
              setSelectedMyReportId(null);
              setViewMode('my_reports');
            }}
            onOpenOfflineDirectory={() => setOfflineModalOpen(true)}
            onOpenResidentProfile={() => setProfileModalOpen(true)}
          />
        ) : viewMode === 'alerts' && !isNavigating ? (
          <>
            {/* Emergency Alerts Inbox Column (Desktop left rail + Mobile full screen when no detail open) */}
            <div
              className={`${
                selectedAlert ? 'hidden lg:flex' : 'flex'
              } flex-col w-full lg:w-[460px] xl:w-[490px] lg:border-r lg:border-[#d5dde7] bg-[#f4f6f9] flex-1 lg:flex-none min-h-0 overflow-y-auto p-4`}
            >
              <AlertInboxView
                language={language}
                alerts={filteredAlerts}
                allAlertsCount={alertsCache.alerts.length}
                readAlertIds={alertsCache.readAlertIds}
                areas={SAMPLE_VILLAGE_AREAS}
                areaSelection={areaSelection}
                filterMode={alertFilterMode}
                freshness={alertFreshness}
                isOffline={isOffline}
                simulateOffline={simulateOffline}
                simulateStaleAlerts={simulateStaleAlerts}
                speakingAlertId={speakingAlertId}
                onChangeFilterMode={setAlertFilterMode}
                onOpenVillagePicker={() => setVillagePickerOpen(true)}
                onSelectAlert={handleSelectAlert}
                onQuickListenAlert={handleListenAlert}
                onStopSpeaking={handleStopAlertSpeech}
                onRefreshAlerts={handleRefreshAlerts}
                onToggleSimulateOffline={() =>
                  setSimulateOffline((prev) => !prev)
                }
                onToggleSimulateStaleAlerts={() =>
                  setSimulateStaleAlerts((prev) => !prev)
                }
                onSimulateIncomingAlert={handleSimulateIncomingAlert}
                onSimulateExpireTopAlert={handleSimulateExpireTopAlert}
                onResetDemoAlerts={handleResetDemoAlerts}
              />
            </div>

            {/* Emergency Alert Details Canvas (Desktop right panel + Mobile full screen when detail selected) */}
            <main
              className={`${
                selectedAlert ? 'flex' : 'hidden lg:flex'
              } flex-1 min-h-0 overflow-y-auto bg-[#f4f6f9] p-4 lg:p-6 justify-center items-start`}
            >
              <div className="w-full max-w-2xl pb-6">
                {(selectedAlert ?? desktopDetailAlert) ? (
                  <AlertDetailSheet
                    alert={(selectedAlert ?? desktopDetailAlert)!}
                    area={areaById.get(
                      (selectedAlert ?? desktopDetailAlert)!.areaId
                    )}
                    language={language}
                    isSpeakingThisAlert={
                      speakingAlertId ===
                      (selectedAlert ?? desktopDetailAlert)!.id
                    }
                    isVoiceMuted={isAlertVoiceMuted}
                    speechSupported={isSpeechSynthesisSupported()}
                    onBack={() => {
                      handleStopAlertSpeech();
                      setSelectedAlertId(null);
                    }}
                    onListenAloud={handleListenAlert}
                    onStopSpeaking={handleStopAlertSpeech}
                    onToggleMute={handleToggleAlertMute}
                    onOpenAffectedAreaOnMap={handleOpenAlertOnMap}
                  />
                ) : (
                  <div className="bg-white rounded-2xl border border-[#d5dde7] p-8 text-center text-sm text-[#475569]">
                    {language === 'kn'
                      ? 'ವಿವರಗಳನ್ನು ನೋಡಲು ಎಡಭಾಗದಿಂದ ಯಾವುದೇ ಎಚ್ಚರಿಕೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
                      : 'Select any alert from the inbox to read full details, listen aloud, or open the affected area on the map.'}
                  </div>
                )}
              </div>
            </main>
          </>
        ) : viewMode === 'my_reports' && !isNavigating ? (
          <>
            {/* Resident My Reports List Column (Desktop left rail + Mobile full screen when no detail open) */}
            <div
              className={`${
                selectedMyReport ? 'hidden lg:flex' : 'flex'
              } flex-col w-full lg:w-[460px] xl:w-[490px] lg:border-r lg:border-[#d5dde7] bg-[#f4f6f9] flex-1 lg:flex-none min-h-0 overflow-y-auto p-4`}
            >
              <MyReportsView
                language={language}
                reports={filteredMyReports}
                allReportsCount={residentOwnReports.length}
                selectedReportId={
                  selectedMyReport?.id ?? desktopMyReportDetail?.id ?? null
                }
                statusFilter={myReportsStatusFilter}
                isOffline={isOffline}
                onChangeStatusFilter={setMyReportsStatusFilter}
                onSelectReport={(report) => setSelectedMyReportId(report.id)}
                onOpenNewReport={handleOpenReportHazard}
              />
            </div>

            {/* Resident My Report Details Canvas (Desktop right panel + Mobile full screen when selected) */}
            <main
              className={`${
                selectedMyReport ? 'flex' : 'hidden lg:flex'
              } flex-1 min-h-0 overflow-y-auto bg-[#f4f6f9] p-4 lg:p-6 justify-center items-start`}
            >
              <div className="w-full max-w-2xl pb-6">
                {(selectedMyReport ?? desktopMyReportDetail) ? (
                  <MyReportDetailSheet
                    report={(selectedMyReport ?? desktopMyReportDetail)!}
                    language={language}
                    isOffline={isOffline}
                    onBack={() => setSelectedMyReportId(null)}
                    onViewOnMap={handleViewSavedPinOnMap}
                    onResumeDraft={handleResumeDraftReport}
                    onTryUploadReport={handleTryUploadReport}
                    onChangeDemoStatus={handleChangeDemoReportStatus}
                    onDeleteReport={handleDeleteLocalReport}
                  />
                ) : (
                  <div className="bg-white rounded-2xl border border-[#d5dde7] p-8 text-center text-sm text-[#475569]">
                    {language === 'kn'
                      ? 'ವರದಿಯ ವಿವರಗಳು, ಫೋಟೋ ಅಥವಾ ವೀಡಿಯೊ ನೋಡಲು ಎಡಭಾಗದಿಂದ ಯಾವುದೇ ವರದಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
                      : 'Select any saved report on the left to inspect its report code, status, device-only notice, and attached photo or video clip.'}
                  </div>
                )}
              </div>
            </main>
          </>
        ) : viewMode === 'coordinator_review' && !isNavigating ? (
          <CoordinatorReviewView
            reports={coordinatorIncomingReports}
            selectedReportId={selectedCoordinatorReportId}
            intersections={SAMPLE_INTERSECTIONS}
            roads={SAMPLE_ROAD_SEGMENTS}
            language={language}
            onSelectReport={(reportId) =>
              setSelectedCoordinatorReportId(reportId)
            }
            onSubmitReviewDecision={handleCoordinatorReviewDecision}
            onViewReportOnEmergencyMap={handleViewSavedPinOnMap}
          />
        ) : viewMode === 'sos' && !isNavigating ? (
          <SosFlowView
            language={language}
            subTab={sosSubTab}
            onSelectSubTab={setSosSubTab}
            activeSos={activeResidentSos}
            residentSosHistory={residentSosHistory}
            profile={sosState.profile}
            contacts={cachedContacts.contacts}
            isOffline={isOffline}
            locationPermission={locationPermission}
            sosGpsRequesting={sosGpsRequesting}
            sosGpsMessage={sosGpsMessage}
            manualLandmarks={manualStartOptions}
            incomingResponderSosCount={incomingActiveSosCount}
            onTriggerOneTapSos={handleOneTapSos}
            onUpdateActiveSosDetails={handleUpdateActiveSosDetails}
            onRequestSosGps={() => handleRequestSosGps()}
            onStartManualSosPinPicker={handleStartManualSosPinPicker}
            onSelectManualLandmarkForSos={handleSelectManualLandmarkForSos}
            onCancelActiveSos={handleCancelActiveSos}
            onResolveActiveSos={handleResolveActiveSos}
            onSaveProfile={handleSaveSosProfile}
            onSaveContacts={handleSaveContacts}
            onOpenCall112={() => setCall112Open(true)}
            responderContent={
              <ResponderSosView
                language={language}
                requests={sosState.requests}
                intersections={SAMPLE_INTERSECTIONS}
                roads={SAMPLE_ROAD_SEGMENTS}
                isVolunteerOptedIn={sosState.isVolunteerOptedIn}
                onToggleVolunteerOptIn={handleToggleVolunteerOptIn}
                onAcknowledgeSos={handleAcknowledgeSos}
                onAcceptSos={handleAcceptSos}
                onResolveSos={handleResolveAnySos}
                onOpenCall112={() => setCall112Open(true)}
              />
            }
          />
        ) : (
          <>
            {/* Explore Left Rail (hidden during immersive Google Maps active navigation) */}
            {!isNavigating && (
              <div className="flex flex-col lg:w-[430px] xl:w-[450px] lg:border-r lg:border-[#d5dde7] bg-white shrink-0 lg:h-full lg:overflow-hidden">
                <SearchAndFilters
                  language={language}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  filters={filters}
                  onToggleFilter={handleToggleFilter}
                  counts={categoryCounts}
                  visibleCount={filteredPlaces.length}
                  viewMode={viewMode}
                  onViewModeChange={setViewMode}
                  onMyLocationClick={handleMyLocationClick}
                  locationPermission={locationPermission}
                  userLocation={userLocation}
                  onOpenManualPicker={openChangeManualStartModal}
                  onFindSafestShelter={handleFindSafestShelter}
                  hasActiveRoute={Boolean(routePlan)}
                  onOpenReportHazard={handleOpenReportHazard}
                  onOpenMyReports={() => {
                    handleStopAlertSpeech();
                    setSelectedMyReportId(null);
                    setViewMode('my_reports');
                  }}
                  pendingReportCount={pendingReportPins.length}
                  savedReportsCount={residentOwnReports.length}
                  hasActiveSos={Boolean(activeResidentSos)}
                  onQuickSosClick={handleOneTapSos}
                  onOpenCall112={() => setCall112Open(true)}
                />

                {/* Desktop sidebar list/details/routing (visible on lg+) */}
                <div
                  ref={desktopSidebarRef}
                  className="hidden lg:flex lg:flex-col flex-1 min-h-0 overflow-y-auto bg-[#f4f6f9]"
                >
                  {selectedPendingReportPin && (
                    <div className="p-4 pb-0">
                      <PendingReportDetailSheet
                        pin={selectedPendingReportPin}
                        language={language}
                        onCenterOnMap={(pin) =>
                          focusMapOn(
                            pin.incidentLocation.x,
                            pin.incidentLocation.y,
                            1.3
                          )
                        }
                        onClose={() => setSelectedPendingReportId(null)}
                      />
                    </div>
                  )}

                  {selectedPlace && (
                    <div className="p-4 pb-0">
                      <PlaceDetailSheet
                        place={selectedPlace}
                        origin={activeOrigin}
                        originIsUserSet={Boolean(userLocation)}
                        onClose={() => setSelectedPlaceId(null)}
                        onCenterOnMap={(place) =>
                          handleSelectPlace(place, true)
                        }
                        onSetAsManualStart={handleSetPlaceAsManualStart}
                        onRouteToShelter={handleRouteToShelter}
                        onFindSafestShelter={handleFindSafestShelter}
                      />
                    </div>
                  )}

                  {routePlan && (
                    <div className="p-4 pb-0">
                      <SafeRoutePanel
                        plan={routePlan}
                        selectedVariant={selectedRouteVariant}
                        extraBlockedCount={extraBlockedRoadIds.length}
                        language={language}
                        onSelectVariant={setSelectedRouteVariant}
                        onStartNavigation={handleStartNavigationClick}
                        onSimulateBlockage={handleSimulateBlockage}
                        onResetBlockages={handleResetBlockages}
                        onFindBestOpenShelter={handleFindSafestShelter}
                        onClose={handleCloseRoutePanel}
                      />
                    </div>
                  )}

                  <PlaceListView
                    places={filteredPlaces}
                    origin={activeOrigin}
                    originLabel={activeOriginLabel}
                    selectedPlaceId={selectedPlaceId}
                    onSelectPlace={(place) => handleSelectPlace(place, true)}
                    onResetFilters={handleResetFilters}
                  />
                </div>
              </div>
            )}

            {/* Main Workspace Canvas (Immersive Google Maps Navigation, Explore Map, or List View) */}
            <main className="relative flex-1 min-h-0 overflow-hidden bg-[#eef2f5]">
              {isNavigating || viewMode === 'map' ? (
                <div className="relative w-full h-full">
                  {/* Alert Context Strip when arriving from "View affected area on Map" */}
                  {!isNavigating && focusedMapAlert && (
                    <div
                      data-testid="map-alert-focus-banner"
                      className="absolute top-3 left-3 right-14 sm:right-auto sm:max-w-lg z-30 bg-[#0f2438]/95 backdrop-blur-md text-white rounded-2xl border border-white/15 shadow-lg p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        <AlertTriangle
                          className="w-4 h-4 text-[#fde68a] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#fde68a]">
                            {language === 'kn'
                              ? 'ಎಚ್ಚರಿಕೆ ಪೀಡಿತ ಪ್ರದೇಶ (ಪ್ರದರ್ಶನ)'
                              : 'Alert Affected Area (Demo)'}
                          </p>
                          <p className="text-sm font-bold leading-snug truncate">
                            {(focusedMapAlert.copy[language] ??
                              focusedMapAlert.copy.en).title}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={handleFindSafestShelter}
                          className="min-h-[38px] px-3 rounded-xl bg-[#0d7a5f] hover:bg-[#0a634d] text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
                        >
                          <Navigation
                            className="w-3.5 h-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {language === 'kn' ? 'ಸುರಕ್ಷಿತ ಆಶ್ರಯ' : 'Safe Route'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAlertId(focusedMapAlert.id);
                            setViewMode('alerts');
                          }}
                          className="min-h-[38px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 transition-colors"
                        >
                          <ArrowLeft
                            className="w-3.5 h-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{language === 'kn' ? 'ಎಚ್ಚರಿಕೆ' : 'Alert'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFocusedMapAlertId(null)}
                          aria-label="Dismiss alert focus overlay"
                          className="min-h-[38px] min-w-[38px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Resident Incident Pin Placement Mode Banner & Bottom Confirm Bar on Existing Map */}
                  {!isNavigating && pinPickerActive && (
                    <>
                      <div
                        data-testid="map-pin-picker-banner"
                        className="absolute top-3 left-3 right-14 sm:right-auto sm:max-w-lg z-30 bg-[#0f2438]/95 backdrop-blur-md text-white rounded-2xl border border-white/15 shadow-lg p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start gap-2">
                          <MapPin
                            className="w-4 h-4 text-[#fde68a] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#fde68a]">
                              {language === 'kn'
                                ? 'ಅಪಾಯದ ಸ್ಥಳದ ಪಿನ್ ಇರಿಸಿ (ನಿಮ್ಮ ಸ್ಥಳಕ್ಕಿಂತ ಭಿನ್ನವಾಗಿರಬಹುದು)'
                                : 'Place incident location pin (may differ from your location)'}
                            </p>
                            <p className="text-xs sm:text-sm text-white/90 leading-snug mt-0.5">
                              {language === 'kn'
                                ? 'ಅಪಾಯ ಇರುವ ಸ್ಥಳವನ್ನು ಗುರುತಿಸಲು ನಕ್ಷೆಯ ಮೇಲೆ ಎಲ್ಲಿಯಾದರೂ ಒತ್ತಿರಿ.'
                                : 'Tap anywhere on the map to place or move the incident pin where the hazard is located.'}
                            </p>
                          </div>
                        </div>
                        {reportGpsMessage && (
                          <p className="text-xs text-[#fde68a] bg-white/10 rounded-lg px-2.5 py-1.5">
                            {reportGpsMessage}
                          </p>
                        )}
                      </div>

                      <div
                        data-testid="map-pin-picker-actions"
                        className="absolute inset-x-3 bottom-3 sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-xl z-30 bg-white border border-[#cbd5e1] rounded-2xl shadow-xl p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                          <span className="font-bold text-[#0f2438] truncate">
                            {reportDraft.incidentLocation
                              ? reportDraft.incidentLocationLabel
                              : 'Tap on the map above to drop the incident pin'}
                          </span>
                          {reportDraft.incidentLocation && (
                            <span className="text-xs text-[#475569] tabular-nums shrink-0">
                              {reportDraft.incidentLocation.lat.toFixed(4)},{' '}
                              {reportDraft.incidentLocation.lng.toFixed(4)}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleRequestMyLocationForIncident}
                            disabled={reportGpsRequesting}
                            className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[#93c5fd] bg-[#eff6ff] hover:bg-[#dbeafe] text-[#1e3a8a] text-xs sm:text-sm font-bold flex items-center gap-1.5"
                          >
                            <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>
                              {reportGpsRequesting ? 'Finding…' : 'Use my location'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setPinPickerActive(false);
                              setReportModalOpen(true);
                            }}
                            className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-xs sm:text-sm font-bold"
                          >
                            Back to form
                          </button>

                          <button
                            type="button"
                            disabled={!reportDraft.incidentLocation}
                            onClick={handleConfirmPinPicker}
                            className="flex-1 min-h-[46px] px-4 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 disabled:opacity-45"
                          >
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Confirm incident location</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Resident SOS Manual Pin Fallback Banner & Confirm Bar on Existing Map */}
                  {!isNavigating && sosPinPickerActive && activeResidentSos && (
                    <>
                      <div
                        data-testid="sos-pin-picker-banner"
                        className="absolute top-3 left-3 right-14 sm:right-auto sm:max-w-lg z-30 bg-[#7f1d1d]/95 backdrop-blur-md text-white rounded-2xl border border-[#fca5a5]/40 shadow-lg p-3.5 space-y-1.5"
                      >
                        <div className="flex items-start gap-2">
                          <MapPin
                            className="w-4 h-4 text-[#fef3c7] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-[#fef3c7]">
                              {language === 'kn'
                                ? 'SOS ಸ್ಥಳದ ಪಿನ್ ಇರಿಸಿ (ಕೈಯಾರೆ ಆಯ್ಕೆ)'
                                : 'Place SOS location pin (Manually selected)'}
                            </p>
                            <p className="text-xs sm:text-sm text-white/95 leading-snug mt-0.5">
                              {language === 'kn'
                                ? 'ನಿಮಗೆ ಸಹಾಯ ಬೇಕಿರುವ ಸ್ಥಳವನ್ನು ಗುರುತಿಸಲು ನಕ್ಷೆಯ ಮೇಲೆ ಎಲ್ಲಿಯಾದರೂ ಒತ್ತಿರಿ.'
                                : 'Tap anywhere on the map where emergency help is needed. It will be labeled Manually selected.'}
                            </p>
                          </div>
                        </div>
                        {sosGpsMessage && (
                          <p className="text-xs text-[#fef3c7] bg-black/25 rounded-lg px-2.5 py-1.5">
                            {sosGpsMessage}
                          </p>
                        )}
                      </div>

                      <div
                        data-testid="sos-pin-picker-actions"
                        className="absolute inset-x-3 bottom-3 sm:left-1/2 sm:-translate-x-1/2 sm:w-full sm:max-w-xl z-30 bg-white border-2 border-[#c81e1e] rounded-2xl shadow-xl p-3.5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                          <span className="font-bold text-[#0f2438] truncate">
                            {activeResidentSos.exactLocation
                              ? `${activeResidentSos.exactLocation.areaLabel} (${
                                  activeResidentSos.exactLocation.source === 'manual_pin'
                                    ? 'Manually selected'
                                    : 'GPS'
                                })`
                              : 'Tap on the map above to drop your SOS pin'}
                          </span>
                          {activeResidentSos.exactLocation && (
                            <span className="text-xs text-[#475569] tabular-nums shrink-0">
                              {activeResidentSos.exactLocation.point.lat.toFixed(4)},{' '}
                              {activeResidentSos.exactLocation.point.lng.toFixed(4)}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRequestSosGps()}
                            disabled={sosGpsRequesting}
                            className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[#93c5fd] bg-[#eff6ff] hover:bg-[#dbeafe] text-[#1e3a8a] text-xs sm:text-sm font-bold flex items-center gap-1.5"
                          >
                            <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>
                              {sosGpsRequesting ? 'Finding…' : 'Try GPS'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSosPinPickerActive(false);
                              setViewMode('sos');
                            }}
                            className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-xs sm:text-sm font-bold"
                          >
                            Back to SOS
                          </button>

                          <button
                            type="button"
                            data-testid="confirm-sos-manual-pin-btn"
                            disabled={!activeResidentSos.exactLocation}
                            onClick={handleConfirmSosPinPicker}
                            className="flex-1 min-h-[46px] px-4 py-2 rounded-xl bg-[#c81e1e] hover:bg-[#991b1b] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 disabled:opacity-45"
                          >
                            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Confirm SOS location</span>
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <SchematicMap
                    places={filteredPlaces}
                    intersections={SAMPLE_INTERSECTIONS}
                    roads={SAMPLE_ROAD_SEGMENTS}
                    selectedPlaceId={selectedPlaceId}
                    onSelectPlace={(place) => {
                      if (sosPinPickerActive) {
                        handlePickSosPinOnMap(place.location);
                      } else if (pinPickerActive) {
                        handlePickIncidentPinOnMap(place.location);
                      } else {
                        setSelectedPendingReportId(null);
                        handleSelectPlace(place, false);
                      }
                    }}
                    userLocation={userLocation}
                    activeRoute={activeRoute}
                    secondaryRoute={isNavigating ? null : secondaryRoute}
                    extraBlockedRoadIds={extraBlockedRoadIds}
                    activeNavigationPosition={
                      isNavigating && navigation
                        ? navigation.currentPosition
                        : null
                    }
                    navigationMode={
                      isNavigating && navigation ? navigation.mode : null
                    }
                    isNavigating={isNavigating}
                    navigationHeadingDeg={
                      isNavigating && navigation ? navigation.headingDeg : 0
                    }
                    navigationCameraMode={
                      isNavigating && navigation
                        ? navigation.cameraMode
                        : 'follow_heading'
                    }
                    traveledPath={
                      isNavigating && navigation
                        ? navigation.traveledPoints
                        : []
                    }
                    remainingPath={
                      isNavigating && navigation
                        ? navigation.remainingPoints
                        : []
                    }
                    zoom={zoom}
                    panX={panX}
                    panY={panY}
                    bearing={bearing}
                    mapStyle={mapStyle}
                    hasGoogleMapsKey={hasGoogleMapsKey}
                    onZoomChange={setZoom}
                    onPanChange={(x, y) => {
                      setPanX(x);
                      setPanY(y);
                    }}
                    onBearingChange={setBearing}
                    onRecenter={handleRecenter}
                    onToggleMapStyle={() =>
                      setMapStyle((prev) =>
                        prev === 'normal' ? 'satellite' : 'normal'
                      )
                    }
                    onUserPanAway={handleUserPanAwayDuringNav}
                    focusedAlertZone={
                      focusedMapAlert
                        ? {
                            point: focusedMapAlert.mapFocusPoint,
                            radiusPercent:
                              focusedMapAlert.affectedRadiusPercent,
                            severity: focusedMapAlert.severity,
                            label: (
                              focusedMapAlert.copy[language] ??
                              focusedMapAlert.copy.en
                            ).title,
                          }
                        : null
                    }
                    pendingReportPins={pendingReportPins}
                    selectedPendingReportId={selectedPendingReportId}
                    onSelectPendingReport={(pin) => {
                      setSelectedPlaceId(null);
                      setSelectedPendingReportId(pin.id);
                    }}
                    pinPickerMode={pinPickerActive || sosPinPickerActive}
                    draftPinLocation={
                      sosPinPickerActive
                        ? (activeResidentSos?.exactLocation?.point ?? null)
                        : reportDraft.incidentLocation
                    }
                    onMapPickLocation={
                      sosPinPickerActive
                        ? handlePickSosPinOnMap
                        : handlePickIncidentPinOnMap
                    }
                  />

                  {/* Immersive Google Maps Turn-by-Turn HUD Overlay when navigating */}
                  {isNavigating && navigation && activeRoute ? (
                    <GoogleMapsNavigationOverlay
                      route={activeRoute}
                      navigation={navigation}
                      language={language}
                      extraBlockedCount={extraBlockedRoadIds.length}
                      onStopNavigation={handleStopNavigation}
                      onToggleMute={handleToggleMute}
                      onToggleLanguage={() =>
                        setLanguage((prev) => (prev === 'en' ? 'kn' : 'en'))
                      }
                      onRepeatDirection={handleRepeatDirection}
                      onTogglePause={handleToggleNavPause}
                      onToggleCompassMode={handleToggleNavCompassMode}
                      onToggleOverview={handleToggleNavOverview}
                      onRecenterFollow={handleRecenterNavFollow}
                      onAdvanceDemoStep={handleAdvanceDemoStep}
                      onSimulateOffRoute={handleSimulateOffRoute}
                      onSimulateBlockageAhead={handleSimulateBlockage}
                      onResetBlockages={handleResetBlockages}
                      onChangeManualStart={openChangeManualStartModal}
                    />
                  ) : !pinPickerActive && !sosPinPickerActive && selectedPendingReportPin ? (
                    <div className="lg:hidden absolute inset-x-0 bottom-0 z-30 max-h-[65%] overflow-y-auto rounded-t-2xl">
                      <PendingReportDetailSheet
                        pin={selectedPendingReportPin}
                        language={language}
                        onCenterOnMap={(pin) =>
                          focusMapOn(
                            pin.incidentLocation.x,
                            pin.incidentLocation.y,
                            1.3
                          )
                        }
                        onClose={() => setSelectedPendingReportId(null)}
                      />
                    </div>
                  ) : !pinPickerActive && !sosPinPickerActive && selectedPlace ? (
                    <div className="lg:hidden absolute inset-x-0 bottom-0 z-30 max-h-[70%] overflow-y-auto rounded-t-2xl">
                      <PlaceDetailSheet
                        place={selectedPlace}
                        origin={activeOrigin}
                        originIsUserSet={Boolean(userLocation)}
                        onClose={() => setSelectedPlaceId(null)}
                        onCenterOnMap={(place) =>
                          focusMapOn(place.location.x, place.location.y, 1.25)
                        }
                        onSetAsManualStart={handleSetPlaceAsManualStart}
                        onRouteToShelter={handleRouteToShelter}
                        onFindSafestShelter={handleFindSafestShelter}
                      />
                    </div>
                  ) : (
                    !pinPickerActive &&
                    !sosPinPickerActive &&
                    routePlan && (
                      <div className="lg:hidden absolute inset-x-0 bottom-0 z-30 max-h-[62%] overflow-y-auto rounded-t-2xl">
                        <SafeRoutePanel
                          plan={routePlan}
                          selectedVariant={selectedRouteVariant}
                          extraBlockedCount={extraBlockedRoadIds.length}
                          language={language}
                          onSelectVariant={setSelectedRouteVariant}
                          onStartNavigation={handleStartNavigationClick}
                          onSimulateBlockage={handleSimulateBlockage}
                          onResetBlockages={handleResetBlockages}
                          onFindBestOpenShelter={handleFindSafestShelter}
                          onClose={handleCloseRoutePanel}
                        />
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div className="w-full h-full overflow-y-auto bg-[#f7f9fb]">
                  <div className="max-w-3xl mx-auto pb-8">
                    {selectedPlace && (
                      <div className="lg:hidden p-4 pb-0">
                        <PlaceDetailSheet
                          place={selectedPlace}
                          origin={activeOrigin}
                          originIsUserSet={Boolean(userLocation)}
                          onClose={() => setSelectedPlaceId(null)}
                          onCenterOnMap={(place) =>
                            handleSelectPlace(place, true)
                          }
                          onSetAsManualStart={handleSetPlaceAsManualStart}
                          onRouteToShelter={handleRouteToShelter}
                          onFindSafestShelter={handleFindSafestShelter}
                        />
                      </div>
                    )}
                    {!selectedPlace && routePlan && (
                      <div className="lg:hidden p-4 pb-0">
                        <SafeRoutePanel
                          plan={routePlan}
                          selectedVariant={selectedRouteVariant}
                          extraBlockedCount={extraBlockedRoadIds.length}
                          language={language}
                          onSelectVariant={setSelectedRouteVariant}
                          onStartNavigation={handleStartNavigationClick}
                          onSimulateBlockage={handleSimulateBlockage}
                          onResetBlockages={handleResetBlockages}
                          onFindBestOpenShelter={handleFindSafestShelter}
                          onClose={handleCloseRoutePanel}
                        />
                      </div>
                    )}
                    <PlaceListView
                      places={filteredPlaces}
                      origin={activeOrigin}
                      originLabel={activeOriginLabel}
                      selectedPlaceId={selectedPlaceId}
                      onSelectPlace={(place) => handleSelectPlace(place, true)}
                      onResetFilters={handleResetFilters}
                    />
                  </div>
                </div>
              )}
            </main>
          </>
        )}
      </div>

      {/* Mobile Bottom Navigation Bar (Resident: Home, Map, Alerts, SOS, Profile) */}
      {!isNavigating && (
        <nav
          aria-label={language === 'kn' ? 'ಮುಖ್ಯ ನ್ಯಾವಿಗೇಷನ್' : 'Primary navigation'}
          className="lg:hidden bg-white border-t border-[#d5dde7] h-16 px-1 grid grid-cols-5 items-center shrink-0 z-30"
        >
          <button
            type="button"
            data-testid="mobile-nav-home"
            aria-current={viewMode === 'home' && !profileModalOpen ? 'page' : undefined}
            onClick={() => {
              handleStopAlertSpeech();
              setProfileModalOpen(false);
              setSosPinPickerActive(false);
              setViewMode('home');
            }}
            className={`flex flex-col items-center justify-center min-h-[48px] mx-0.5 py-1 rounded-xl transition-colors ${
              viewMode === 'home' && !profileModalOpen
                ? 'bg-[#e6f6f1] text-[#064e3b] font-bold'
                : 'text-[#475569]'
            }`}
          >
            <Home
              className={`w-5 h-5 ${
                viewMode === 'home' && !profileModalOpen ? 'text-[#0d7a5f]' : ''
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] mt-0.5 whitespace-nowrap">
              {language === 'kn' ? 'ಮುಖಪುಟ' : 'Home'}
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-nav-map"
            aria-current={
              (viewMode === 'map' || viewMode === 'list') && !profileModalOpen
                ? 'page'
                : undefined
            }
            onClick={() => {
              handleStopAlertSpeech();
              setProfileModalOpen(false);
              setViewMode('map');
              setSelectedPlaceId(null);
            }}
            className={`flex flex-col items-center justify-center min-h-[48px] mx-0.5 py-1 rounded-xl transition-colors ${
              (viewMode === 'map' || viewMode === 'list') && !profileModalOpen
                ? 'bg-[#e6f6f1] text-[#064e3b] font-bold'
                : 'text-[#475569]'
            }`}
          >
            <MapIcon
              className={`w-5 h-5 ${
                (viewMode === 'map' || viewMode === 'list') && !profileModalOpen
                  ? 'text-[#0d7a5f]'
                  : ''
              }`}
              aria-hidden="true"
            />
            <span className="text-[10px] mt-0.5 whitespace-nowrap">
              {language === 'kn' ? 'ನಕ್ಷೆ' : 'Map'}
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-nav-alerts"
            aria-current={viewMode === 'alerts' && !profileModalOpen ? 'page' : undefined}
            onClick={() => {
              setProfileModalOpen(false);
              setViewMode('alerts');
              setSelectedAlertId(null);
            }}
            className={`relative flex flex-col items-center justify-center min-h-[48px] mx-0.5 py-1 rounded-xl transition-colors ${
              viewMode === 'alerts' && !profileModalOpen
                ? 'bg-[#e6f6f1] text-[#064e3b] font-bold'
                : 'text-[#475569]'
            }`}
          >
            <div className="relative">
              <Bell
                className={`w-5 h-5 ${
                  viewMode === 'alerts' && !profileModalOpen ? 'text-[#0d7a5f]' : ''
                }`}
                aria-hidden="true"
              />
              {unreadAlertsCount > 0 && (
                <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#c81e1e] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadAlertsCount}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-0.5 whitespace-nowrap">
              {language === 'kn' ? 'ಎಚ್ಚರಿಕೆ' : 'Alerts'}
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-nav-sos"
            aria-current={viewMode === 'sos' && !profileModalOpen ? 'page' : undefined}
            onClick={() => {
              handleStopAlertSpeech();
              setProfileModalOpen(false);
              setSosPinPickerActive(false);
              setViewMode('sos');
            }}
            className={`relative flex flex-col items-center justify-center min-h-[48px] mx-0.5 py-1 rounded-xl transition-colors ${
              viewMode === 'sos' && !profileModalOpen
                ? 'bg-[#c81e1e] text-white font-extrabold'
                : activeResidentSos
                  ? 'bg-[#fef2f2] text-[#c81e1e] font-extrabold'
                  : 'text-[#c81e1e] font-bold'
            }`}
          >
            <div className="relative">
              <ShieldAlert
                className={`w-5 h-5 ${
                  viewMode === 'sos' && !profileModalOpen
                    ? 'text-white'
                    : 'text-[#c81e1e]'
                }`}
                aria-hidden="true"
              />
              {activeResidentSos && (
                <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#fef3c7] border border-[#c81e1e] animate-pulse" />
              )}
            </div>
            <span className="text-[10px] mt-0.5 whitespace-nowrap">
              {activeResidentSos ? 'SOS!' : 'SOS'}
            </span>
          </button>

          <button
            type="button"
            data-testid="mobile-nav-profile"
            aria-current={profileModalOpen ? 'page' : undefined}
            onClick={() => {
              handleStopAlertSpeech();
              setProfileModalOpen(true);
            }}
            className={`flex flex-col items-center justify-center min-h-[48px] mx-0.5 py-1 rounded-xl transition-colors ${
              profileModalOpen
                ? 'bg-[#e6f6f1] text-[#064e3b] font-bold'
                : 'text-[#475569]'
            }`}
          >
            <UserCheck
              className={`w-5 h-5 ${profileModalOpen ? 'text-[#0d7a5f]' : ''}`}
              aria-hidden="true"
            />
            <span className="text-[10px] mt-0.5 whitespace-nowrap">
              {language === 'kn' ? 'ಪ್ರೊಫೈಲ್' : 'Profile'}
            </span>
          </button>
        </nav>
      )}

      {/* Village / Gram Panchayat Selector Modal */}
      <VillagePickerModal
        isOpen={villagePickerOpen}
        language={language}
        areas={SAMPLE_VILLAGE_AREAS}
        alerts={alertsCache.alerts}
        selection={areaSelection}
        locationPermission={locationPermission}
        gpsFeedbackMessage={alertGpsMessage}
        onUseMyGpsLocation={handleUseGpsForVillage}
        onSelectPrimaryArea={handleSelectPrimaryVillage}
        onClearPrimaryArea={handleClearPrimaryVillage}
        onToggleWatchedArea={handleToggleWatchedVillage}
        onClose={() => setVillagePickerOpen(false)}
      />

      {/* Manual Starting Location Modal */}
      <ManualLocationModal
        isOpen={manualModalOpen}
        reasonMessage={manualModalReason}
        options={manualStartOptions}
        selectedNodeId={userLocation?.nodeId}
        onSelectIntersection={handleSelectManualIntersection}
        onRetryGps={() => requestDeviceLocation(pendingNavStart)}
        onClose={() => {
          setManualModalOpen(false);
          setPendingNavStart(false);
        }}
      />

      {/* Phase 4 Offline Directory, Editable Contacts & Failure States Modal */}
      <OfflineDirectoryModal
        isOpen={offlineModalOpen}
        isOffline={isOffline}
        cachedShelters={effectiveCachedShelters}
        cachedContacts={cachedContacts}
        shelterFreshness={shelterFreshness}
        contactsFreshness={contactsFreshness}
        activeNotices={activeFailureNotices}
        simulateOffline={simulateOffline}
        simulateStaleCache={simulateStaleCache}
        simulateAllSheltersFull={simulateAllSheltersFull}
        simulateMissingMapKey={simulateMissingMapKey}
        onRefreshCache={handleRefreshOfflineCache}
        onSaveContacts={handleSaveContacts}
        onResetContacts={handleResetContacts}
        onToggleSimulateOffline={() => setSimulateOffline((prev) => !prev)}
        onToggleSimulateStale={() => setSimulateStaleCache((prev) => !prev)}
        onToggleSimulateAllFull={() =>
          setSimulateAllSheltersFull((prev) => !prev)
        }
        onToggleSimulateMissingKey={() =>
          setSimulateMissingMapKey((prev) => !prev)
        }
        onResetAllSimulations={handleResetAllSimulations}
        onOpenManualStart={openChangeManualStartModal}
        onOpenResidentProfile={() => setProfileModalOpen(true)}
        onClose={() => setOfflineModalOpen(false)}
      />

      {/* Unified Resident Profile, Preferences & Permissions Guide Modal */}
      <ResidentProfileModal
        isOpen={profileModalOpen}
        language={language}
        profile={sosState.profile}
        contacts={cachedContacts.contacts}
        areas={SAMPLE_VILLAGE_AREAS}
        areaSelection={areaSelection}
        onChangeLanguage={setLanguage}
        onSelectDefaultVillage={handleSelectPrimaryVillage}
        onSaveProfile={handleSaveSosProfile}
        onSaveContacts={handleSaveContacts}
        onClose={() => setProfileModalOpen(false)}
      />

      {/* Resident "Report a hazard" Modal (Local Demo Save Only) */}
      <ReportHazardModal
        isOpen={reportModalOpen}
        step={reportModalStep}
        language={language}
        draft={reportDraft}
        savedReport={lastSavedReport}
        manualLandmarks={manualStartOptions}
        gpsRequesting={reportGpsRequesting}
        gpsFeedbackMessage={reportGpsMessage}
        onChangeDraft={setReportDraft}
        onChangeStep={setReportModalStep}
        onPickLocationOnMap={handleStartMapPinPicker}
        onRequestMyLocationForIncident={handleRequestMyLocationForIncident}
        onSelectManualLandmark={handleSelectManualLandmarkForReport}
        onSaveDraft={handleSaveReportDraft}
        onSubmitReport={handleSubmitResidentHazardReport}
        onViewSavedPinOnMap={handleViewSavedPinOnMap}
        onOpenInMyReports={handleOpenSavedInMyReports}
        onStartAnotherReport={handleStartAnotherReport}
        onClose={handleCloseReportHazard}
      />

      {/* Honest Simulated 112 Dialer Dialog (Never Auto-Calls) */}
      <Call112Dialog
        isOpen={call112Open}
        language={language}
        onClose={() => setCall112Open(false)}
      />
    </div>
  );
}
