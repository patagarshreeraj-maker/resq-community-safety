import {
  AlertTriangle,
  BedDouble,
  CheckCircle2,
  Clock,
  Crosshair,
  Home,
  MapPin,
  Navigation,
  Route as RouteIcon,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import type { GeoPoint, MapPlace, ShelterPlace } from '../types/emergencyMap';
import { calculateDistanceKm, formatDistance } from '../utils/mapLogic';
import { speakGuidanceText } from '../utils/speechGuidance';

interface PlaceDetailSheetProps {
  place: MapPlace;
  origin: GeoPoint;
  originIsUserSet: boolean;
  onClose: () => void;
  onCenterOnMap: (place: MapPlace) => void;
  onSetAsManualStart: (place: MapPlace) => void;
  onRouteToShelter: (shelter: ShelterPlace) => void;
  onFindSafestShelter: () => void;
}

function buildPlaceSummaryForSpeech(place: MapPlace, distanceLabel: string): string {
  if (place.category === 'shelters') {
    if (place.status === 'open' && place.availableBeds > 0) {
      return `${place.name}. Open shelter, ${distanceLabel}. ${place.availableBeds} beds available. Supplies include ${place.supplies.slice(0, 3).join(', ')}. Demo data only.`;
    }
    return `${place.name}. This shelter is currently full with zero beds available. Please check an open shelter instead. Demo data only.`;
  }
  if (place.category === 'hazards') {
    const status =
      place.confirmationStatus === 'confirmed'
        ? 'Confirmed road danger. Avoid this road.'
        : 'Reported road problem, waiting for check.';
    return `${place.name}. ${place.hazardType}. ${status} ${place.advisory} Demo data only.`;
  }
  return `${place.name}. Safe high ground, ${distanceLabel}. ${place.elevationNote} Demo data only.`;
}

export function PlaceDetailSheet({
  place,
  origin,
  originIsUserSet,
  onClose,
  onCenterOnMap,
  onSetAsManualStart,
  onRouteToShelter,
  onFindSafestShelter,
}: PlaceDetailSheetProps) {
  const distanceLabel = formatDistance(
    calculateDistanceKm(origin, place.location)
  );

  const handleListenAloud = () => {
    speakGuidanceText(buildPlaceSummaryForSpeech(place, distanceLabel), {
      isMuted: false,
    });
  };

  return (
    <aside
      aria-label={`Details for ${place.name}`}
      className="bg-white border-t lg:border lg:rounded-2xl border-[#d5dde7] shadow-lg p-4 sm:p-5 text-[#14212e]"
    >
      {/* Header row with Listen Aloud helper for low-literacy accessibility */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap text-xs font-bold mb-1">
            {place.category === 'shelters' && (
              <span
                className={`inline-flex items-center gap-1 ${
                  place.status === 'open' && place.availableBeds > 0
                    ? 'text-[#0d7a5f]'
                    : 'text-[#64748b]'
                }`}
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                <span>
                  {place.status === 'open' && place.availableBeds > 0
                    ? 'OPEN SHELTER'
                    : 'SHELTER FULL'}
                </span>
              </span>
            )}
            {place.category === 'hazards' && (
              <span
                className={`inline-flex items-center gap-1 ${
                  place.confirmationStatus === 'confirmed'
                    ? 'text-[#c81e1e]'
                    : 'text-[#b45309]'
                }`}
              >
                {place.confirmationStatus === 'confirmed' ? (
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Clock className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {place.confirmationStatus === 'confirmed'
                    ? 'ROAD BLOCKED · AVOID'
                    : 'UNCONFIRMED REPORT'}
                </span>
              </span>
            )}
            {place.category === 'safeAreas' && (
              <span className="inline-flex items-center gap-1 text-[#15803d]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>SAFE HIGH GROUND</span>
              </span>
            )}
            <span aria-hidden="true" className="text-[#94a3b8]">
              ·
            </span>
            <span className="text-[#475569] font-medium">{place.lastUpdated}</span>
          </div>

          <h2
            className="text-lg sm:text-xl font-bold text-[#0f2438] leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {place.name}
          </h2>
          <p className="text-sm text-[#475569] mt-0.5 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 shrink-0 text-[#64748b]" aria-hidden="true" />
            <span>{place.address}</span>
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleListenAloud}
            aria-label={`Listen: read details for ${place.name} aloud`}
            className="min-h-[44px] px-3 rounded-xl bg-[#eff6ff] hover:bg-[#dbeafe] border border-[#bfdbfe] text-[#1e3a8a] text-xs font-bold flex items-center gap-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
          >
            <Volume2 className="w-4 h-4 text-[#1d4ed8]" aria-hidden="true" />
            <span>Listen</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Close details for ${place.name}`}
            className="w-11 h-11 rounded-xl bg-[#edf1f6] hover:bg-[#e2e8f0] flex items-center justify-center text-[#475569] shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* High-readability Key Info Strip */}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5 bg-[#f4f6f9] border border-[#e2e8f0] rounded-xl p-3.5 text-sm">
        {place.category === 'shelters' && (
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                place.status === 'open' && place.availableBeds > 0
                  ? 'bg-[#e6f6f1] text-[#0d7a5f]'
                  : 'bg-[#e2e8f0] text-[#64748b]'
              }`}
            >
              <BedDouble className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold tabular-nums text-[#0f2438]">
                {place.availableBeds} beds ready
              </p>
              <p className="text-xs text-[#475569]">
                of {place.totalBeds} total
              </p>
            </div>
          </div>
        )}

        {place.category === 'hazards' && (
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                place.severity === 'high'
                  ? 'bg-[#fef2f2] text-[#c81e1e]'
                  : 'bg-[#fef3c7] text-[#b45309]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-[#0f2438] capitalize">
                {place.severity} risk
              </p>
              <p className="text-xs text-[#475569]">{place.hazardType}</p>
            </div>
          </div>
        )}

        {place.category === 'safeAreas' && (
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#ecfdf3] text-[#15803d] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-[#0f2438]">Dry high ground</p>
              <p className="text-xs text-[#475569]">{place.capacityEstimate}</p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#eff6ff] text-[#1d4ed8] flex items-center justify-center shrink-0">
            <Navigation className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-bold tabular-nums text-[#0f2438]">
              {distanceLabel}
            </p>
            <p className="text-xs text-[#475569]">
              {originIsUserSet ? 'From your start' : 'From center'}
            </p>
          </div>
        </div>
      </div>

      {/* Category-specific plain-language details */}
      <div className="mt-3.5 space-y-2.5 text-sm">
        {place.category === 'shelters' && (
          <>
            <div>
              <h3 className="text-xs font-bold text-[#475569] mb-1">
                What is available here (demo)
              </h3>
              <p className="text-[#14212e] leading-relaxed font-medium">
                {place.supplies.join(' · ')}
              </p>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] bg-[#f4f6f9] border border-[#e2e8f0] rounded-xl px-3.5 py-2.5">
              {place.accessibilityNote}
            </p>
          </>
        )}

        {place.category === 'hazards' && (
          <>
            <div
              className={`rounded-xl px-3.5 py-3 border text-sm ${
                place.confirmationStatus === 'confirmed'
                  ? 'bg-[#fef2f2] border-[#fca5a5] text-[#881313]'
                  : 'bg-[#fef3c7] border-[#f59e0b]/50 text-[#78350f]'
              }`}
            >
              <p className="font-bold mb-0.5">{place.hazardType}</p>
              <p className="leading-relaxed">{place.advisory}</p>
            </div>
            <p className="text-xs text-[#475569]">
              Status:{' '}
              <strong className="text-[#14212e]">
                {place.confirmationStatus === 'confirmed'
                  ? 'Confirmed by local check'
                  : 'Reported — waiting for check'}
              </strong>{' '}
              · {place.reportedAt}
            </p>
          </>
        )}

        {place.category === 'safeAreas' && (
          <>
            <p className="text-[#14212e] leading-relaxed font-medium">
              {place.elevationNote}
            </p>
            <div>
              <h3 className="text-xs font-bold text-[#475569] mb-1">
                Facilities here (demo)
              </h3>
              <p className="text-[#14212e] leading-relaxed">
                {place.facilities.join(' · ')}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Primary & Secondary Actions */}
      <div className="mt-4 space-y-2.5">
        {place.category === 'shelters' &&
          (place.status === 'open' && place.availableBeds > 0 ? (
            <button
              type="button"
              onClick={() => onRouteToShelter(place)}
              className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-sm transition-colors active:scale-[0.99]"
            >
              <RouteIcon className="w-5 h-5 text-[#a7f3d0]" aria-hidden="true" />
              <span>Show safe way here (Demo)</span>
            </button>
          ) : (
            <div className="rounded-xl bg-[#fef3c7] border border-[#f59e0b]/50 p-3.5 text-xs sm:text-sm text-[#78350f] space-y-2.5">
              <p className="font-bold">
                This shelter is full (0 beds). Pick an open shelter instead.
              </p>
              <button
                type="button"
                onClick={onFindSafestShelter}
                className="w-full min-h-[48px] px-4 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm font-bold flex items-center justify-center gap-2"
              >
                <RouteIcon className="w-4 h-4" aria-hidden="true" />
                <span>Find safest open shelter</span>
              </button>
            </div>
          ))}

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onCenterOnMap(place)}
            className="flex-1 min-h-[46px] px-4 py-2 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
          >
            <Crosshair className="w-4 h-4" aria-hidden="true" />
            <span>Show on map</span>
          </button>

          {place.category !== 'hazards' && (
            <button
              type="button"
              onClick={() => onSetAsManualStart(place)}
              className="min-h-[46px] px-4 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-sm font-semibold whitespace-nowrap transition-colors active:scale-[0.99]"
            >
              Start here
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
