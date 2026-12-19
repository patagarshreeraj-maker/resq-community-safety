import {
  AlertTriangle,
  ArrowUp,
  BedDouble,
  CheckCircle2,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  MapPin,
  Navigation,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  Square,
  StepForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import type {
  ActiveNavigationState,
  ComputedSafeRoute,
  TurnInstructionType,
} from '../types/emergencyMap';
import { formatRouteDistance } from '../utils/safeRouting';

interface ActiveNavigationPanelProps {
  route: ComputedSafeRoute;
  navigation: ActiveNavigationState;
  extraBlockedCount: number;
  onStopNavigation: () => void;
  onToggleMute: () => void;
  onRepeatDirection: () => void;
  onAdvanceDemoStep: () => void;
  onSimulateOffRoute: () => void;
  onSimulateBlockageAhead: () => void;
  onResetBlockages: () => void;
  onChangeManualStart: () => void;
}

function LargeTurnIcon({ turn }: { turn: TurnInstructionType }) {
  switch (turn) {
    case 'start':
      return <Navigation className="w-8 h-8 text-[#6ee7b7] shrink-0" aria-hidden="true" />;
    case 'left':
      return <CornerUpLeft className="w-8 h-8 text-[#6ee7b7] shrink-0" aria-hidden="true" />;
    case 'right':
      return <CornerUpRight className="w-8 h-8 text-[#6ee7b7] shrink-0" aria-hidden="true" />;
    case 'arrive':
      return <Flag className="w-8 h-8 text-[#86efac] shrink-0" aria-hidden="true" />;
    default:
      return <ArrowUp className="w-8 h-8 text-[#6ee7b7] shrink-0" aria-hidden="true" />;
  }
}

export function ActiveNavigationPanel({
  route,
  navigation,
  extraBlockedCount,
  onStopNavigation,
  onToggleMute,
  onRepeatDirection,
  onAdvanceDemoStep,
  onSimulateOffRoute,
  onSimulateBlockageAhead,
  onResetBlockages,
  onChangeManualStart,
}: ActiveNavigationPanelProps) {
  const [mutedRepeatHint, setMutedRepeatHint] = useState(false);

  const safeIndex = Math.max(
    0,
    Math.min(navigation.currentStepIndex, route.steps.length - 1)
  );
  const currentStep = route.steps[safeIndex];
  const nextStep =
    safeIndex + 1 < route.steps.length ? route.steps[safeIndex + 1] : null;
  const isSimulated = navigation.mode === 'simulated_demo';

  const handleRepeatClick = () => {
    if (navigation.isMuted) {
      setMutedRepeatHint(true);
      return;
    }
    setMutedRepeatHint(false);
    onRepeatDirection();
  };

  return (
    <section
      aria-label="Active demo navigation guidance"
      data-testid="active-navigation-panel"
      data-nav-mode={navigation.mode}
      data-step-index={safeIndex}
      className="bg-white border-t lg:border lg:rounded-2xl border-[#0f2438]/25 shadow-xl overflow-hidden text-[#14212e]"
    >
      {/* Clear Non-Emergency / Simulated Guidance Banner */}
      <div
        className={`px-4 py-2.5 flex items-start gap-2.5 text-xs font-bold border-b ${
          isSimulated
            ? 'bg-[#fef3c7] text-[#78350f] border-[#f59e0b]/45'
            : 'bg-[#eff6ff] text-[#1e3a8a] border-[#bfdbfe]'
        }`}
      >
        <ShieldAlert
          className={`w-4 h-4 shrink-0 mt-0.5 ${
            isSimulated ? 'text-[#b45309]' : 'text-[#1d4ed8]'
          }`}
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="leading-snug">
            {isSimulated
              ? 'SIMULATED DEMO GUIDANCE — Not real emergency navigation'
              : 'LIVE GPS ON DEMO ROUTE — Not live emergency guidance'}
          </p>
          <p className="font-medium text-[11px] opacity-90 mt-0.5">
            {isSimulated
              ? `Manual demo start: ${route.originLabel}. Tap Next step below to test.`
              : 'Updating from phone GPS while guide is running.'}
          </p>
        </div>
      </div>

      {/* High-Contrast Civic Slate Direction Banner with Oversized Turn Arrow */}
      <div className="bg-[#0f2438] text-white px-4 py-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#a7f3d0] font-bold mb-2.5">
          <span>
            {navigation.hasArrived
              ? 'You arrived (Demo)'
              : `Step ${safeIndex + 1} of ${route.steps.length}`}
          </span>
          <span className="tabular-nums">
            {navigation.hasArrived
              ? '0 m left'
              : `${formatRouteDistance(navigation.remainingDistanceMeters)} · ${navigation.remainingWalkMinutes} min walk`}
          </span>
        </div>

        <div className="flex items-start gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-[#0d7a5f]/35 border border-[#6ee7b7]/35 flex items-center justify-center shrink-0">
            <LargeTurnIcon turn={currentStep.turn} />
          </div>
          <div className="min-w-0 flex-1">
            <p
              data-testid="active-direction-text"
              className="text-lg font-bold leading-snug text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {currentStep.instruction}
            </p>
            {currentStep.distanceMeters > 0 && (
              <p className="text-xs sm:text-sm text-[#cbd5e1] mt-1 tabular-nums">
                Go {formatRouteDistance(currentStep.distanceMeters)} on {currentStep.roadName}
              </p>
            )}
            {currentStep.cautionNote && (
              <p className="text-xs text-[#fde68a] mt-1 font-semibold">
                {currentStep.cautionNote}
              </p>
            )}
          </div>
        </div>

        {/* Voice status line matching visible text */}
        <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between gap-2 text-xs text-[#cbd5e1]">
          <span className="flex items-center gap-1.5 font-medium">
            {navigation.isMuted ? (
              <>
                <VolumeX className="w-4 h-4 text-[#fde68a]" aria-hidden="true" />
                <span>Voice is OFF — read directions above</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-[#6ee7b7]" aria-hidden="true" />
                <span>
                  Voice reads this direction aloud
                  {navigation.speakCount > 1 ? ` (${navigation.speakCount}×)` : ''}
                </span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Body: Reroute notice, Big 52px Voice & Stop controls, Destination info, Demo test tools */}
      <div className="p-4 space-y-3.5">
        {navigation.rerouteNotice && (
          <div
            role="status"
            data-testid="navigation-reroute-notice"
            className="flex items-start gap-2.5 rounded-xl bg-[#eff6ff] border border-[#bfdbfe] px-3.5 py-2.5 text-xs sm:text-sm text-[#1e3a8a]"
          >
            <RefreshCw className="w-4 h-4 text-[#1d4ed8] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-semibold leading-snug">{navigation.rerouteNotice}</p>
          </div>
        )}

        {mutedRepeatHint && navigation.isMuted && (
          <div
            role="status"
            className="rounded-xl bg-[#fef3c7] border border-[#f59e0b]/45 px-3.5 py-2.5 text-xs sm:text-sm text-[#78350f] font-semibold"
          >
            Voice is muted. Tap <strong>Unmute</strong> to hear directions aloud.
          </div>
        )}

        {navigation.hasArrived && (
          <div className="flex items-start gap-2.5 rounded-xl bg-[#ecfdf3] border border-[#86efac] px-3.5 py-2.5 text-xs sm:text-sm text-[#14532d]">
            <CheckCircle2 className="w-5 h-5 text-[#15803d] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-bold leading-snug">
              Demo arrival at {route.destinationShelter.name} ({route.destinationShelter.availableBeds} beds listed in sample data).
            </p>
          </div>
        )}

        {/* Primary Voice + Stop Navigation Controls (52px high, unmistakable icons, always above the fold) */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setMutedRepeatHint(false);
              onToggleMute();
            }}
            aria-pressed={navigation.isMuted}
            className={`min-h-[52px] px-2.5 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
              navigation.isMuted
                ? 'bg-[#fef3c7] border-[#f59e0b] text-[#78350f]'
                : 'bg-[#f4f6f9] border-[#cbd5e1] text-[#0f2438] hover:bg-[#e2e8f0]'
            }`}
          >
            {navigation.isMuted ? (
              <>
                <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Unmute</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 shrink-0 text-[#0d7a5f]" aria-hidden="true" />
                <span>Mute</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleRepeatClick}
            className="min-h-[52px] px-2.5 py-2 rounded-xl border border-[#0d7a5f] bg-[#e6f6f1] hover:bg-[#d1fae5] text-[#064e3b] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Repeat</span>
          </button>

          <button
            type="button"
            onClick={onStopNavigation}
            className="min-h-[52px] px-2.5 py-2 rounded-xl bg-[#c81e1e] hover:bg-[#991b1b] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
            <span>Stop Navigation</span>
          </button>
        </div>

        {/* Next Step preview + Destination summary */}
        <div className="rounded-xl bg-[#f4f6f9] border border-[#e2e8f0] p-3 text-xs sm:text-sm space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#0f2438] flex items-center gap-1.5">
              <BedDouble className="w-4 h-4 text-[#0d7a5f] shrink-0" aria-hidden="true" />
              {route.destinationShelter.name}
            </span>
            <span className="font-bold text-[#0d7a5f] tabular-nums">
              {route.destinationShelter.availableBeds} beds open
            </span>
          </div>
          {nextStep && !navigation.hasArrived && (
            <p className="text-[#475569] leading-snug">
              <strong className="text-[#14212e]">Next:</strong> {nextStep.instruction}
            </p>
          )}
        </div>

        {/* Clearly separated Student Demo Guidance & Reroute Test Controls */}
        <div className="pt-2.5 border-t border-[#e2e8f0] space-y-2">
          <p className="text-[11px] font-semibold text-[#64748b]">
            Student demo movement & reroute tests
          </p>
          <div className="flex flex-wrap gap-2">
            {!navigation.hasArrived && (
              <button
                type="button"
                onClick={onAdvanceDemoStep}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <StepForward className="w-4 h-4 text-[#6ee7b7] shrink-0" aria-hidden="true" />
                <span>Next step</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSimulateOffRoute}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#f59e0b]/60 bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Simulate off-route</span>
            </button>

            <button
              type="button"
              onClick={onSimulateBlockageAhead}
              disabled={route.roadSegmentIds.length === 0 || navigation.hasArrived}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#fca5a5] bg-[#fef2f2] hover:bg-[#fee2e2] text-[#881313] text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Simulate blockage ahead</span>
            </button>

            {extraBlockedCount > 0 && (
              <button
                type="button"
                onClick={onResetBlockages}
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Reset blockages ({extraBlockedCount})</span>
              </button>
            )}

            <button
              type="button"
              onClick={onChangeManualStart}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#1d4ed8]" aria-hidden="true" />
              <span>Change start</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
