import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  CloudRain,
  Droplets,
  Info,
  MapPin,
  Navigation,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  Waves,
  Zap,
} from 'lucide-react';
import type { AppLanguage } from '../types/emergencyMap';
import type {
  AlertHazardType,
  AlertSeverity,
  EmergencyAlert,
  VillagePanchayatArea,
} from '../types/emergencyAlerts';
import { AlertTrustBanner } from './AlertTrustBanner';

interface AlertDetailSheetProps {
  alert: EmergencyAlert;
  area: VillagePanchayatArea | undefined;
  language: AppLanguage;
  isSpeakingThisAlert: boolean;
  isVoiceMuted: boolean;
  speechSupported: boolean;
  onBack: () => void;
  onListenAloud: (alert: EmergencyAlert) => void;
  onStopSpeaking: () => void;
  onToggleMute: () => void;
  onOpenAffectedAreaOnMap: (alert: EmergencyAlert) => void;
}

export function HazardGlyph({
  hazardType,
  className = 'w-5 h-5',
}: {
  hazardType: AlertHazardType;
  className?: string;
}) {
  switch (hazardType) {
    case 'flooded_road':
      return <Waves className={className} aria-hidden="true" />;
    case 'rising_water':
      return <Droplets className={className} aria-hidden="true" />;
    case 'fallen_tree_wires':
      return <Zap className={className} aria-hidden="true" />;
    case 'heavy_rain_watch':
      return <CloudRain className={className} aria-hidden="true" />;
    case 'all_clear_update':
    default:
      return <ShieldCheck className={className} aria-hidden="true" />;
  }
}

export function getSeverityDisplay(
  severity: AlertSeverity,
  isExpired: boolean,
  language: AppLanguage
) {
  if (isExpired) {
    return {
      label: language === 'kn' ? 'ಅವಧಿ ಮುಗಿದಿದೆ' : 'Expired · Ended',
      iconBg: 'bg-[#e2e8f0] text-[#475569]',
      textColor: 'text-[#475569]',
    };
  }
  if (severity === 'high') {
    return {
      label: language === 'kn' ? 'ಹೆಚ್ಚಿನ ಅಪಾಯ' : 'High Risk',
      iconBg: 'bg-[#fef2f2] text-[#c81e1e]',
      textColor: 'text-[#b91c1c]',
    };
  }
  if (severity === 'medium') {
    return {
      label: language === 'kn' ? 'ಮಧ್ಯಮ ಎಚ್ಚರಿಕೆ' : 'Medium Caution',
      iconBg: 'bg-[#fef3c7] text-[#b45309]',
      textColor: 'text-[#92400e]',
    };
  }
  return {
    label: language === 'kn' ? 'ಕಡಿಮೆ ಸೂಚನೆ' : 'Low Advisory',
    iconBg: 'bg-[#eff6ff] text-[#1d4ed8]',
    textColor: 'text-[#1d4ed8]',
  };
}

