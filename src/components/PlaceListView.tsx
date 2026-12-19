import {
  AlertTriangle,
  ChevronRight,
  Clock,
  Home,
  SearchX,
  ShieldCheck,
} from 'lucide-react';
import type { GeoPoint, MapPlace } from '../types/emergencyMap';
import { formatDistance, sortPlacesByDistance } from '../utils/mapLogic';

interface PlaceListViewProps {
  places: MapPlace[];
  origin: GeoPoint;
  originLabel: string;
  selectedPlaceId: string | null;
  onSelectPlace: (place: MapPlace) => void;
  onResetFilters: () => void;
}

export function PlaceListView({
  places,
  origin,
  originLabel,
  selectedPlaceId,
  onSelectPlace,
  onResetFilters,
}: PlaceListViewProps) {
  const sorted = sortPlacesByDistance(places, origin);

  if (sorted.length === 0) {
    return (
      <div className="p-6 flex flex-col items-center justify-center text-center min-h-[280px]">
        <div className="w-14 h-14 rounded-2xl bg-[#edf1f6] flex items-center justify-center text-[#475569] mb-3">
          <SearchX className="w-7 h-7" aria-hidden="true" />
        </div>
        <h2 className="text-base font-bold text-[#0f2438]">
          No places found
        </h2>
        <p className="text-sm text-[#475569] mt-1 max-w-xs leading-relaxed">
          Clear your search or turn on Shelters, Danger, or Safe ground above.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0d7a5f] text-white text-sm font-bold hover:bg-[#09614b] transition-colors"
        >
          Show all places
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs text-[#475569] px-0.5">
        <span className="font-bold text-[#0f2438] tabular-nums">
          Nearest first ({sorted.length})
        </span>
        <span className="truncate">From {originLabel}</span>
      </div>

      <ul className="space-y-2.5" aria-label="Filtered emergency map places">
        {sorted.map(({ place, distanceKm }) => {
          const isSelected = place.id === selectedPlaceId;

          let icon = <Home className="w-5 h-5 text-[#0d7a5f]" aria-hidden="true" />;
          let iconBg = 'bg-[#e6f6f1]';
          let statusText = '';
          let statusTextColor = 'text-[#0d7a5f]';
          let primaryLine = '';

          if (place.category === 'shelters') {
            const isOpen = place.status === 'open' && place.availableBeds > 0;
            icon = (
              <Home
                className={`w-5 h-5 ${isOpen ? 'text-[#0d7a5f]' : 'text-[#64748b]'}`}
                aria-hidden="true"
              />
            );
            iconBg = isOpen ? 'bg-[#e6f6f1]' : 'bg-[#edf1f6]';
            statusText = isOpen ? 'OPEN SHELTER' : 'FULL — NO BEDS';
            statusTextColor = isOpen ? 'text-[#0d7a5f]' : 'text-[#64748b]';
            primaryLine = isOpen
              ? `${place.availableBeds} beds ready`
              : '0 beds available';
          } else if (place.category === 'hazards') {
            const confirmed = place.confirmationStatus === 'confirmed';
            icon = confirmed ? (
              <AlertTriangle className="w-5 h-5 text-[#c81e1e]" aria-hidden="true" />
            ) : (
              <Clock className="w-5 h-5 text-[#b45309]" aria-hidden="true" />
            );
            iconBg = confirmed ? 'bg-[#fef2f2]' : 'bg-[#fef3c7]';
            statusText = confirmed ? 'ROAD BLOCKED · AVOID' : 'CHECK ROAD · NOT CONFIRMED';
            statusTextColor = confirmed ? 'text-[#c81e1e]' : 'text-[#b45309]';
            primaryLine = place.hazardType;
          } else {
            icon = <ShieldCheck className="w-5 h-5 text-[#15803d]" aria-hidden="true" />;
            iconBg = 'bg-[#ecfdf3]';
            statusText = 'SAFE HIGH GROUND';
            statusTextColor = 'text-[#15803d]';
            primaryLine = place.capacityEstimate;
          }

          return (
            <li key={place.id}>
              <button
                type="button"
                onClick={() => onSelectPlace(place)}
                aria-label={`${place.name}, ${statusText}, ${formatDistance(distanceKm)}`}
                className={`w-full text-left bg-white border rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-all min-h-[82px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438] ${
                  isSelected
                    ? 'border-[#0f2438] ring-2 ring-[#0f2438]/15 shadow-sm'
                    : 'border-[#d5dde7] hover:border-[#94a3b8] hover:bg-[#f8fafc]'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center shrink-0 mt-0.5`}
                  >
                    {icon}
                  </div>
                  <div className="min-w-0">
                    <p className={`text-[11px] font-bold tracking-wide ${statusTextColor}`}>
                      {statusText}
                    </p>
                    <p
                      className="text-base font-bold text-[#0f2438] truncate mt-0.5"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {place.name}
                    </p>
                    <p className="text-sm font-medium text-[#14212e] mt-0.5 tabular-nums">
                      {primaryLine} · {formatDistance(distanceKm)}
                    </p>
                    <p className="text-xs text-[#475569] mt-0.5 truncate">
                      {place.address} · {place.lastUpdated}
                    </p>
                  </div>
                </div>
                <ChevronRight
                  className="w-5 h-5 text-[#94a3b8] shrink-0"
                  aria-hidden="true"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
