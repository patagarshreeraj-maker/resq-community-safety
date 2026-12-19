import {
  AlertTriangle,
  ArrowRight,
  ArrowUp,
  BedDouble,
  ChevronDown,
  ChevronUp,
  Clock,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Navigation,
  RefreshCw,
  RotateCcw,
  Route as RouteIcon,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AppLanguage,
  SafeRoutePlan,
  TurnInstructionType,
} from '../types/emergencyMap';
import {
  formatKannadaRouteDistance,
  getLocalizedStepInstruction,
} from '../utils/navigationEngine';
import { formatRouteDistance } from '../utils/safeRouting';

interface SafeRoutePanelProps {
  plan: SafeRoutePlan;
  selectedVariant: 'primary' | 'alternate';
  extraBlockedCount: number;
  language?: AppLanguage;
  onSelectVariant: (variant: 'primary' | 'alternate') => void;
  onStartNavigation: () => void;
  onSimulateBlockage: () => void;
  onResetBlockages: () => void;
  onFindBestOpenShelter: () => void;
  onClose: () => void;
}

function StepIcon({ turn }: { turn: TurnInstructionType }) {
  switch (turn) {
    case 'start':
      return <Navigation className="w-4 h-4 text-[#0d7a5f] shrink-0 mt-0.5" aria-hidden="true" />;
    case 'left':
      return <CornerUpLeft className="w-4 h-4 text-[#0f2438] shrink-0 mt-0.5" aria-hidden="true" />;
    case 'right':
      return <CornerUpRight className="w-4 h-4 text-[#0f2438] shrink-0 mt-0.5" aria-hidden="true" />;
    case 'arrive':
      return <Flag className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" aria-hidden="true" />;
    default:
      return <ArrowUp className="w-4 h-4 text-[#0f2438] shrink-0 mt-0.5" aria-hidden="true" />;
  }
}

