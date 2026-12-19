import { useMemo, useState } from 'react';
import {
  Check,
  LocateFixed,
  MapPin,
  Search,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  LocationPermissionState,
} from '../types/emergencyMap';
import type {
  AlertAreaSelection,
  EmergencyAlert,
  VillagePanchayatArea,
} from '../types/emergencyAlerts';

interface VillagePickerModalProps {
  isOpen: boolean;
  language: AppLanguage;
  areas: VillagePanchayatArea[];
  alerts: EmergencyAlert[];
  selection: AlertAreaSelection;
  locationPermission: LocationPermissionState;
  gpsFeedbackMessage: string | null;
  onUseMyGpsLocation: () => void;
  onSelectPrimaryArea: (areaId: string) => void;
  onClearPrimaryArea?: () => void;
  onToggleWatchedArea: (areaId: string) => void;
  onClose: () => void;
}

export function VillagePickerModal({
  isOpen,
  language,
  areas,
  alerts,
  selection,
  locationPermission,
  gpsFeedbackMessage,
  onUseMyGpsLocation,
  onSelectPrimaryArea,
  onClearPrimaryArea,
  onToggleWatchedArea,
  onClose,
}: VillagePickerModalProps) {
  const [query, setQuery] = useState('');

  const filteredAreas = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return areas;
    return areas.filter((a) =>
      [
        a.nameEn,
        a.nameKn,
        a.panchayatEn,
        a.panchayatKn,
        a.descriptionEn,
        a.descriptionKn,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [areas, query]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="village-picker-title"
      className="fixed inset-0 z-50 bg-[#0f2438]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-lg max-h-[88vh] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#d5dde7] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0f2438] text-white flex items-center justify-between gap-3">
          <div>
            <h2
              id="village-picker-title"
              className="text-lg font-bold leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {language === 'kn'
                ? 'ನಿಮ್ಮ ಗ್ರಾಮ / ಪಂಚಾಯತ್ ಆಯ್ಕೆಮಾಡಿ'
                : 'Choose your Village / Gram Panchayat'}
            </h2>
            <p className="text-xs text-[#cbd5e1] mt-0.5">
              {language === 'kn'
                ? 'ನಿಮ್ಮ ಮುಖ್ಯ ಪ್ರದೇಶ ಮತ್ತು ಕುಟುಂಬದ 2 ಪ್ರದೇಶಗಳನ್ನು ಉಳಿಸಬಹುದು'
                : 'Saved on this phone for offline alerts · optional family village watch'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'kn' ? 'ಮುಚ್ಚಿ' : 'Close village picker'}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/12 hover:bg-white/22 flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          {/* Optional GPS Match Button (Permission requested ONLY on tap) */}
          <div className="rounded-2xl bg-[#eff6ff] border border-[#bfdbfe] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-[#1e3a8a]">
                  {language === 'kn'
                    ? 'GPS ಮೂಲಕ ಪ್ರದೇಶ ಹುಡುಕಿ (ಐಚ್ಛಿಕ)'
                    : 'Match using GPS location (optional)'}
                </p>
                <p className="text-xs text-[#1e40af] mt-0.5">
                  {language === 'kn'
                    ? 'ನೀವು ಒತ್ತಿದಾಗ ಮಾತ್ರ ಸ್ಥಳದ ಅನುಮತಿ ಕೇಳಲಾಗುತ್ತದೆ.'
                    : 'Location permission is asked only when you tap this button.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onUseMyGpsLocation}
                disabled={locationPermission === 'requesting'}
                className="min-h-[44px] px-4 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] disabled:opacity-60 text-white text-sm font-bold flex items-center gap-2 shrink-0 transition-colors"
              >
                <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {locationPermission === 'requesting'
                    ? language === 'kn'
                      ? 'ಹುಡುಕುತ್ತಿದೆ...'
                      : 'Checking...'
                    : language === 'kn'
                      ? 'ನನ್ನ ಸ್ಥಳ ಬಳಸಿ'
                      : 'Use my location'}
                </span>
              </button>
            </div>

            {(locationPermission === 'denied' || gpsFeedbackMessage) && (
              <div
                role="status"
                className="rounded-xl bg-[#fef3c7] border border-[#f59e0b]/45 p-2.5 text-xs text-[#78350f] font-medium flex items-start gap-2"
              >
                <WifiOff className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {gpsFeedbackMessage ||
                    (language === 'kn'
                      ? 'ಸ್ಥಳ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಕೆಳಗಿನ ಪಟ್ಟಿಯಿಂದ ನಿಮ್ಮ ಗ್ರಾಮವನ್ನು ಸುಲಭವಾಗಿ ಆಯ್ಕೆಮಾಡಿ.'
                      : 'Location permission is off or unavailable. Pick your Village or Gram Panchayat directly from the list below.')}
                </span>
              </div>
            )}
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#64748b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="village-search-input" className="sr-only">
              Search village or Gram Panchayat
            </label>
            <input
              id="village-search-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                language === 'kn'
                  ? 'ಗ್ರಾಮ ಅಥವಾ ಪಂಚಾಯತ್ ಹುಡುಕಿ...'
                  : 'Search village or Gram Panchayat...'
              }
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] text-sm text-[#0f2438] placeholder:text-[#64748b] focus:outline-2 focus:outline-[#1d4ed8]"
            />
          </div>

          {/* Village List */}
          <div className="space-y-2.5">
            {filteredAreas.map((area) => {
              const isPrimary = selection.primaryAreaId === area.id;
              const isWatched = selection.watchedAreaIds.includes(area.id);
              const activeCount = alerts.filter(
                (a) => a.areaId === area.id && a.lifecycleStatus !== 'expired'
              ).length;
              const name = language === 'kn' ? area.nameKn : area.nameEn;
              const panchayat =
                language === 'kn' ? area.panchayatKn : area.panchayatEn;
              const desc =
                language === 'kn' ? area.descriptionKn : area.descriptionEn;

              return (
                <div
                  key={area.id}
                  className={`rounded-2xl border p-3.5 transition-colors ${
                    isPrimary
                      ? 'bg-[#e6f6f1] border-[#0d7a5f]'
                      : 'bg-white border-[#d5dde7]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectPrimaryArea(area.id)}
                      className="text-left flex-1 min-w-0 min-h-[44px] flex items-start gap-2.5"
                    >
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          isPrimary
                            ? 'bg-[#0d7a5f] text-white'
                            : 'bg-[#f1f5f9] text-[#64748b]'
                        }`}
                      >
                        {isPrimary ? (
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#0f2438] leading-snug">
                          {name}
                        </p>
                        <p className="text-xs text-[#475569] mt-0.5">
                          {panchayat} ·{' '}
                          <span className="font-semibold text-[#0f2438] tabular-nums">
                            {activeCount}{' '}
                            {language === 'kn' ? 'ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆ' : 'active demo alert'}
                            {language === 'en' && activeCount !== 1 ? 's' : ''}
                          </span>
                        </p>
                        <p className="text-xs text-[#64748b] mt-1 leading-snug">
                          {desc}
                        </p>
                      </div>
                    </button>

                    {!isPrimary && (
                      <button
                        type="button"
                        onClick={() => onToggleWatchedArea(area.id)}
                        aria-pressed={isWatched}
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 border transition-colors ${
                          isWatched
                            ? 'bg-[#eff6ff] border-[#1d4ed8] text-[#1e3a8a]'
                            : 'bg-[#f8fafc] border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9]'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {isWatched
                            ? language === 'kn'
                              ? 'ಕುಟುಂಬ ಉಳಿಸಲಾಗಿದೆ'
                              : 'Watching'
                            : language === 'kn'
                              ? '+ ಕುಟುಂಬ'
                              : '+ Family'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Done Footer */}
        <div className="p-4 border-t border-[#e2e8f0] bg-[#f8fafc] flex flex-wrap items-center gap-2.5">
          {onClearPrimaryArea && selection.primaryAreaId && (
            <button
              type="button"
              data-testid="clear-selected-area-btn"
              onClick={onClearPrimaryArea}
              className="min-h-[48px] px-4 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-[#334155] text-sm font-bold transition-colors"
            >
              {language === 'kn' ? 'ಪ್ರದೇಶ ತೆರವುಗೊಳಿಸಿ' : 'Clear area'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-sm font-bold transition-colors"
          >
            {language === 'kn' ? 'ಮುಗಿದಿದೆ' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
