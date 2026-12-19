import {
  AlertTriangle,
  ClipboardList,
  Flag,
  Home,
  List,
  LocateFixed,
  Map as MapIcon,
  Navigation,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  LocationPermissionState,
  MapFilters,
  PlaceCategory,
  UserStartingLocation,
  WorkspaceViewMode,
} from '../types/emergencyMap';

interface SearchAndFiltersProps {
  language: AppLanguage;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filters: MapFilters;
  onToggleFilter: (category: PlaceCategory) => void;
  counts: Record<PlaceCategory, number>;
  visibleCount: number;
  viewMode: WorkspaceViewMode;
  onViewModeChange: (mode: WorkspaceViewMode) => void;
  onMyLocationClick: () => void;
  locationPermission: LocationPermissionState;
  userLocation: UserStartingLocation | null;
  onOpenManualPicker: () => void;
  onFindSafestShelter: () => void;
  hasActiveRoute: boolean;
  onOpenReportHazard?: () => void;
  onOpenMyReports?: () => void;
  pendingReportCount?: number;
  savedReportsCount?: number;
  hasActiveSos?: boolean;
  onQuickSosClick?: () => void;
  onOpenCall112?: () => void;
}

export function SearchAndFilters({
  language,
  searchQuery,
  onSearchChange,
  filters,
  onToggleFilter,
  counts,
  visibleCount,
  viewMode,
  onViewModeChange,
  onMyLocationClick,
  locationPermission,
  userLocation,
  onOpenManualPicker,
  onFindSafestShelter,
  hasActiveRoute,
  onOpenReportHazard,
  onOpenMyReports,
  pendingReportCount = 0,
  savedReportsCount = 0,
  hasActiveSos = false,
  onQuickSosClick,
  onOpenCall112,
}: SearchAndFiltersProps) {
  const isKn = language === 'kn';

  const placeholder = isKn
    ? 'ಆಶ್ರಯ ಅಥವಾ ರಸ್ತೆ ಹುಡುಕಿ'
    : 'Search shelter or road';

  const myLocLabel =
    locationPermission === 'requesting'
      ? isKn
        ? 'ಹುಡುಕುತ್ತಿದೆ…'
        : 'Finding…'
      : isKn
        ? 'ನನ್ನ ಸ್ಥಳ'
        : 'My location';

  const heroCtaLabel = hasActiveRoute
    ? isKn
      ? 'ಸುರಕ್ಷಿತ ದಾರಿ ಮರುಪರಿಶೀಲಿಸಿ'
      : 'Find safest open shelter again'
    : isKn
      ? 'ಸುರಕ್ಷಿತ ಆಶ್ರಯ ಹುಡುಕಿ'
      : 'Find safest open shelter';

  return (
    <section
      aria-label="Search and map filters"
      className="bg-white border-b border-[#d5dde7] px-4 py-3.5 shrink-0 z-20 space-y-3"
    >
      {/* ONE Unmistakable Hero Primary CTA — Rescue Emerald (#0D7A5F) */}
      <button
        type="button"
        onClick={onFindSafestShelter}
        className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] active:scale-[0.99] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2.5 shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
      >
        <Navigation className="w-5 h-5 text-[#a7f3d0] shrink-0" aria-hidden="true" />
        <span>{heroCtaLabel}</span>
      </button>

      {/* Prominent 1-Tap Resident SOS + Call 112 Action Row */}
      {(onQuickSosClick || onOpenCall112) && (
        <div className="flex items-center gap-2">
          {onQuickSosClick && (
            <button
              type="button"
              data-testid="sidebar-one-tap-sos-btn"
              onClick={onQuickSosClick}
              className="flex-1 min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#c81e1e] hover:bg-[#991b1b] active:scale-[0.99] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-xs transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
            >
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {hasActiveSos
                  ? isKn
                    ? 'SOS ಸಕ್ರಿಯ · ಸ್ಥಿತಿ ನೋಡಿ'
                    : 'SOS Active · View Status'
                  : isKn
                    ? 'ತುರ್ತು SOS ಸಹಾಯ'
                    : 'Emergency SOS'}
              </span>
            </button>
          )}
          {onOpenCall112 && (
            <button
              type="button"
              data-testid="sidebar-call-112-btn"
              onClick={onOpenCall112}
              className="min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#fef2f2] hover:bg-[#fee2e2] border-2 border-[#c81e1e] text-[#881313] text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
            >
              <PhoneCall className="w-4 h-4 text-[#c81e1e] shrink-0" aria-hidden="true" />
              <span>{isKn ? '112 ಕರೆ ಮಾಡಿ' : 'Call 112'}</span>
            </button>
          )}
        </div>
      )}

      {/* Secondary Resident Hazard Report + My Reports Row */}
      {onOpenReportHazard && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenReportHazard}
            className="flex-1 min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#fffbeb] hover:bg-[#fef3c7] border border-[#f59e0b]/60 text-[#78350f] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
          >
            <Flag className="w-4 h-4 text-[#b45309] shrink-0" aria-hidden="true" />
            <span>{isKn ? 'ಅಪಾಯವನ್ನು ವರದಿ ಮಾಡಿ' : 'Report a hazard'}</span>
            {pendingReportCount > 0 && (
              <span className="text-xs font-semibold text-[#92400e] tabular-nums">
                · {pendingReportCount}
              </span>
            )}
          </button>

          {onOpenMyReports && (
            <button
              type="button"
              data-testid="sidebar-open-my-reports-btn"
              onClick={onOpenMyReports}
              className="min-h-[46px] px-3.5 py-2.5 rounded-xl bg-white hover:bg-[#f4f6f9] border border-[#cbd5e1] text-[#0f2438] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
            >
              <ClipboardList className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
              <span>{isKn ? 'ನನ್ನ ವರದಿಗಳು' : 'My Reports'}</span>
              {savedReportsCount > 0 && (
                <span className="text-xs font-bold text-[#0d7a5f] tabular-nums">
                  ({savedReportsCount})
                </span>
              )}
            </button>
          )}
        </div>
      )}

      {/* Row 2: Plain Search Box + Large "My location" Button */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <label htmlFor="resq-place-search" className="sr-only">
            Search sample places
          </label>
          <Search
            className="w-4 h-4 text-[#475569] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="resq-place-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            className="w-full min-h-[46px] pl-10 pr-10 py-2 bg-[#f4f6f9] border border-[#cbd5e1] rounded-xl text-sm sm:text-[15px] text-[#14212e] placeholder:text-[#64748b] focus:bg-white focus:outline-none focus:border-2 focus:border-[#0f2438]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg text-[#475569] hover:text-[#14212e] hover:bg-[#e2e8f0]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onMyLocationClick}
          disabled={locationPermission === 'requesting'}
          className="min-h-[46px] px-3.5 py-2 bg-[#eff6ff] hover:bg-[#dbeafe] border border-[#93c5fd] rounded-xl flex items-center gap-1.5 text-[#1e3a8a] text-xs sm:text-sm font-bold shrink-0 whitespace-nowrap transition-colors active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
        >
          <LocateFixed className="w-4 h-4 text-[#1d4ed8] shrink-0" aria-hidden="true" />
          <span>{myLocLabel}</span>
        </button>
      </div>

      {/* Active Starting Point Strip */}
      {userLocation && (
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm text-[#14212e] bg-[#eff6ff] border border-[#bfdbfe] rounded-xl px-3.5 py-2">
          <span className="truncate">
            <strong className="text-[#1e3a8a]">
              {isKn ? 'ಪ್ರಾರಂಭ ಸ್ಥಳ:' : 'Start:'}
            </strong>{' '}
            {userLocation.label}
          </span>
          <button
            type="button"
            onClick={onOpenManualPicker}
            className="text-[#1d4ed8] hover:underline font-bold whitespace-nowrap shrink-0 min-h-[32px] px-1.5"
          >
            {isKn ? 'ಬದಲಿಸಿ' : 'Change'}
          </button>
        </div>
      )}

      {/* Row 3: Big Pictogram Category Filters (Color + Icon + Plain Word) */}
      <div
        className="grid grid-cols-3 gap-2"
        role="group"
        aria-label="Filter map categories"
      >
        <button
          type="button"
          aria-pressed={filters.shelters}
          onClick={() => onToggleFilter('shelters')}
          className={`min-h-[46px] px-2 py-2 rounded-xl border text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438] ${
            filters.shelters
              ? 'border-[#0d7a5f] bg-[#e6f6f1] text-[#064e3b]'
              : 'border-[#d5dde7] bg-white text-[#475569] hover:bg-[#f4f6f9]'
          }`}
        >
          <Home
            className={`w-4 h-4 shrink-0 ${filters.shelters ? 'text-[#0d7a5f]' : 'text-[#64748b]'}`}
            aria-hidden="true"
          />
          <span>{isKn ? 'ಆಶ್ರಯ' : 'Shelters'}</span>
          <span className="tabular-nums text-[11px] opacity-80">({counts.shelters})</span>
        </button>

        <button
          type="button"
          aria-pressed={filters.hazards}
          onClick={() => onToggleFilter('hazards')}
          className={`min-h-[46px] px-2 py-2 rounded-xl border text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438] ${
            filters.hazards
              ? 'border-[#c81e1e] bg-[#fef2f2] text-[#881313]'
              : 'border-[#d5dde7] bg-white text-[#475569] hover:bg-[#f4f6f9]'
          }`}
        >
          <AlertTriangle
            className={`w-4 h-4 shrink-0 ${filters.hazards ? 'text-[#c81e1e]' : 'text-[#64748b]'}`}
            aria-hidden="true"
          />
          <span>{isKn ? 'ಅಪಾಯ' : 'Danger'}</span>
          <span className="tabular-nums text-[11px] opacity-80">({counts.hazards})</span>
        </button>

        <button
          type="button"
          aria-pressed={filters.safeAreas}
          onClick={() => onToggleFilter('safeAreas')}
          className={`min-h-[46px] px-2 py-2 rounded-xl border text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438] ${
            filters.safeAreas
              ? 'border-[#15803d] bg-[#ecfdf3] text-[#14532d]'
              : 'border-[#d5dde7] bg-white text-[#475569] hover:bg-[#f4f6f9]'
          }`}
        >
          <ShieldCheck
            className={`w-4 h-4 shrink-0 ${filters.safeAreas ? 'text-[#15803d]' : 'text-[#64748b]'}`}
            aria-hidden="true"
          />
          <span>{isKn ? 'ಸುರಕ್ಷಿತ' : 'Safe ground'}</span>
          <span className="tabular-nums text-[11px] opacity-80">({counts.safeAreas})</span>
        </button>
      </div>

      {/* Row 4: Quiet Result Count + Clean Map / List Toggle */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span className="text-xs sm:text-sm font-medium text-[#475569] tabular-nums">
          {isKn
            ? `${visibleCount} ಸ್ಥಳಗಳು ಕಾಣಿಸುತ್ತಿವೆ`
            : `${visibleCount} places shown on map`}
        </span>

        <div
          role="tablist"
          aria-label="Switch between map and list view"
          className="flex items-center bg-[#edf1f6] p-1 rounded-xl border border-[#d5dde7] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'map'}
            onClick={() => onViewModeChange('map')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              viewMode === 'map'
                ? 'bg-[#0f2438] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#14212e]'
            }`}
          >
            <MapIcon className="w-4 h-4" aria-hidden="true" />
            <span>{isKn ? 'ನಕ್ಷೆ' : 'Map'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            onClick={() => onViewModeChange('list')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              viewMode === 'list'
                ? 'bg-[#0f2438] text-white shadow-xs'
                : 'text-[#475569] hover:text-[#14212e]'
            }`}
          >
            <List className="w-4 h-4" aria-hidden="true" />
            <span>{isKn ? 'ಪಟ್ಟಿ' : 'List'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
