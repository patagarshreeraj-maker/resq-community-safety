import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  Flag,
  LocateOff,
  Map as MapIcon,
  MapPin,
  Navigation,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import type {
  AppLanguage,
  CacheFreshness,
  LocationPermissionState,
  MapPlace,
  RoadIntersection,
  RoadSegment,
  UserStartingLocation,
} from '../types/emergencyMap';
import type {
  AlertAreaSelection,
  AlertFreshnessState,
  EmergencyAlert,
  VillagePanchayatArea,
} from '../types/emergencyAlerts';
import type { PublicPendingReportMapPin } from '../types/hazardReport';
import type { SosRequest } from '../types/sos';
import { getSosLifecycleLabel } from '../utils/sosLogic';
import {
  buildHomePlainStatusSummary,
  selectMostRelevantHomeAlert,
  summarizeHomeMapPlaces,
} from '../utils/homeScreenLogic';
import { getTrustTierMeta, TrustTierIcon } from './AlertTrustBanner';
import { SchematicMap } from './SchematicMap';

interface ResidentHomeViewProps {
  language: AppLanguage;
  areas: VillagePanchayatArea[];
  areaSelection: AlertAreaSelection;
  alerts: EmergencyAlert[];
  alertFreshness: AlertFreshnessState;
  shelterFreshness: CacheFreshness;
  isOffline: boolean;
  locationPermission: LocationPermissionState;
  places: MapPlace[];
  intersections: RoadIntersection[];
  roads: RoadSegment[];
  userLocation: UserStartingLocation | null;
  pendingReportPins: PublicPendingReportMapPin[];
  hasGoogleMapsKey: boolean;
  savedReportsCount: number;
  activeSos: SosRequest | null;
  trustedContactsCount: number;
  onOpenVillagePicker: () => void;
  onOpenAlertDetails: (alert: EmergencyAlert) => void;
  onOpenAlertOnMap: (alert: EmergencyAlert) => void;
  onOpenAlertsInbox: () => void;
  onRefreshAlerts: () => void;
  onTriggerOneTapSos: () => void;
  onOpenSosScreen: () => void;
  onOpenCall112: () => void;
  onOpenEmergencyMap: () => void;
  onOpenReportHazard: () => void;
  onFindSafestShelter: () => void;
  onOpenMyReports: () => void;
  onOpenOfflineDirectory: () => void;
  onOpenResidentProfile: () => void;
}