export function SafeRoutePanel({
  plan,
  selectedVariant,
  extraBlockedCount,
  language = 'en',
  onSelectVariant,
  onStartNavigation,
  onSimulateBlockage,
  onResetBlockages,
  onFindBestOpenShelter,
  onClose,
}: SafeRoutePanelProps) {
  const [stepsExpandedMobile, setStepsExpandedMobile] = useState(true);
  const isKn = language === 'kn';
  const formatDist = (meters: number) =>
    isKn ? formatKannadaRouteDistance(meters) : formatRouteDistance(meters);

  const activeRoute =
    selectedVariant === 'alternate' && plan.alternateRoute
      ? plan.alternateRoute
      : plan.primaryRoute;

  return (
    <section
      aria-label={isKn ? 'ಸುರಕ್ಷಿತ ಪ್ರದರ್ಶನ ಮಾರ್ಗದ ಸೂಚನೆಗಳು' : 'Safe demo routing directions'}
      className="bg-white border-t lg:border lg:rounded-2xl border-[#d5dde7] shadow-lg p-4 sm:p-5 text-[#14212e]"
    >
      {/* Top Demo Routing label + Close */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#78350f]">
            <RouteIcon className="w-4 h-4 shrink-0 text-[#0d7a5f]" aria-hidden="true" />
            <span>
              {isKn
                ? 'ಪ್ರದರ್ಶನ ಮಾರ್ಗ — ಅಭ್ಯಾಸ ನಕ್ಷೆಯ ರಸ್ತೆಗಳು'
                : 'DEMO ROUTE — practice map roads'}
            </span>
          </div>
          <h2
            className="text-lg sm:text-xl font-bold text-[#0f2438] mt-0.5 leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {activeRoute
              ? isKn
                ? `${activeRoute.destinationShelter.name} ಕಡೆಗೆ ದಾರಿ`
                : `Go to ${activeRoute.destinationShelter.name}`
              : plan.status === 'shelter_full'
                ? isKn
                  ? 'ಈ ಆಶ್ರಯ ತುಂಬಿದೆ'
                  : 'Shelter is full'
                : plan.status === 'no_open_shelters'
                  ? isKn
                    ? 'ತೆರೆದ ಆಶ್ರಯಗಳು ಲಭ್ಯವಿಲ್ಲ'
                    : 'No open shelters available'
                  : isKn
                    ? 'ಸುರಕ್ಷಿತ ದಾರಿ ಲಭ್ಯವಿಲ್ಲ'
                    : 'No safe road available'}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close safe route panel"
          className="w-11 h-11 rounded-xl bg-[#edf1f6] hover:bg-[#e2e8f0] flex items-center justify-center text-[#475569] shrink-0"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Recalculated notification when a confirmed blockage changed the route */}
      {plan.recalculatedReason && (
        <div
          role="status"
          className="mt-3 flex items-start gap-2.5 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] px-3.5 py-2.5 text-xs sm:text-sm text-[#1e3a8a]"
        >
          <RefreshCw className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-semibold leading-snug">
            {isKn
              ? `ದಾರಿ ಬದಲಿಸಲಾಗಿದೆ: ${plan.recalculatedReason}`
              : plan.recalculatedReason}
          </p>
        </div>
      )}

      {/* Failure / Unavailable states */}
      {plan.status !== 'ok' || !activeRoute ? (
        <div className="mt-3.5 space-y-3">
          <div className="rounded-xl bg-[#fef2f2] border border-[#fca5a5] px-3.5 py-3 text-sm text-[#881313] flex items-start gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#c81e1e] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed font-semibold">{plan.explanation}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(plan.status === 'shelter_full' || plan.status === 'no_safe_route') && (
              <button
                type="button"
                onClick={onFindBestOpenShelter}
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm font-bold flex items-center justify-center gap-2"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isKn ? 'ಸುರಕ್ಷಿತ ತೆರೆದ ಆಶ್ರಯ ಹುಡುಕಿ' : 'Find safest open shelter'}
                </span>
              </button>
            )}
            {extraBlockedCount > 0 && (
              <button
                type="button"
                onClick={onResetBlockages}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#0f2438] text-[#0f2438] hover:bg-[#edf1f6] text-sm font-bold flex items-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{isKn ? 'ಪರೀಕ್ಷಾ ತಡೆಗಳನ್ನು ತೆರವುಗೊಳಿಸಿ' : 'Clear test blockages'}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-3.5 space-y-3.5">
          {/* Distance, Travel Time & Open Bed Summary — Plain Language, Zero Jargon */}
          <div className="grid grid-cols-2 gap-2.5 bg-[#f4f6f9] border border-[#e2e8f0] rounded-xl p-3.5 text-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#e6f6f1] text-[#0d7a5f] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[#0f2438] tabular-nums">
                  {isKn
                    ? `${activeRoute.estimatedWalkMinutes} ನಿಮಿಷ ನಡಿಗೆ`
                    : `${activeRoute.estimatedWalkMinutes} min walk`}
                </p>
                <p className="text-xs text-[#475569] tabular-nums">
                  {isKn
                    ? `${activeRoute.estimatedDriveMinutes} ನಿಮಿಷ ವಾಹನ · ${formatDist(activeRoute.totalDistanceMeters)}`
                    : `${activeRoute.estimatedDriveMinutes} min drive · ${formatDist(activeRoute.totalDistanceMeters)}`}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#e6f6f1] text-[#0d7a5f] flex items-center justify-center shrink-0">
                <BedDouble className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[#0f2438] tabular-nums">
                  {isKn
                    ? `${activeRoute.destinationShelter.availableBeds} ಹಾಸಿಗೆಗಳು ಖಾಲಿ`
                    : `${activeRoute.destinationShelter.availableBeds} beds open`}
                </p>
                <p className="text-xs text-[#475569] truncate">
                  {isKn
                    ? `ಆರಂಭ: ${activeRoute.originLabel}`
                    : `From ${activeRoute.originLabel}`}
                </p>
              </div>
            </div>
          </div>

          {/* Giant Rescue Emerald Start Navigation CTA with Voice Guide hint */}
          <button
            type="button"
            onClick={onStartNavigation}
            className="w-full min-h-[54px] px-4 py-3 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] active:scale-[0.99] text-white text-base font-bold flex items-center justify-center gap-2.5 transition-all shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
          >
            <Volume2 className="w-5 h-5 text-[#a7f3d0] shrink-0" aria-hidden="true" />
            <span>
              {isKn
                ? 'ಮಾರ್ಗದರ್ಶನ ಪ್ರಾರಂಭಿಸಿ (ಕನ್ನಡ ಧ್ವನಿ)'
                : 'Start Navigation (with Voice)'}
            </span>
          </button>

          {/* Primary vs Alternate Safe Route Selector */}
          {plan.alternateRoute && plan.primaryRoute && (
            <div
              role="tablist"
              aria-label="Choose primary or alternate safe route"
              className="grid grid-cols-2 gap-1.5 bg-[#edf1f6] p-1 rounded-xl border border-[#d5dde7]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedVariant === 'primary'}
                onClick={() => onSelectVariant('primary')}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                  selectedVariant === 'primary'
                    ? 'bg-[#0f2438] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#14212e]'
                }`}
              >
                {isKn ? 'ಸುರಕ್ಷಿತ ದಾರಿ' : 'Safest way'} ({formatDist(plan.primaryRoute.totalDistanceMeters)})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedVariant === 'alternate'}
                onClick={() => onSelectVariant('alternate')}
                className={`min-h-[42px] px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                  selectedVariant === 'alternate'
                    ? 'bg-[#0f2438] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#14212e]'
                }`}
              >
                {isKn ? 'ಪರ್ಯಾಯ ದಾರಿ' : 'Other way'} ({formatDist(plan.alternateRoute.totalDistanceMeters)})
              </button>
            </div>
          )}

          {/* Avoided Confirmed Blockages Callout */}
          {activeRoute.avoidedHazardNames.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#fef2f2] border border-[#fca5a5] px-3.5 py-2.5 text-xs sm:text-sm text-[#881313]">
              <AlertTriangle className="w-4 h-4 text-[#c81e1e] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-snug">
                <strong>
                  {isKn ? 'ಮುಚ್ಚಿದ ರಸ್ತೆಗಳನ್ನು ಬಿಡಲಾಗಿದೆ:' : 'Skipping blocked roads:'}
                </strong>{' '}
                {activeRoute.avoidedHazardNames.join(', ')}
              </p>
            </div>
          )}

          {/* Caution warning if route passes an unconfirmed low/medium hazard */}
          {activeRoute.cautionNotes.length > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl bg-[#fef3c7] border border-[#f59e0b]/50 px-3.5 py-2.5 text-xs sm:text-sm text-[#78350f]">
              <AlertTriangle className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-snug">
                <strong>{isKn ? 'ಎಚ್ಚರಿಕೆ:' : 'Be careful:'}</strong>{' '}
                {activeRoute.cautionNotes.join(' · ')}
              </p>
            </div>
          )}

          {/* Simple Numbered Written Directions */}
          <div>
            <button
              type="button"
              onClick={() => setStepsExpandedMobile((prev) => !prev)}
              aria-expanded={stepsExpandedMobile}
              className="w-full flex items-center justify-between text-xs sm:text-sm font-bold text-[#0f2438] py-1"
            >
              <span>
                {isKn
                  ? `ಹಂತ-ಹಂತದ ಮಾರ್ಗಸೂಚಿ (${activeRoute.steps.length})`
                  : `Step-by-step directions (${activeRoute.steps.length})`}
              </span>
              <span className="lg:hidden text-[#475569]">
                {stepsExpandedMobile ? (
                  <ChevronDown className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ChevronUp className="w-4 h-4" aria-hidden="true" />
                )}
              </span>
            </button>

            <ol
              className={`${stepsExpandedMobile ? 'block' : 'hidden'} lg:block mt-2 space-y-2 text-sm text-[#14212e]`}
            >
              {activeRoute.steps.map((step, idx) => (
                <li
                  key={step.id}
                  className="flex items-start gap-3 bg-[#f4f6f9] border border-[#e2e8f0] rounded-xl px-3.5 py-2.5"
                >
                  <span className="w-6 h-6 rounded-full bg-white border border-[#cbd5e1] text-xs font-bold text-[#0f2438] flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <StepIcon turn={step.turn} />
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug text-sm font-medium text-[#14212e]">
                      {getLocalizedStepInstruction(step, language)}
                    </p>
                    {step.distanceMeters > 0 && (
                      <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
                        {formatDist(step.distanceMeters)}
                        {step.cautionNote
                          ? isKn
                            ? ' · ಎಚ್ಚರಿಕೆ: ರಸ್ತೆಯಲ್ಲಿ ಅಡಚಣೆ ಇರಬಹುದು'
                            : ` · ${step.cautionNote}`
                          : ''}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Quietly Separated Student Demo Test Controls */}
          <div className="pt-3 border-t border-[#e2e8f0] space-y-2">
            <p className="text-[11px] font-semibold text-[#64748b]">
              {isKn ? 'ವಿದ್ಯಾರ್ಥಿ ಪ್ರದರ್ಶನ ಪರೀಕ್ಷಾ ಸಾಧನಗಳು' : 'Student demo test tools'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onSimulateBlockage}
                disabled={activeRoute.roadSegmentIds.length === 0}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#fca5a5] bg-[#fef2f2] hover:bg-[#fee2e2] text-[#881313] text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isKn ? 'ರಸ್ತೆ ತಡೆ ಪರೀಕ್ಷಿಸಿ' : 'Simulate blockage on route'}
                </span>
              </button>

              {extraBlockedCount > 0 && (
                <button
                  type="button"
                  onClick={onResetBlockages}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isKn
                      ? `ತಡೆಗಳನ್ನು ಮರುಹೊಂದಿಸಿ (${extraBlockedCount})`
                      : `Reset blockages (${extraBlockedCount})`}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
