import {
  AlertTriangle,
  ArrowUp,
  BedDouble,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  ListOrdered,
  Map as MapIcon,
  MapPin,
  Navigation,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ShieldAlert,
  StepForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  ActiveNavigationState,
  AppLanguage,
  ComputedSafeRoute,
  TurnInstructionType,
} from '../types/emergencyMap';
import {
  formatEtaClockTime,
  formatKannadaRouteDistance,
  getLocalizedStepInstruction,
} from '../utils/navigationEngine';
import { formatRouteDistance } from '../utils/safeRouting';

interface GoogleMapsNavigationOverlayProps {
  route: ComputedSafeRoute;
  navigation: ActiveNavigationState;
  language: AppLanguage;
  extraBlockedCount: number;
  onToggleLanguage: () => void;
  onStopNavigation: () => void;
  onToggleMute: () => void;
  onRepeatDirection: () => void;
  onTogglePause: () => void;
  onToggleCompassMode: () => void;
  onToggleOverview: () => void;
  onRecenterFollow: () => void;
  onAdvanceDemoStep: () => void;
  onSimulateOffRoute: () => void;
  onSimulateBlockageAhead: () => void;
  onResetBlockages: () => void;
  onChangeManualStart: () => void;
}

function NavTurnGlyph({
  turn,
  className = 'w-10 h-10 text-white shrink-0',
}: {
  turn: TurnInstructionType;
  className?: string;
}) {
  switch (turn) {
    case 'start':
      return <Navigation className={className} aria-hidden="true" />;
    case 'left':
      return <CornerUpLeft className={className} aria-hidden="true" />;
    case 'right':
      return <CornerUpRight className={className} aria-hidden="true" />;
    case 'arrive':
      return <Flag className={className} aria-hidden="true" />;
    default:
      return <ArrowUp className={className} aria-hidden="true" />;
  }
}