export function ResidentHomeView({
  language,
  areas,
  areaSelection,
  alerts,
  alertFreshness,
  shelterFreshness,
  isOffline,
  locationPermission,
  places,
  intersections,
  roads,
  userLocation,
  pendingReportPins,
  hasGoogleMapsKey,
  savedReportsCount,
  activeSos,
  trustedContactsCount,
  onOpenVillagePicker,
  onOpenAlertDetails,
  onOpenAlertOnMap,
  onOpenAlertsInbox,
  onRefreshAlerts,
  onTriggerOneTapSos,
  onOpenSosScreen,
  onOpenCall112,
  onOpenEmergencyMap,
  onOpenReportHazard,
  onFindSafestShelter,
  onOpenMyReports,
  onOpenOfflineDirectory,
  onOpenResidentProfile,
}: ResidentHomeViewProps) {
  const isKn = language === 'kn';

  const alertSummary = selectMostRelevantHomeAlert({
    alerts,
    areas,
    areaSelection,
  });
  const statusSummary = buildHomePlainStatusSummary({
    language,
    isOffline,
    alertFreshness,
    shelterFreshness,
    locationPermission,
    hasSelectedArea: alertSummary.primaryArea !== null,
  });
  const mapCounts = summarizeHomeMapPlaces(places);

  const selectedAreaName = alertSummary.primaryArea
    ? isKn
      ? alertSummary.primaryArea.nameKn
      : alertSummary.primaryArea.nameEn
    : null;
  const selectedAreaSub = alertSummary.primaryArea
    ? isKn
      ? alertSummary.primaryArea.panchayatKn
      : alertSummary.primaryArea.panchayatEn
    : null;

  const topAlert = alertSummary.topAlert;
  const topAlertArea = topAlert
    ? (areas.find((a) => a.id === topAlert.areaId) ?? null)
    : null;
  const topAlertCopy = topAlert
    ? (topAlert.copy[language] ?? topAlert.copy.en)
    : null;
  const topAlertTrust = topAlert ? getTrustTierMeta(topAlert.trustTier) : null;
  const topAlertRecommendedAction =
    topAlertCopy && topAlertCopy.placeholderSteps.length > 0
      ? topAlertCopy.placeholderSteps[0]
      : null;

  const activeSosStatusLabel = activeSos
    ? getSosLifecycleLabel(activeSos.status, language)
    : null;

  const isAlertSavedOrOld = isOffline || alertFreshness.isStale;

  return (
    <main
      data-testid="resident-home-screen"
      aria-label={isKn ? 'ResQ ಮುಖ್ಯ ಪುಟ' : 'ResQ Resident Home'}
      className="flex-1 min-h-0 overflow-y-auto bg-[#f4f6f9]"
    >
      <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-10 space-y-5">
        {/* 1. Home Header: ResQ Name, Selected Village/Area, Change Area & Plain-Language Status */}
        <section
          aria-labelledby="home-header-title"
          data-testid="home-header-card"
          className="bg-white rounded-2xl border border-[#d5dde7] p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-semibold text-[#475569]">
                {isKn
                  ? 'ResQ · ನಿವಾಸಿ ತುರ್ತು ಸಹಾಯ (ಪ್ರದರ್ಶನ)'
                  : 'ResQ · Resident Emergency Support (Demo)'}
              </p>
              <div className="flex items-start gap-2">
                <MapPin
                  className={`w-5 h-5 shrink-0 mt-1 ${
                    selectedAreaName ? 'text-[#0d7a5f]' : 'text-[#b45309]'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2
                    id="home-header-title"
                    data-testid="home-selected-area-name"
                    className="text-xl sm:text-2xl font-bold text-[#0f2438] leading-snug"
                    style={{
                      fontFamily: 'var(--font-display)',
                      textWrap: 'balance',
                    }}
                  >
                    {selectedAreaName
                      ? selectedAreaName
                      : isKn
                        ? 'ಯಾವುದೇ ಗ್ರಾಮ ಅಥವಾ ಪ್ರದೇಶ ಆಯ್ಕೆಯಾಗಿಲ್ಲ'
                        : 'No village or area selected'}
                  </h2>
                  <p className="text-sm text-[#475569] mt-0.5">
                    {selectedAreaSub
                      ? selectedAreaSub
                      : isKn
                        ? 'ನಿಮ್ಮ ಪ್ರದೇಶದ ಎಚ್ಚರಿಕೆಗಳನ್ನು ನೋಡಲು ಗ್ರಾಮ ಅಥವಾ ಪಂಚಾಯತ್ ಆಯ್ಕೆಮಾಡಿ.'
                        : 'Choose your village or Gram Panchayat to see alerts for your area.'}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              data-testid="home-change-area-btn"
              onClick={onOpenVillagePicker}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-sm font-bold flex items-center gap-2 shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
            >
              <Compass className="w-4 h-4 text-[#6ee7b7] shrink-0" aria-hidden="true" />
              <span>
                {selectedAreaName
                  ? isKn
                    ? 'ಪ್ರದೇಶ ಬದಲಿಸಿ'
                    : 'Change area'
                  : isKn
                    ? 'ಪ್ರದೇಶ ಆಯ್ಕೆಮಾಡಿ'
                    : 'Select area'}
              </span>
            </button>
          </div>

          {/* Plain-language Network & Location Status line (no static pills — clean unboxed typography) */}
          <div className="pt-3 border-t border-[#e2e8f0] flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span
                data-testid="home-network-status"
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  statusSummary.networkTone === 'offline'
                    ? 'text-[#b91c1c]'
                    : statusSummary.networkTone === 'stale'
                      ? 'text-[#92400e]'
                      : 'text-[#334155]'
                }`}
              >
                {statusSummary.networkTone === 'offline' ? (
                  <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : statusSummary.networkTone === 'stale' ? (
                  <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-[#0d7a5f] shrink-0" aria-hidden="true" />
                )}
                <span>{statusSummary.networkLabel}</span>
              </span>

              <span className="text-[#cbd5e1] hidden sm:inline" aria-hidden="true">
                ·
              </span>

              <span
                data-testid="home-location-status"
                className={`inline-flex items-center gap-1.5 font-medium ${
                  statusSummary.locationTone === 'denied'
                    ? 'text-[#92400e]'
                    : 'text-[#475569]'
                }`}
              >
                {statusSummary.locationTone === 'denied' && (
                  <LocateOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{statusSummary.locationLabel}</span>
              </span>
            </div>

            <span className="text-xs text-[#475569] tabular-nums">
              {isKn ? 'ಕೊನೆಯ ಪರಿಶೀಲನೆ: ' : 'Last checked: '}
              {alertFreshness.formattedTime} · {alertFreshness.ageLabel}
            </span>
          </div>

          {/* Explicit Screen State Notices: Location Denied / Offline / Stale Saved Information */}
          {(locationPermission === 'denied' ||
            isOffline ||
            statusSummary.hasStaleData) && (
            <div className="space-y-2 pt-1">
              {locationPermission === 'denied' && (
                <div
                  role="status"
                  data-testid="home-state-location-denied"
                  className="rounded-xl bg-[#fffbeb] border border-[#f59e0b]/45 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#78350f]"
                >
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <LocateOff
                      className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="font-semibold leading-snug">
                      {isKn
                        ? 'ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ನೀವು ಇನ್ನೂ ನಿಮ್ಮ ಗ್ರಾಮವನ್ನು ಕೈಯಾರೆ ಆಯ್ಕೆಮಾಡಬಹುದು ಮತ್ತು ResQ ಬಳಸಬಹುದು.'
                        : 'Location permission is turned off. You can still pick your village or area manually — ResQ works without GPS.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenVillagePicker}
                    className="min-h-[40px] px-3 rounded-lg bg-white border border-[#f59e0b]/50 text-[#78350f] text-xs font-bold shrink-0 hover:bg-[#fef3c7]"
                  >
                    {isKn ? 'ಕೈಯಾರೆ ಆಯ್ಕೆಮಾಡಿ' : 'Pick area manually'}
                  </button>
                </div>
              )}

              {isOffline && (
                <div
                  role="status"
                  data-testid="home-state-offline"
                  className="rounded-xl bg-[#fef2f2] border border-[#fca5a5] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#881313]"
                >
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <WifiOff
                      className="w-4 h-4 text-[#c81e1e] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="font-semibold leading-snug">
                      {isKn
                        ? 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಇಲ್ಲ. ಈ ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಿದ ಎಚ್ಚರಿಕೆಗಳು, ಆಶ್ರಯಗಳು ಮತ್ತು ವರದಿಗಳನ್ನು ತೋರಿಸಲಾಗುತ್ತಿದೆ.'
                        : 'No internet connection. Showing alerts, shelters, and reports saved on this phone. Information may be out of date.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenOfflineDirectory}
                    className="min-h-[40px] px-3 rounded-lg bg-white border border-[#fca5a5] text-[#881313] text-xs font-bold shrink-0 hover:bg-[#fee2e2]"
                  >
                    {isKn ? 'ಉಳಿಸಿದ ಮಾಹಿತಿ' : 'Saved directory'}
                  </button>
                </div>
              )}

              {!isOffline && statusSummary.hasStaleData && (
                <div
                  role="status"
                  data-testid="home-state-stale"
                  className="rounded-xl bg-[#fffbeb] border border-[#f59e0b]/45 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#78350f]"
                >
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <Clock
                      className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="font-semibold leading-snug">
                      {isKn
                        ? `ಉಳಿಸಿದ ಮಾಹಿತಿ ಹಳೆಯದಾಗಿರಬಹುದು (${alertFreshness.formattedTime}). ಇಂಟರ್ನೆಟ್ ಇದ್ದಾಗ ನವೀಕರಿಸಿ.`
                        : `Saved information may be out of date (last checked ${alertFreshness.formattedTime} · ${alertFreshness.ageLabel}). Refresh to check for newer updates.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshAlerts}
                    className="min-h-[40px] px-3 rounded-lg bg-white border border-[#f59e0b]/50 text-[#78350f] text-xs font-bold flex items-center gap-1.5 shrink-0 hover:bg-[#fef3c7]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isKn ? 'ನವೀಕರಿಸಿ' : 'Refresh'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Active SOS State Banner (Shown prominently at top of Home when an SOS is active) */}
        {activeSos && (
          <section
            aria-label={isKn ? 'ಸಕ್ರಿಯ ತುರ್ತು SOS' : 'Active Emergency SOS'}
            data-testid="home-state-active-sos"
            className="rounded-2xl bg-[#fef2f2] border-2 border-[#c81e1e] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#991b1b]">
                  <ShieldAlert className="w-4 h-4 text-[#c81e1e] shrink-0" aria-hidden="true" />
                  <span>{isKn ? 'ಸಕ್ರಿಯ SOS ವಿನಂತಿ' : 'Active SOS request'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{activeSos.sosCode}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeSosStatusLabel}</span>
                </div>
                <p className="text-base sm:text-lg font-bold text-[#7f1d1d] leading-snug">
                  {activeSos.message}
                </p>
                <p className="text-xs sm:text-sm text-[#881313] font-medium">
                  {isKn
                    ? 'ಪ್ರದರ್ಶನ — ಯಾವುದೇ ನಿಜವಾದ ಸಂಪರ್ಕಗಳು ಅಥವಾ ಅಧಿಕಾರಿಗಳಿಗೆ ತಿಳಿಸಲಾಗಿಲ್ಲ. ನಿಜವಾದ ತುರ್ತು ಪರಿಸ್ಥಿತಿಗಾಗಿ 112 ಗೆ ಕರೆ ಮಾಡಿ.'
                    : 'Demo — no real contacts, responders, or authorities were notified. For a real emergency, call 112.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="home-open-active-sos-btn"
                  onClick={onOpenSosScreen}
                  className="min-h-[48px] px-4 py-2 rounded-xl bg-[#c81e1e] hover:bg-[#991b1b] text-white text-sm font-bold flex items-center gap-2 transition-colors"
                >
                  <span>{isKn ? 'SOS ಸ್ಥಿತಿ ನೋಡಿ' : 'Open SOS status'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenCall112}
                  className="min-h-[48px] px-4 py-2 rounded-xl bg-white hover:bg-[#fee2e2] border border-[#c81e1e] text-[#991b1b] text-sm font-bold flex items-center gap-2 transition-colors"
                >
                  <PhoneCall className="w-4 h-4" aria-hidden="true" />
                  <span>{isKn ? '112 ಕರೆ' : 'Call 112'}</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Main Responsive Content Grid:
            Mobile order: Emergency Alert -> SOS & Call 112 -> Emergency Map -> Quick Actions -> Profile
            Desktop (lg:12 cols): Row 1 = Emergency Alert (7) + SOS & Call 112 (5) above the fold; Row 2 = Emergency Map (7) + Quick Actions & Profile (5) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* 2. Emergency Alert Card (Row 1 Left on Desktop) */}
          <section
            aria-labelledby="home-alert-heading"
            data-testid="home-alert-section"
            className="lg:col-span-7 bg-white rounded-2xl border border-[#d5dde7] p-4 sm:p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="home-alert-heading"
                  className="text-base sm:text-lg font-bold text-[#0f2438] flex items-center gap-2"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <Bell className="w-5 h-5 text-[#0f2438] shrink-0" aria-hidden="true" />
                  <span>{isKn ? 'ತುರ್ತು ಎಚ್ಚರಿಕೆ' : 'Emergency alert'}</span>
                </h3>
                <button
                  type="button"
                  onClick={onOpenAlertsInbox}
                  className="min-h-[40px] px-2.5 text-sm font-bold text-[#0d7a5f] hover:text-[#09614b] flex items-center gap-1 transition-colors"
                >
                  <span>{isKn ? 'ಎಲ್ಲಾ ಎಚ್ಚರಿಕೆಗಳು' : 'All alerts'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {alertSummary.kind === 'no_area' ? (
                <div
                  data-testid="home-state-no-area"
                  className="rounded-xl bg-[#f8fafc] border border-[#cbd5e1] p-4 sm:p-5 space-y-3"
                >
                  <p className="text-base font-bold text-[#0f2438]">
                    {isKn
                      ? 'ಸ್ಥಳೀಯ ಎಚ್ಚರಿಕೆಗಳನ್ನು ನೋಡಲು ನಿಮ್ಮ ಪ್ರದೇಶ ಆಯ್ಕೆಮಾಡಿ'
                      : 'Choose your area to see local alerts'}
                  </p>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {isKn
                      ? `ಪ್ರಸ್ತುತ ಯಾವುದೇ ಗ್ರಾಮ ಅಥವಾ ಪಂಚಾಯತ್ ಆಯ್ಕೆಯಾಗಿಲ್ಲ. ಎಲ್ಲಾ ಮಾದರಿ ಪ್ರದೇಶಗಳಲ್ಲಿ ${alertSummary.activeCountAllAreas} ಸಕ್ರಿಯ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆಗಳಿವೆ.`
                      : `No village or Gram Panchayat is selected yet. There are ${alertSummary.activeCountAllAreas} active demo alerts across sample areas.`}
                  </p>
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={onOpenVillagePicker}
                      className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm font-bold flex items-center gap-2 transition-colors"
                    >
                      <MapPin className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {isKn ? 'ಗ್ರಾಮ / ಪ್ರದೇಶ ಆಯ್ಕೆಮಾಡಿ' : 'Choose your village or area'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenAlertsInbox}
                      className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-[#0f2438] text-sm font-bold transition-colors"
                    >
                      {isKn ? 'ಎಲ್ಲಾ ಎಚ್ಚರಿಕೆ ನೋಡಿ' : 'Browse all demo alerts'}
                    </button>
                  </div>
                </div>
              ) : alertSummary.kind === 'no_active_alerts' ? (
                <div
                  data-testid="home-state-no-active-alerts"
                  className="rounded-xl bg-[#f0fdf4] border border-[#bbf7d0] p-4 sm:p-5 space-y-2.5"
                >
                  <div className="flex items-start gap-3">
                    <CheckCircle2
                      className="w-6 h-6 text-[#15803d] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-base sm:text-lg font-bold text-[#14532d]">
                        {isKn
                          ? 'ಈ ಪ್ರದೇಶಕ್ಕೆ ಯಾವುದೇ ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳಿಲ್ಲ'
                          : 'No active alerts for this area'}
                      </p>
                      <p className="text-sm text-[#166534] leading-relaxed">
                        {selectedAreaName} ·{' '}
                        {isKn
                          ? `ಕೊನೆಯ ಪರಿಶೀಲನೆ: ${alertFreshness.formattedTime} (${alertFreshness.ageLabel})`
                          : `Last checked ${alertFreshness.formattedTime} (${alertFreshness.ageLabel})`}
                      </p>
                      {isAlertSavedOrOld && (
                        <p className="text-xs font-semibold text-[#92400e] pt-1">
                          {isOffline
                            ? isKn
                              ? 'ಉಳಿಸಿದ ಮಾಹಿತಿ (ಆಫ್‌ಲೈನ್) — ಇಂಟರ್ನೆಟ್ ಬಂದಾಗ ಹೊಸ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.'
                              : 'Saved offline — conditions can change. Check again when internet returns.'
                            : isKn
                              ? 'ಉಳಿಸಿದ ಮಾಹಿತಿ ಹಳೆಯದಾಗಿರಬಹುದು — ನವೀಕರಿಸಲು ಪರಿಶೀಲಿಸಿ.'
                              : 'Saved information may be out of date — refresh to check for new updates.'}
                        </p>
                      )}
                      <p className="text-xs text-[#475569] pt-1">
                        {isKn
                          ? 'ಪ್ರದರ್ಶನ ಮಾಹಿತಿ — ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಎಚ್ಚರಿಕೆಗಳಿಗಾಗಿ ಸ್ಥಳೀಯ ಅಧಿಕಾರಿಗಳ ಸೂಚನೆ ಅನುಸರಿಸಿ.'
                          : 'Demo data only — no official government alert feed is connected yet.'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                topAlert &&
                topAlertCopy &&
                topAlertTrust && (
                  <div data-testid="home-alert-card-active" className="space-y-3">
                    {/* Clickable Alert Summary Button opens full Alert Details */}
                    <button
                      type="button"
                      data-testid="home-top-alert-card"
                      onClick={() => onOpenAlertDetails(topAlert)}
                      className={`w-full text-left rounded-xl border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438] ${
                        topAlert.severity === 'high'
                          ? 'bg-[#fffbfb] border-[#fca5a5] hover:bg-[#fef2f2]'
                          : 'bg-[#f8fafc] border-[#cbd5e1] hover:bg-[#f1f5f9]'
                      }`}
                    >
                      {/* Clean unboxed status & trust line (no pill sandwich) */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold mb-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 ${
                            topAlert.trustTier === 'official_partner_only'
                              ? 'text-[#0f2438]'
                              : topAlert.trustTier === 'verified_local_demo'
                                ? 'text-[#1e3a8a]'
                                : topAlert.trustTier === 'unverified_local_demo'
                                  ? 'text-[#334155]'
                                  : 'text-[#92400e]'
                          }`}
                        >
                          <TrustTierIcon tier={topAlert.trustTier} className="w-4 h-4 shrink-0" />
                          <span>
                            {isKn ? topAlertTrust.shortLabelKn : topAlertTrust.shortLabelEn}
                          </span>
                        </span>

                        {isAlertSavedOrOld && (
                          <>
                            <span className="text-[#94a3b8]" aria-hidden="true">
                              ·
                            </span>
                            <span
                              data-testid="home-alert-saved-or-stale-label"
                              className="text-[#b91c1c]"
                            >
                              {isOffline
                                ? isKn
                                  ? 'ಆಫ್‌ಲೈನ್ ಉಳಿಸಿದ ಮಾಹಿತಿ'
                                  : 'Saved offline · May be out of date'
                                : isKn
                                  ? 'ಹಳೆಯದಾಗಿರಬಹುದು'
                                  : 'Saved · May be out of date'}
                            </span>
                          </>
                        )}

                        {alertSummary.isFromWatchedArea && (
                          <>
                            <span className="text-[#94a3b8]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#1d4ed8]">
                              {isKn ? 'ಕುಟುಂಬದ ಪ್ರದೇಶ' : 'Watched family area'}
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-lg sm:text-xl font-bold text-[#0f2438] leading-snug">
                        {topAlertCopy.title}
                      </p>

                      <p className="text-sm text-[#334155] leading-relaxed mt-1.5">
                        {topAlertCopy.plainSummary}
                      </p>

                      {/* Metadata: Affected area & Updated side-by-side even on mobile, Source full width */}
                      <dl className="mt-3 pt-2.5 border-t border-[#e2e8f0] grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm">
                        <div>
                          <dt className="text-[#64748b] font-medium">
                            {isKn ? 'ಪೀಡಿತ ಪ್ರದೇಶ' : 'Affected area'}
                          </dt>
                          <dd className="font-semibold text-[#0f2438]">
                            {topAlertArea
                              ? isKn
                                ? topAlertArea.nameKn
                                : topAlertArea.nameEn
                              : topAlertCopy.areaLandmarkNote}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-[#64748b] font-medium">
                            {isKn ? 'ನವೀಕರಿಸಿದ ಸಮಯ' : 'Updated'}
                          </dt>
                          <dd className="font-semibold text-[#0f2438] tabular-nums">
                            {topAlert.updatedLabel}
                          </dd>
                        </div>
                        <div className="col-span-2">
                          <dt className="text-[#64748b] font-medium">
                            {isKn ? 'ಮೂಲ' : 'Source'}
                          </dt>
                          <dd className="font-semibold text-[#0f2438]">
                            {isKn ? topAlert.sourceNameKn : topAlert.sourceNameEn}
                          </dd>
                        </div>
                      </dl>

                      {topAlertRecommendedAction && (
                        <div className="mt-2.5 pt-2.5 border-t border-[#e2e8f0]">
                          <p className="text-xs font-semibold text-[#64748b]">
                            {isKn ? 'ಸೂಚಿಸಲಾದ ಕ್ರಮ (ಮಾದರಿ)' : 'Recommended action (demo note)'}
                          </p>
                          <p className="text-sm font-medium text-[#14212e] mt-0.5 leading-snug">
                            {topAlertRecommendedAction}
                          </p>
                        </div>
                      )}
                    </button>

                    {/* Alert Card Direct Actions: Details & Affected Area on Map */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        data-testid="home-alert-open-map-btn"
                        onClick={() => onOpenAlertOnMap(topAlert)}
                        className="flex-1 sm:flex-none min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                      >
                        <MapIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {isKn ? 'ನಕ್ಷೆಯಲ್ಲಿ ಪೀಡಿತ ಪ್ರದೇಶ ನೋಡಿ' : 'View affected area on map'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenAlertDetails(topAlert)}
                        className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f2438] text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>{isKn ? 'ವಿವರಗಳು' : 'Alert details'}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>

                      {alertSummary.activeCountInArea > 1 && (
                        <span className="text-xs font-semibold text-[#475569] tabular-nums ml-auto">
                          {isKn
                            ? `ಈ ಪ್ರದೇಶದಲ್ಲಿ ಒಟ್ಟು ${alertSummary.activeCountInArea} ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳು`
                            : `${alertSummary.activeCountInArea} active demo alerts in this area`}
                        </span>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          </section>

          {/* 3 & 4. Prominent SOS Action & Distinct Call 112 Action (Row 1 Right on Desktop — immediately above the fold) */}
          <section
            aria-labelledby="home-emergency-help-heading"
            data-testid="home-sos-section"
            className="lg:col-span-5 bg-white rounded-2xl border border-[#d5dde7] p-4 sm:p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3.5">
              <div>
                <h3
                  id="home-emergency-help-heading"
                  className="text-base sm:text-lg font-bold text-[#0f2438]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {isKn ? 'ತುರ್ತು ಸಹಾಯ ಬೇಕೇ?' : 'Need emergency help right now?'}
                </h3>
                <p className="text-xs sm:text-sm text-[#475569] mt-1 leading-relaxed">
                  {isKn
                    ? 'ಒಂದೇ ಸ್ಪರ್ಶದಲ್ಲಿ SOS ಪ್ರಾರಂಭಿಸಿ (ಸಹಾಯದ ಪ್ರಕಾರ ಮತ್ತು ಟಿಪ್ಪಣಿ ಐಚ್ಛಿಕ), ಅಥವಾ 112 ಡಯಲ್ ಮಾಡಿ.'
                    : 'One tap starts a default "I need emergency help" SOS request (help type and note are optional), or open 112 in your dialer.'}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  data-testid="home-sos-btn"
                  onClick={activeSos ? onOpenSosScreen : onTriggerOneTapSos}
                  className="min-h-[64px] px-5 py-3.5 rounded-2xl bg-[#c81e1e] hover:bg-[#991b1b] active:scale-[0.99] text-white font-extrabold text-base flex items-center justify-center gap-3 shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c81e1e]"
                >
                  <ShieldAlert className="w-6 h-6 shrink-0" aria-hidden="true" />
                  <span className="text-left leading-tight">
                    <span className="block">
                      {activeSos
                        ? isKn
                          ? 'ಸಕ್ರಿಯ SOS ತೆರೆಯಿರಿ'
                          : 'Open Active SOS'
                        : isKn
                          ? 'ತುರ್ತು SOS ಕಳುಹಿಸಿ'
                          : 'Emergency SOS'}
                    </span>
                    <span className="block text-xs font-medium text-[#fee2e2]">
                      {activeSos
                        ? activeSos.sosCode
                        : isKn
                          ? '1 ಸ್ಪರ್ಶ · ಪ್ರದರ್ಶನ ಮಾದರಿ'
                          : '1-tap request · Demo mode'}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  data-testid="home-call-112-btn"
                  onClick={onOpenCall112}
                  className="min-h-[60px] px-5 py-3.5 rounded-2xl bg-[#fef2f2] hover:bg-[#fee2e2] border-2 border-[#c81e1e] text-[#881313] font-extrabold text-base flex items-center justify-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c81e1e]"
                >
                  <PhoneCall className="w-6 h-6 text-[#c81e1e] shrink-0" aria-hidden="true" />
                  <span className="text-left leading-tight">
                    <span className="block">
                      {isKn ? '112 ಗೆ ಕರೆ ಮಾಡಿ' : 'Call 112'}
                    </span>
                    <span className="block text-xs font-semibold text-[#991b1b]">
                      {isKn ? 'ಫೋನ್ ಡಯಲರ್ ತೆರೆಯುತ್ತದೆ' : 'Opens dialer · You confirm call'}
                    </span>
                  </span>
                </button>
              </div>
            </div>

            <p className="text-xs text-[#475569] leading-relaxed pt-2 border-t border-[#e2e8f0]">
              {isKn
                ? 'ಪ್ರದರ್ಶನ ಸೂಚನೆ: ಯಾವುದೇ SOS ಸರ್ವರ್ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲದ ಕಾರಣ SOS ವಿನಂತಿಗಳು ಈ ಫೋನ್‌ನಲ್ಲಿ ಮಾತ್ರ ಉಳಿಯುತ್ತವೆ. ಯಾವುದೇ ಸಂಪರ್ಕಗಳು ಅಥವಾ ಅಧಿಕಾರಿಗಳಿಗೆ ಸಂದೇಶ ಹೋಗುವುದಿಲ್ಲ.'
                : 'Demo notice: No live SOS server is connected yet, so SOS requests stay on this device only. No contacts, responders, or government agencies are notified.'}
            </p>
          </section>

          {/* 5. Emergency Map Preview Card (Row 2 Left on Desktop, 3rd card on Mobile) */}
          <section
            aria-labelledby="home-map-card-heading"
            data-testid="home-map-preview-card"
            className="lg:col-span-7 bg-white rounded-2xl border border-[#d5dde7] overflow-hidden flex flex-col justify-between"
          >
            <div className="p-4 sm:p-5 pb-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3
                  id="home-map-card-heading"
                  className="text-base sm:text-lg font-bold text-[#0f2438] flex items-center gap-2"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  <MapIcon className="w-5 h-5 text-[#0d7a5f] shrink-0" aria-hidden="true" />
                  <span>{isKn ? 'ತುರ್ತು ನಕ್ಷೆ' : 'Emergency Map'}</span>
                </h3>
                <span className="text-xs font-semibold text-[#92400e]">
                  {isKn ? 'ಪ್ರದರ್ಶನ ಮಾದರಿ' : 'Demo map'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#475569] tabular-nums">
                {isKn
                  ? `${mapCounts.openShelters} ತೆರೆದ ಆಶ್ರಯಗಳು · ${mapCounts.confirmedHazards + mapCounts.unconfirmedHazards} ಅಪಾಯದ ಗುರುತುಗಳು · ${mapCounts.safeGrounds} ಸುರಕ್ಷಿತ ಸ್ಥಳಗಳು (ಮಾದರಿ ಮಾಹಿತಿ)`
                  : `${mapCounts.openShelters} open shelters · ${mapCounts.confirmedHazards + mapCounts.unconfirmedHazards} hazard markers · ${mapCounts.safeGrounds} safe grounds (sample data)`}
              </p>
            </div>

            {/* Clean non-interactive preview of existing SchematicMap with compact markers */}
            <div className="relative h-[220px] sm:h-[265px] mx-4 sm:mx-5 rounded-xl overflow-hidden border border-[#cbd5e1] bg-[#eef2f5]">
              <div className="w-full h-full pointer-events-none select-none" aria-hidden="true">
                <SchematicMap
                  places={places}
                  intersections={intersections}
                  roads={roads}
                  selectedPlaceId={null}
                  onSelectPlace={() => {}}
                  userLocation={userLocation}
                  activeRoute={null}
                  secondaryRoute={null}
                  extraBlockedRoadIds={[]}
                  zoom={1}
                  panX={0}
                  panY={0}
                  bearing={0}
                  mapStyle="normal"
                  hasGoogleMapsKey={hasGoogleMapsKey}
                  onZoomChange={() => {}}
                  onPanChange={() => {}}
                  onBearingChange={() => {}}
                  onRecenter={() => {}}
                  onToggleMapStyle={() => {}}
                  focusedAlertZone={
                    topAlert
                      ? {
                          point: topAlert.mapFocusPoint,
                          radiusPercent: topAlert.affectedRadiusPercent,
                          severity: topAlert.severity,
                          label: (topAlertCopy ?? topAlert.copy.en).title,
                        }
                      : null
                  }
                  pendingReportPins={pendingReportPins}
                  previewOnly
                />
              </div>
              <button
                type="button"
                onClick={onOpenEmergencyMap}
                aria-label={isKn ? 'ಪೂರ್ಣ ತುರ್ತು ನಕ್ಷೆ ತೆರೆಯಿರಿ' : 'Open full Emergency Map'}
                className="absolute inset-0 bg-gradient-to-t from-[#0f2438]/20 via-transparent to-transparent hover:from-[#0f2438]/30 transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0f2438]"
              />
              <div className="absolute left-2.5 bottom-2.5 pointer-events-none bg-white/95 border border-[#cbd5e1] rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[#0f2438]">
                {isKn
                  ? 'ಕಾಲ್ಪನಿಕ ಮಾದರಿ ನಕ್ಷೆ · ನೇರ ಸ್ಥಳವಲ್ಲ'
                  : 'Sample practice map · Not live data'}
              </div>
            </div>

            {/* Compact plain-language key for preview pins + Open Emergency Map CTA */}
            <div className="p-4 sm:p-5 pt-3 space-y-3">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0d7a5f]" aria-hidden="true" />
                  <span>{isKn ? 'ತೆರೆದ ಆಶ್ರಯ' : 'Open shelter'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#c81e1e]" aria-hidden="true" />
                  <span>{isKn ? 'ಅಪಾಯ / ರಸ್ತೆ ಬಂದ್' : 'Hazard / blocked'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#15803d]" aria-hidden="true" />
                  <span>{isKn ? 'ಸುರಕ್ಷಿತ ಸ್ಥಳ' : 'Safe ground'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full border border-dashed border-[#b45309] bg-[#fffbeb]" aria-hidden="true" />
                  <span>{isKn ? 'ಪರಿಶೀಲನೆಗೆ ಬಾಕಿ' : 'Pending review'}</span>
                </span>
              </div>

              <button
                type="button"
                data-testid="home-open-map-btn"
                onClick={onOpenEmergencyMap}
                className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7a5f]"
              >
                <MapIcon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{isKn ? 'ತುರ್ತು ನಕ್ಷೆ ತೆರೆಯಿರಿ' : 'Open Emergency Map'}</span>
              </button>

              {isOffline && (
                <p className="text-xs text-[#881313] font-medium">
                  {isKn
                    ? 'ಆಫ್‌ಲೈನ್: ಉಳಿಸಿದ ಆಶ್ರಯ ಪಟ್ಟಿ ಓದಬಹುದು, ಆದರೆ ನೇರ Google ನಕ್ಷೆ ಟೈಲ್‌ಗಳಿಗೆ ಇಂಟರ್ನೆಟ್ ಬೇಕು.'
                    : 'Offline: Saved shelter details remain readable, while live Google map tiles require internet.'}
                </p>
              )}
            </div>
          </section>

          {/* 6. Quick Actions & Resident Preparedness Column (Row 2 Right on Desktop) */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <section
              aria-labelledby="home-quick-actions-heading"
              data-testid="home-quick-actions"
              className="bg-white rounded-2xl border border-[#d5dde7] p-4 sm:p-5 space-y-3"
            >
              <h3
                id="home-quick-actions-heading"
                className="text-base sm:text-lg font-bold text-[#0f2438]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isKn ? 'ತ್ವರಿತ ಕ್ರಮಗಳು' : 'Quick actions'}
              </h3>

              <div className="grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  data-testid="home-quick-report-btn"
                  onClick={onOpenReportHazard}
                  className="min-h-[64px] px-4 py-3 rounded-xl border border-[#f59e0b]/50 bg-[#fffbeb] hover:bg-[#fef3c7] text-left flex items-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b45309]"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#fef3c7] border border-[#f59e0b]/40 flex items-center justify-center shrink-0">
                    <Flag className="w-5 h-5 text-[#92400e]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm sm:text-base font-bold text-[#0f2438] leading-snug">
                      {isKn ? 'ಅಪಾಯ ವರದಿ ಮಾಡಿ' : 'Report a hazard'}
                    </p>
                    <p className="text-xs text-[#78350f] mt-0.5">
                      {isKn ? 'ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗುತ್ತದೆ (ಪ್ರದರ್ಶನ)' : 'Saved locally (Demo)'}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#92400e] shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  data-testid="home-quick-shelter-btn"
                  onClick={onFindSafestShelter}
                  className="min-h-[64px] px-4 py-3 rounded-xl border border-[#99f6e4] bg-[#f0fdfa] hover:bg-[#ccfbf1] text-left flex items-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d7a5f]"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#d1fae5] border border-[#6ee7b7] flex items-center justify-center shrink-0">
                    <Navigation className="w-5 h-5 text-[#065f46]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm sm:text-base font-bold text-[#0f2438] leading-snug">
                      {isKn ? 'ಆಶ್ರಯ ಹುಡುಕಿ' : 'Find a shelter'}
                    </p>
                    <p className="text-xs text-[#065f46] mt-0.5 tabular-nums">
                      {isKn
                        ? `${mapCounts.openShelters} ತೆರೆದ ಮಾದರಿ ಆಶ್ರಯಗಳು`
                        : `${mapCounts.openShelters} open demo shelters`}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#065f46] shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  data-testid="home-quick-my-reports-btn"
                  onClick={onOpenMyReports}
                  className="min-h-[64px] px-4 py-3 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#edf1f6] text-left flex items-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#cbd5e1] flex items-center justify-center shrink-0">
                    <ClipboardList className="w-5 h-5 text-[#0f2438]" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm sm:text-base font-bold text-[#0f2438] leading-snug">
                      {isKn ? 'ನನ್ನ ವರದಿಗಳು' : 'My reports'}
                    </p>
                    <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
                      {savedReportsCount > 0
                        ? isKn
                          ? `${savedReportsCount} ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ`
                          : `${savedReportsCount} saved on this phone`
                        : isKn
                          ? 'ಇನ್ನೂ ವರದಿಗಳಿಲ್ಲ'
                          : 'No saved reports yet'}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
                </button>
              </div>
            </section>

            {/* Resident Profile & Saved Offline Preparedness Card */}
            <section
              aria-labelledby="home-preparedness-heading"
              className="bg-white rounded-2xl border border-[#d5dde7] p-4 sm:p-5 space-y-3"
            >
              <h3
                id="home-preparedness-heading"
                className="text-base font-bold text-[#0f2438]"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isKn ? 'ನಿಮ್ಮ ವಿವರಗಳು ಮತ್ತು ಉಳಿಸಿದ ಮಾಹಿತಿ' : 'Your profile & saved info'}
              </h3>

              <div className="space-y-2 text-sm text-[#334155]">
                <p className="flex items-start gap-2">
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      trustedContactsCount === 0 ? 'text-[#b45309]' : 'text-[#0d7a5f]'
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {trustedContactsCount > 0
                      ? isKn
                        ? `${trustedContactsCount} ನಂಬಿಕಸ್ತ SOS ಸಂಪರ್ಕಗಳನ್ನು ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ.`
                        : `${trustedContactsCount} trusted SOS contact${trustedContactsCount === 1 ? '' : 's'} selected on this phone.`
                      : isKn
                        ? 'ಇನ್ನೂ ಯಾವುದೇ ನಂಬಿಕಸ್ತ SOS ಸಂಪರ್ಕಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿಲ್ಲ.'
                        : 'No trusted SOS contacts chosen yet. You can add them in your profile.'}
                  </span>
                </p>
                <p className="text-xs text-[#475569] tabular-nums">
                  {isKn
                    ? `ಆಶ್ರಯ ಪಟ್ಟಿ ಉಳಿಸಲಾಗಿದೆ: ${shelterFreshness.formattedTime} (${shelterFreshness.ageLabel})`
                    : `Shelter list saved at ${shelterFreshness.formattedTime} (${shelterFreshness.ageLabel})`}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  data-testid="home-open-profile-btn"
                  onClick={onOpenResidentProfile}
                  className="flex-1 min-h-[46px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#edf1f6] text-[#0f2438] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                >
                  <UserCheck className="w-4 h-4 text-[#0d7a5f] shrink-0" aria-hidden="true" />
                  <span>{isKn ? 'ಪ್ರೊಫೈಲ್ ಮತ್ತು ಅನುಮತಿಗಳು' : 'Profile & permissions'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenOfflineDirectory}
                  className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f2438] text-sm font-bold transition-colors"
                >
                  {isKn ? 'ಉಳಿಸಿದ ಮಾಹಿತಿ' : 'Saved & Help'}
                </button>
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