export function AlertDetailSheet({
  alert,
  area,
  language,
  isSpeakingThisAlert,
  isVoiceMuted,
  speechSupported,
  onBack,
  onListenAloud,
  onStopSpeaking,
  onToggleMute,
  onOpenAffectedAreaOnMap,
}: AlertDetailSheetProps) {
  const copy = alert.copy[language] ?? alert.copy.en;
  const isExpired = alert.lifecycleStatus === 'expired';
  const severity = getSeverityDisplay(alert.severity, isExpired, language);
  const areaName = area
    ? language === 'kn'
      ? area.nameKn
      : area.nameEn
    : alert.areaId;
  const panchayatName = area
    ? language === 'kn'
      ? area.panchayatKn
      : area.panchayatEn
    : '';
  const sourceName =
    language === 'kn' ? alert.sourceNameKn : alert.sourceNameEn;
  const verificationNote =
    language === 'kn' ? alert.verificationNoteKn : alert.verificationNoteEn;

  return (
    <section
      aria-label={language === 'kn' ? 'ಎಚ್ಚರಿಕೆ ವಿವರಗಳು' : 'Alert details'}
      data-testid="alert-detail-sheet"
      className="bg-white rounded-2xl border border-[#d5dde7] shadow-sm overflow-hidden flex flex-col"
    >
      {/* Top Back & Status Header (Back button shown on mobile; compact status bar on desktop) */}
      <div className="px-4 py-2.5 border-b border-[#e2e8f0] bg-[#f8fafc] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="lg:hidden min-h-[44px] px-3 -ml-1 rounded-xl text-sm font-bold text-[#0f2438] hover:bg-[#e2e8f0]/70 flex items-center gap-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{language === 'kn' ? 'ಎಲ್ಲಾ ಎಚ್ಚರಿಕೆಗಳಿಗೆ ಹಿಂತಿರುಗಿ' : 'Back to Alerts'}</span>
        </button>

        <span className="hidden lg:inline text-xs font-bold text-[#475569]">
          {language === 'kn' ? 'ಎಚ್ಚರಿಕೆ ವಿವರಗಳು' : 'Alert details'}
        </span>

        <span className={`text-xs font-bold ${severity.textColor} whitespace-nowrap`}>
          {alert.lifecycleStatus === 'updated'
            ? language === 'kn'
              ? 'ನವೀಕರಿಸಲಾಗಿದೆ · '
              : 'Updated · '
            : ''}
          {severity.label}
        </span>
      </div>

      {/* Scrollable Body */}
      <div className="p-4 space-y-3.5">
        {/* Trust & Verification Banner */}
        <AlertTrustBanner
          tier={alert.trustTier}
          sourceName={sourceName}
          verificationNote={verificationNote}
          language={language}
        />

        {/* Headline & Icon */}
        <div className="flex items-start gap-3">
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${severity.iconBg}`}
          >
            <HazardGlyph hazardType={alert.hazardType} className="w-6 h-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              className="text-lg sm:text-xl font-bold text-[#0f2438] leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {copy.title}
            </h2>
            <p className="text-sm text-[#475569] mt-1 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#1d4ed8] shrink-0" aria-hidden="true" />
              <span>
                {areaName}
                {panchayatName ? ` · ${panchayatName}` : ''}
              </span>
            </p>
          </div>
        </div>

        {/* Spoken Audio Control Strip (Low-Literacy First) */}
        <div className="rounded-2xl bg-[#eff6ff] border border-[#bfdbfe] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#1e3a8a]">
              <Volume2 className="w-5 h-5 text-[#1d4ed8] shrink-0" aria-hidden="true" />
              <span className="text-sm font-bold">
                {language === 'kn' ? 'ಎಚ್ಚರಿಕೆಯನ್ನು ಕೇಳಿ' : 'Listen to this alert aloud'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isSpeakingThisAlert ? (
                <button
                  type="button"
                  onClick={onStopSpeaking}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#c81e1e] hover:bg-[#991b1b] text-white text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{language === 'kn' ? 'ನಿಲ್ಲಿಸಿ' : 'Stop'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onListenAloud(alert)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{language === 'kn' ? 'ಕೇಳಿ' : 'Listen'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onListenAloud(alert)}
                aria-label={language === 'kn' ? 'ಮತ್ತೆ ಕೇಳಿ' : 'Repeat spoken alert'}
                className="min-h-[44px] px-3 rounded-xl bg-white hover:bg-[#dbeafe] text-[#1e3a8a] border border-[#93c5fd] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{language === 'kn' ? 'ಮತ್ತೆ' : 'Repeat'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isVoiceMuted ? 'Unmute audio' : 'Mute audio'}
                className={`min-h-[44px] px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  isVoiceMuted
                    ? 'bg-[#fef2f2] border-[#fca5a5] text-[#991b1b]'
                    : 'bg-white border-[#93c5fd] text-[#1e3a8a] hover:bg-[#dbeafe]'
                }`}
              >
                {isVoiceMuted ? (
                  <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isVoiceMuted
                    ? language === 'kn'
                      ? 'ಮ್ಯೂಟ್'
                      : 'Muted'
                    : language === 'kn'
                      ? 'ಧ್ವನಿ ಆನ್'
                      : 'Sound On'}
                </span>
              </button>
            </div>
          </div>

          {!speechSupported && (
            <p className="text-xs text-[#1e3a8a]">
              {language === 'kn'
                ? 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಪ್ಲೇಬ್ಯಾಕ್ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗಿನ ಸ್ಪಷ್ಟ ಪಠ್ಯವನ್ನು ಓದಿ; Android ಆ್ಯಪ್‌ನಲ್ಲಿ Device Text-to-Speech ಬಳಸಲಾಗುತ್ತದೆ.'
                : 'Spoken playback is unavailable in this browser. Read the plain-language text below; Android uses built-in device Text-to-Speech.'}
            </p>
          )}
        </div>

        {/* Plain-Language Summary */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-[#475569]">
            {language === 'kn' ? 'ಏನಾಗುತ್ತಿದೆ?' : 'What is happening'}
          </h3>
          <p className="text-base text-[#14212e] leading-relaxed font-medium">
            {copy.plainSummary}
          </p>
          <p className="text-sm text-[#475569]">
            <span className="font-semibold text-[#0f2438]">
              {language === 'kn' ? 'ಪೀಡಿತ ಸ್ಥಳ: ' : 'Affected spot: '}
            </span>
            {copy.areaLandmarkNote}
          </p>
        </div>

        {/* Timestamps Grid */}
        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#e2e8f0] text-xs">
          <div className="bg-[#f8fafc] rounded-xl p-2.5 border border-[#e2e8f0]">
            <p className="text-[#64748b] font-medium flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{language === 'kn' ? 'ಪ್ರಕಟಣೆ' : 'Issued'}</span>
            </p>
            <p className="text-[#0f2438] font-bold mt-1 tabular-nums">
              {alert.issuedLabel}
            </p>
          </div>
          <div className="bg-[#f8fafc] rounded-xl p-2.5 border border-[#e2e8f0]">
            <p className="text-[#64748b] font-medium">
              {language === 'kn' ? 'ನವೀಕರಣ' : 'Updated'}
            </p>
            <p className="text-[#0f2438] font-bold mt-1 tabular-nums">
              {alert.updatedLabel}
            </p>
          </div>
          <div className="bg-[#f8fafc] rounded-xl p-2.5 border border-[#e2e8f0]">
            <p className="text-[#64748b] font-medium">
              {language === 'kn' ? 'ಅವಧಿ' : 'Valid until'}
            </p>
            <p className="text-[#0f2438] font-bold mt-1 tabular-nums">
              {alert.expiresLabel}
            </p>
          </div>
        </div>

        {/* Placeholder / Demo Reminder Steps */}
        <div className="rounded-2xl bg-[#f8fafc] border border-[#d5dde7] p-3.5 space-y-2">
          <div className="flex items-center gap-2 text-[#0f2438]">
            <Info className="w-4 h-4 text-[#b45309] shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-bold">
              {language === 'kn'
                ? 'ಮಾದರಿ ಸುರಕ್ಷತಾ ನೆನಪುಗಳು (ಅಧಿಕೃತ ಮಾರ್ಗಸೂಚಿ ಅಲ್ಲ)'
                : 'Sample Demo Reminders (Not Official Guidance)'}
            </h3>
          </div>
          <ol className="space-y-2 text-sm text-[#1e293b]">
            {copy.placeholderSteps.map((step, index) => (
              <li key={step} className="flex items-start gap-2.5 leading-snug">
                <span className="w-6 h-6 rounded-full bg-[#e2e8f0] text-[#0f2438] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Expired Notice if applicable */}
        {isExpired && (
          <div className="rounded-xl bg-[#f1f5f9] border border-[#cbd5e1] p-3 flex items-start gap-2 text-xs text-[#334155]">
            <AlertTriangle className="w-4 h-4 text-[#64748b] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              {language === 'kn'
                ? 'ಈ ಎಚ್ಚರಿಕೆಯ ಅವಧಿ ಮುಗಿದಿದೆ. ಉಲ್ಲೇಖಕ್ಕಾಗಿ ಮಾತ್ರ ಇಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.'
                : 'This alert has ended and is saved for reference only. Check active alerts for current conditions.'}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Primary Thumb-Zone Action Bar */}
      <div className="p-4 border-t border-[#e2e8f0] bg-[#f8fafc]">
        <button
          type="button"
          onClick={() => onOpenAffectedAreaOnMap(alert)}
          data-testid="view-alert-on-map-btn"
          className="w-full min-h-[52px] px-5 rounded-xl bg-[#0d7a5f] hover:bg-[#0a634d] active:scale-[0.99] text-white text-base font-bold flex items-center justify-center gap-2.5 shadow-sm transition-all"
        >
          <Navigation className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>
            {language === 'kn'
              ? 'ನಕ್ಷೆಯಲ್ಲಿ ಪೀಡಿತ ಪ್ರದೇಶ ನೋಡಿ'
              : 'View affected area on Map'}
          </span>
        </button>
      </div>
    </section>
  );
}