export function GoogleMapsNavigationOverlay({
  route,
  navigation,
  language,
  extraBlockedCount,
  onToggleLanguage,
  onStopNavigation,
  onToggleMute,
  onRepeatDirection,
  onTogglePause,
  onToggleCompassMode,
  onToggleOverview,
  onRecenterFollow,
  onAdvanceDemoStep,
  onSimulateOffRoute,
  onSimulateBlockageAhead,
  onResetBlockages,
  onChangeManualStart,
}: GoogleMapsNavigationOverlayProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mutedRepeatHint, setMutedRepeatHint] = useState(false);

  const safeIndex = Math.max(
    0,
    Math.min(navigation.currentStepIndex, route.steps.length - 1)
  );
  const currentStep = route.steps[safeIndex];
  const nextStep =
    safeIndex + 1 < route.steps.length ? route.steps[safeIndex + 1] : null;
  const isSimulated = navigation.mode === 'simulated_demo';
  const showRecenterPill =
    navigation.cameraMode === 'free' || navigation.cameraMode === 'overview';
  const etaClock = formatEtaClockTime(navigation.remainingWalkMinutes);

  const handleRepeatClick = () => {
    if (navigation.isMuted) {
      setMutedRepeatHint(true);
      return;
    }
    setMutedRepeatHint(false);
    onRepeatDirection();
  };

  return (
    <div
      data-testid="active-navigation-panel"
      data-nav-mode={navigation.mode}
      data-step-index={safeIndex}
      className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-2.5 sm:p-4"
    >
      {/* TOP GOOGLE MAPS GREEN TURN-BY-TURN BANNER */}
      <div className="w-full max-w-xl mx-auto pointer-events-auto space-y-1.5">
        {/* Persistent Safety Notice Strip */}
        <div
          className={`rounded-xl px-3 py-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs font-bold shadow-sm border ${
            isSimulated
              ? 'bg-[#fef3c7]/95 text-[#78350f] border-[#f59e0b]/60'
              : 'bg-[#eff6ff]/95 text-[#1e3a8a] border-[#93c5fd]'
          }`}
        >
          <span className="flex items-center gap-1.5 min-w-0 truncate">
            <ShieldAlert
              className={`w-3.5 h-3.5 shrink-0 ${
                isSimulated ? 'text-[#b45309]' : 'text-[#1d4ed8]'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">
              {isSimulated
                ? language === 'kn'
                  ? 'ಪ್ರದರ್ಶನ ಮಾರ್ಗದರ್ಶನ — ಅಭ್ಯಾಸದ ದಾರಿ, ನೇರ ತುರ್ತು ಮಾರ್ಗದರ್ಶನ ಅಲ್ಲ'
                  : 'SIMULATED DEMO NAVIGATION — Practice route, not live emergency guidance'
                : language === 'kn'
                  ? 'ಪ್ರದರ್ಶನ ರಸ್ತೆಯಲ್ಲಿ ನೇರ GPS — ನೇರ ತುರ್ತು ಮಾರ್ಗದರ್ಶನ ಅಲ್ಲ'
                  : 'LIVE GPS ON DEMO ROUTE — Not live emergency guidance'}
            </span>
          </span>
          {isSimulated && !navigation.hasArrived && (
            <span className="shrink-0 text-[10px] uppercase tracking-wider opacity-85">
              {navigation.isPaused
                ? language === 'kn'
                  ? 'ವಿರಾಮ'
                  : 'Paused'
                : language === 'kn'
                  ? 'ಚಲಿಸುತ್ತಿದೆ'
                  : 'Moving'}
            </span>
          )}
        </div>

        {/* Main Google Maps Deep-Emerald Direction Card */}
        <div className="rounded-2xl overflow-hidden shadow-xl border border-[#064e3b]/30">
          <div className="bg-[#0d7a5f] text-white px-4 py-3.5 sm:px-5 sm:py-4 flex items-center gap-3.5">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-black/15 flex items-center justify-center shrink-0">
              <NavTurnGlyph
                turn={navigation.hasArrived ? 'arrive' : currentStep.turn}
                className="w-9 h-9 sm:w-10 sm:h-10 text-white"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span
                  data-testid="turn-distance-countdown"
                  className="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums leading-none"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {navigation.hasArrived
                    ? language === 'kn'
                      ? 'ತಲುಪಿದ್ದೀರಿ'
                      : 'Arrived'
                    : language === 'kn'
                      ? formatKannadaRouteDistance(navigation.distanceToNextTurnMeters)
                      : formatRouteDistance(navigation.distanceToNextTurnMeters)}
                </span>
                {!navigation.hasArrived && (
                  <span className="text-xs sm:text-sm font-semibold text-[#d1fae5] truncate">
                    {language === 'kn' ? `${currentStep.roadName} ನಲ್ಲಿ` : `on ${currentStep.roadName}`}
                  </span>
                )}
              </div>

              <p
                data-testid="active-direction-text"
                className="text-sm sm:text-base font-bold text-white/95 leading-snug mt-1"
              >
                {getLocalizedStepInstruction(currentStep, language)}
              </p>

              {currentStep.cautionNote && (
                <p className="text-xs font-semibold text-[#fef08a] mt-1">
                  {language === 'kn'
                    ? 'ಎಚ್ಚರಿಕೆ: ರಸ್ತೆಯಲ್ಲಿ ನೀರು ಅಥವಾ ಅಡಚಣೆ ಇರಬಹುದು, ನಿಧಾನವಾಗಿ ಸಾಗಿ.'
                    : currentStep.cautionNote}
                </p>
              )}
            </div>
          </div>

          {/* Attached "Then" Next-Maneuver Sub-Banner (signature Google Maps pattern) */}
          {nextStep && !navigation.hasArrived && (
            <div className="bg-[#065f46] text-[#ecfdf5] px-4 py-2 flex items-center gap-2 text-xs sm:text-sm font-semibold">
              <span className="text-[#a7f3d0] font-bold">
                {language === 'kn' ? 'ನಂತರ' : 'Then'}
              </span>
              <NavTurnGlyph turn={nextStep.turn} className="w-4 h-4 text-white shrink-0" />
              <span className="truncate">{nextStep.roadName}</span>
            </div>
          )}
        </div>

        {/* Reroute / Arrival / Muted Toast Notices */}
        {navigation.rerouteNotice && (
          <div
            role="status"
            data-testid="navigation-reroute-notice"
            className="rounded-xl bg-[#0f2438]/95 text-white px-3.5 py-2.5 shadow-lg flex items-start gap-2.5 text-xs sm:text-sm"
          >
            <RefreshCw className="w-4 h-4 text-[#6ee7b7] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-semibold leading-snug">{navigation.rerouteNotice}</p>
          </div>
        )}

        {mutedRepeatHint && navigation.isMuted && (
          <div
            role="status"
            className="rounded-xl bg-[#fef3c7] border border-[#f59e0b] px-3.5 py-2 text-xs font-bold text-[#78350f] shadow-md"
          >
            {language === 'kn'
              ? 'ಧ್ವನಿ ಮ್ಯೂಟ್ ಆಗಿದೆ. ಕೇಳಲು ಬಲಭಾಗದ ಸ್ಪೀಕರ್ ಬಟನ್ ಒತ್ತಿರಿ.'
              : 'Voice is muted. Tap the speaker button on the right to unmute.'}
          </div>
        )}

        {navigation.hasArrived && (
          <div
            role="status"
            className="rounded-xl bg-[#ecfdf3] border border-[#15803d] px-3.5 py-2.5 shadow-lg flex items-center gap-2.5 text-xs sm:text-sm text-[#14532d]"
          >
            <CheckCircle2 className="w-5 h-5 text-[#15803d] shrink-0" aria-hidden="true" />
            <p className="font-bold">
              Demo arrival at {route.destinationShelter.name} ({route.destinationShelter.availableBeds} beds listed in sample data).
            </p>
          </div>
        )}
      </div>

      {/* MIDDLE ROW: Right-Side Floating Google Maps Quick Action Buttons + Bottom-Left Re-center Pill */}
      <div className="relative flex-1 my-2">
        {/* Right-side floating circular controls (Sound, Repeat, Compass Heading-Up/North-Up, Overview) */}
        <div
          data-map-overlay="true"
          className="pointer-events-auto absolute right-0 top-1/2 -translate-y-1/2 flex flex-col gap-2.5"
        >
          <button
            type="button"
            onClick={() => {
              setMutedRepeatHint(false);
              onToggleMute();
            }}
            aria-label={navigation.isMuted ? 'Unmute voice directions' : 'Mute voice directions'}
            aria-pressed={navigation.isMuted}
            title={navigation.isMuted ? 'Unmute voice' : 'Mute voice'}
            className={`w-12 h-12 rounded-full shadow-lg border flex items-center justify-center transition-colors active:scale-95 ${
              navigation.isMuted
                ? 'bg-[#fef3c7] border-[#f59e0b] text-[#78350f]'
                : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
            }`}
          >
            {navigation.isMuted ? (
              <VolumeX className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Volume2 className="w-5 h-5 text-[#0d7a5f]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleRepeatClick}
            aria-label={language === 'kn' ? 'ದಿಕ್ಕನ್ನು ಮತ್ತೆ ಕೇಳಿ' : 'Repeat direction aloud'}
            title={language === 'kn' ? 'ಮತ್ತೆ ಕೇಳಿ' : 'Repeat spoken direction'}
            className="w-12 h-12 rounded-full bg-white border border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9] shadow-lg flex items-center justify-center active:scale-95 transition-transform"
          >
            <RotateCw className="w-5 h-5 text-[#0d7a5f]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            data-testid="nav-voice-lang-toggle"
            aria-label={
              language === 'kn'
                ? 'Switch navigation voice to English'
                : 'Switch navigation voice to Kannada'
            }
            title={language === 'kn' ? 'English voice' : 'ಕನ್ನಡ ಧ್ವನಿ (Kannada voice)'}
            className={`w-12 h-12 rounded-full shadow-lg border flex items-center justify-center text-xs font-extrabold transition-colors active:scale-95 ${
              language === 'kn'
                ? 'bg-[#0d7a5f] border-[#065f46] text-white'
                : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
            }`}
          >
            {language === 'kn' ? 'EN' : 'ಕನ್ನಡ'}
          </button>

          <button
            type="button"
            onClick={onToggleCompassMode}
            aria-label={
              navigation.cameraMode === 'follow_heading'
                ? 'Switch to North-up map view'
                : 'Switch to Heading-up follow view'
            }
            title={
              navigation.cameraMode === 'follow_heading'
                ? 'Heading-up active (tap for North-up)'
                : 'North-up active (tap for Heading-up)'
            }
            className={`w-12 h-12 rounded-full shadow-lg border flex flex-col items-center justify-center active:scale-95 transition-all ${
              navigation.cameraMode === 'follow_heading'
                ? 'bg-[#0f2438] border-[#0f2438] text-[#6ee7b7]'
                : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
            }`}
          >
            <Compass className="w-5 h-5" aria-hidden="true" />
            <span className="text-[9px] font-bold leading-none mt-0.5">
              {navigation.cameraMode === 'follow_heading' ? 'AUTO' : 'N'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleOverview}
            aria-label={
              navigation.cameraMode === 'overview'
                ? 'Return to close-up follow view'
                : 'Show full route overview'
            }
            title="Route overview"
            className={`w-12 h-12 rounded-full shadow-lg border flex items-center justify-center active:scale-95 transition-colors ${
              navigation.cameraMode === 'overview'
                ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white'
                : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
            }`}
          >
            <MapIcon className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Google Maps Floating "Re-center" Pill whenever user panned away or opened Overview */}
        {showRecenterPill && (
          <div
            data-map-overlay="true"
            className="pointer-events-auto absolute left-0 bottom-1"
          >
            <button
              type="button"
              onClick={onRecenterFollow}
              className="min-h-[46px] px-4 py-2 rounded-full bg-white border border-[#cbd5e1] shadow-lg text-[#1d4ed8] hover:bg-[#eff6ff] text-sm font-bold flex items-center gap-2 active:scale-95 transition-transform"
            >
              <Navigation className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>Re-center</span>
            </button>
          </div>
        )}
      </div>

      {/* BOTTOM GOOGLE MAPS ETA, PLAY/PAUSE, STEPS DRAWER & EXIT BAR */}
      <div className="w-full max-w-xl mx-auto pointer-events-auto">
        <div className="bg-white rounded-2xl shadow-2xl border border-[#cbd5e1] overflow-hidden">
          {/* Expandable Steps & Student Demo Test Drawer */}
          {drawerOpen && (
            <div className="border-b border-[#e2e8f0] max-h-[40vh] overflow-y-auto bg-[#f8fafc] p-3.5 space-y-3">
              {/* Upcoming Turn-by-Turn Steps */}
              <div>
                <p className="text-xs font-bold text-[#0f2438] mb-2">
                  All turns to {route.destinationShelter.name}
                </p>
                <ol className="space-y-1.5">
                  {route.steps.map((step, idx) => {
                    const isCurrent = idx === safeIndex;
                    const isPast = idx < safeIndex;
                    return (
                      <li
                        key={step.id}
                        className={`flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs ${
                          isCurrent
                            ? 'bg-[#e6f6f1] border border-[#0d7a5f]/40 font-bold text-[#064e3b]'
                            : isPast
                              ? 'text-[#94a3b8] line-through'
                              : 'bg-white border border-[#e2e8f0] text-[#14212e]'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                            isCurrent
                              ? 'bg-[#0d7a5f] text-white'
                              : 'bg-[#e2e8f0] text-[#475569]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="leading-snug">
                            {getLocalizedStepInstruction(step, language)}
                          </p>
                          {step.distanceMeters > 0 && (
                            <p className="text-[11px] opacity-75 mt-0.5 tabular-nums">
                              {language === 'kn'
                                ? formatKannadaRouteDistance(step.distanceMeters)
                                : formatRouteDistance(step.distanceMeters)}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>

              {/* Clearly separated Student Demo Movement & Reroute Tests */}
              <div className="pt-2.5 border-t border-[#e2e8f0] space-y-2">
                <p className="text-[11px] font-bold text-[#64748b]">
                  Student demo tests (reroute & hazard simulation)
                </p>
                <div className="flex flex-wrap gap-2">
                  {!navigation.hasArrived && (
                    <button
                      type="button"
                      onClick={onAdvanceDemoStep}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <StepForward className="w-3.5 h-3.5 text-[#6ee7b7]" aria-hidden="true" />
                      <span>Jump to next turn</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onSimulateOffRoute}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#f59e0b]/60 bg-[#fef3c7] hover:bg-[#fde68a] text-[#78350f] text-xs font-bold flex items-center gap-1.5"
                  >
                    <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Simulate off-route</span>
                  </button>

                  <button
                    type="button"
                    onClick={onSimulateBlockageAhead}
                    disabled={route.roadSegmentIds.length === 0 || navigation.hasArrived}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#fca5a5] bg-[#fef2f2] hover:bg-[#fee2e2] text-[#881313] text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Simulate blockage ahead</span>
                  </button>

                  {extraBlockedCount > 0 && (
                    <button
                      type="button"
                      onClick={onResetBlockages}
                      className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-xs font-bold flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reset blockages ({extraBlockedCount})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onChangeManualStart}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-xs font-bold flex items-center gap-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#1d4ed8]" aria-hidden="true" />
                    <span>Change start</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Primary Google Maps Bottom ETA & Exit Strip */}
          <div className="px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center justify-between gap-2.5">
            {/* Left: Big Green ETA + Distance + Shelter Name */}
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span
                  data-testid="eta-minutes-label"
                  className="text-xl sm:text-2xl font-extrabold text-[#0d7a5f] tabular-nums leading-none"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {navigation.hasArrived
                    ? language === 'kn'
                      ? 'ತಲುಪಿದ್ದೀರಿ'
                      : 'Arrived'
                    : language === 'kn'
                      ? `${navigation.remainingWalkMinutes} ನಿಮಿಷ`
                      : `${navigation.remainingWalkMinutes} min`}
                </span>
                <span
                  data-testid="remaining-distance-label"
                  className="text-xs sm:text-sm font-semibold text-[#475569] tabular-nums"
                >
                  {navigation.hasArrived
                    ? language === 'kn'
                      ? '0 ಮೀ ಬಾಕಿ'
                      : '0 m left'
                    : `${
                        language === 'kn'
                          ? formatKannadaRouteDistance(navigation.remainingDistanceMeters)
                          : formatRouteDistance(navigation.remainingDistanceMeters)
                      } · ${etaClock}`}
                </span>
              </div>
              <p className="text-xs text-[#14212e] font-semibold mt-1 flex items-center gap-1.5 truncate">
                <BedDouble className="w-3.5 h-3.5 text-[#0d7a5f] shrink-0" aria-hidden="true" />
                <span className="truncate">{route.destinationShelter.name}</span>
                <span className="text-[#0d7a5f] font-bold shrink-0">
                  · {route.destinationShelter.availableBeds}{' '}
                  {language === 'kn' ? 'ಹಾಸಿಗೆಗಳು' : 'beds'}
                </span>
              </p>
            </div>

            {/* Right: Play/Pause (demo) + Steps Drawer + Unmistakable Crimson Exit */}
            <div className="flex items-center gap-2 shrink-0">
              {isSimulated && !navigation.hasArrived && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  aria-label={navigation.isPaused ? 'Resume demo navigation' : 'Pause demo navigation'}
                  title={navigation.isPaused ? 'Resume movement' : 'Pause movement'}
                  className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full border flex items-center justify-center transition-colors ${
                    navigation.isPaused
                      ? 'bg-[#e6f6f1] border-[#0d7a5f] text-[#0d7a5f]'
                      : 'bg-[#f4f6f9] border-[#cbd5e1] text-[#0f2438] hover:bg-[#e2e8f0]'
                  }`}
                >
                  {navigation.isPaused ? (
                    <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                  ) : (
                    <Pause className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => setDrawerOpen((prev) => !prev)}
                aria-expanded={drawerOpen}
                aria-label="Show route steps and demo test tools"
                title="Steps & demo tests"
                className={`min-h-[44px] sm:min-h-[48px] px-3 rounded-full border text-xs font-bold flex items-center gap-1 transition-colors ${
                  drawerOpen
                    ? 'bg-[#0f2438] border-[#0f2438] text-white'
                    : 'bg-[#f4f6f9] border-[#cbd5e1] text-[#0f2438] hover:bg-[#e2e8f0]'
                }`}
              >
                <ListOrdered className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {language === 'kn' ? 'ಹಂತಗಳು' : 'Steps'}
                </span>
                {drawerOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onStopNavigation}
                aria-label="Stop Navigation"
                className="min-h-[46px] sm:min-h-[48px] px-4 sm:px-5 rounded-full bg-[#c81e1e] hover:bg-[#991b1b] text-white text-sm font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
              >
                <X className="w-4 h-4 stroke-[2.75]" aria-hidden="true" />
                <span>{language === 'kn' ? 'ನಿಲ್ಲಿಸಿ' : 'Exit'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
