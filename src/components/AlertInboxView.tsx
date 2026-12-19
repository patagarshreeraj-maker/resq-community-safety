import { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  ChevronDown,
  ChevronRight,
  Clock,
  FlaskConical,
  MapPin,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import type { AppLanguage } from '../types/emergencyMap';
import type {
  AlertAreaSelection,
  AlertFilterMode,
  AlertFreshnessState,
  EmergencyAlert,
  VillagePanchayatArea,
} from '../types/emergencyAlerts';
import { getTrustTierMeta, TrustTierIcon } from './AlertTrustBanner';
import { getSeverityDisplay, HazardGlyph } from './AlertDetailSheet';

interface AlertInboxViewProps {
  language: AppLanguage;
  alerts: EmergencyAlert[];
  allAlertsCount: number;
  readAlertIds: string[];
  areas: VillagePanchayatArea[];
  areaSelection: AlertAreaSelection;
  filterMode: AlertFilterMode;
  freshness: AlertFreshnessState;
  isOffline: boolean;
  simulateOffline: boolean;
  simulateStaleAlerts: boolean;
  speakingAlertId: string | null;
  onChangeFilterMode: (mode: AlertFilterMode) => void;
  onOpenVillagePicker: () => void;
  onSelectAlert: (alert: EmergencyAlert) => void;
  onQuickListenAlert: (alert: EmergencyAlert) => void;
  onStopSpeaking: () => void;
  onRefreshAlerts: () => void;
  onToggleSimulateOffline: () => void;
  onToggleSimulateStaleAlerts: () => void;
  onSimulateIncomingAlert: () => void;
  onSimulateExpireTopAlert: () => void;
  onResetDemoAlerts: () => void;
}

export function AlertInboxView({
  language,
  alerts,
  allAlertsCount,
  readAlertIds,
  areas,
  areaSelection,
  filterMode,
  freshness,
  isOffline,
  simulateOffline,
  simulateStaleAlerts,
  speakingAlertId,
  onChangeFilterMode,
  onOpenVillagePicker,
  onSelectAlert,
  onQuickListenAlert,
  onStopSpeaking,
  onRefreshAlerts,
  onToggleSimulateOffline,
  onToggleSimulateStaleAlerts,
  onSimulateIncomingAlert,
  onSimulateExpireTopAlert,
  onResetDemoAlerts,
}: AlertInboxViewProps) {
  const [showDemoControls, setShowDemoControls] = useState(false);
  const [showTrustGuide, setShowTrustGuide] = useState(false);

  const areaMap = new Map(areas.map((a) => [a.id, a]));
  const primaryArea = areaMap.get(areaSelection.primaryAreaId);
  const readSet = new Set(readAlertIds);

  const primaryAreaLabel = primaryArea
    ? language === 'kn'
      ? primaryArea.nameKn
      : primaryArea.nameEn
    : '';
  const watchedLabels = areaSelection.watchedAreaIds
    .map((id) => {
      const found = areaMap.get(id);
      return found ? (language === 'kn' ? found.nameKn : found.nameEn) : null;
    })
    .filter((v): v is string => Boolean(v));

  const filterButtons: { id: AlertFilterMode; labelEn: string; labelKn: string }[] = [
    { id: 'all', labelEn: 'All', labelKn: 'ಎಲ್ಲಾ' },
    { id: 'my_area', labelEn: 'My Area', labelKn: 'ನನ್ನ ಪ್ರದೇಶ' },
    { id: 'high_risk', labelEn: 'High Risk', labelKn: 'ಹೆಚ್ಚಿನ ಅಪಾಯ' },
    { id: 'active_only', labelEn: 'Active', labelKn: 'ಸಕ್ರಿಯ' },
  ];

  return (
    <div className="space-y-4">
      {/* Area Bar (Village / Gram Panchayat Selector) */}
      <div className="bg-white rounded-2xl border border-[#d5dde7] p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-[#eff6ff] text-[#1d4ed8] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#475569]">
                {language === 'kn' ? 'ನಿಮ್ಮ ಆಯ್ದ ಗ್ರಾಮ / ಪಂಚಾಯತ್' : 'Your Village / Gram Panchayat'}
              </p>
              <p className="text-base font-bold text-[#0f2438] leading-snug">
                {primaryAreaLabel}
              </p>
              {watchedLabels.length > 0 && (
                <p className="text-xs text-[#475569] mt-0.5">
                  {language === 'kn' ? 'ಕುಟುಂಬ ವೀಕ್ಷಣೆ: ' : 'Also watching: '}
                  {watchedLabels.join(', ')}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenVillagePicker}
            data-testid="change-village-btn"
            className="min-h-[44px] px-4 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-sm font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            {language === 'kn' ? 'ಪ್ರದೇಶ ಬದಲಿಸಿ' : 'Change Area'}
          </button>
        </div>

        {/* Last Checked & Refresh Row */}
        <div className="mt-3 pt-3 border-t border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
          <span className="flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#64748b] shrink-0" aria-hidden="true" />
            <span>
              {language === 'kn'
                ? `ಕೊನೆಯ ಪರಿಶೀಲನೆ: ${freshness.formattedTime}`
                : `Last checked: ${freshness.formattedTime} · ${freshness.ageLabel}`}
            </span>
          </span>

          <button
            type="button"
            onClick={onRefreshAlerts}
            disabled={isOffline}
            className="min-h-[36px] px-3 rounded-lg bg-[#f4f6f9] hover:bg-[#e2e8f0] disabled:opacity-50 text-[#0f2438] font-bold flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{language === 'kn' ? 'ನವೀಕರಿಸಿ' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Honest Offline / Stale Alert Warnings */}
      {isOffline && (
        <div
          role="status"
          data-testid="alerts-offline-warning"
          className="rounded-2xl bg-[#fef2f2] border border-[#fca5a5] p-3.5 text-[#881313] flex items-start gap-2.5"
        >
          <WifiOff className="w-5 h-5 text-[#c81e1e] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm leading-relaxed">
            <p className="font-bold">
              {language === 'kn'
                ? 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಇಲ್ಲ — ಉಳಿಸಿದ ಹಳೆಯ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಮಾತ್ರ ಓದಬಹುದು'
                : 'You are offline — showing saved alerts only'}
            </p>
            <p className="mt-0.5">
              {language === 'kn'
                ? `ಕೊನೆಯ ಪರಿಶೀಲನೆ ${freshness.formattedTime}. ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ ಹೊಸ ತುರ್ತು ಎಚ್ಚರಿಕೆಗಳು ಬರುವುದಿಲ್ಲ.`
                : `Saved from ${freshness.formattedTime}. New emergency alerts cannot arrive while you are offline.`}
            </p>
          </div>
        </div>
      )}

      {freshness.isStale && (
        <div
          role="status"
          data-testid="alerts-stale-warning"
          className="rounded-2xl bg-[#fef3c7] border border-[#f59e0b]/50 p-3.5 text-[#78350f] flex items-start gap-2.5"
        >
          <Clock className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-xs sm:text-sm font-medium leading-relaxed">
            {language === 'kn'
              ? freshness.warningMessageKn
              : freshness.warningMessageEn}
          </p>
        </div>
      )}

      {/* Filter Tabs */}
      <div
        role="tablist"
        aria-label={language === 'kn' ? 'ಎಚ್ಚರಿಕೆ ಫಿಲ್ಟರ್' : 'Alert filters'}
        className="grid grid-cols-4 gap-1.5 bg-[#e2e8f0]/70 p-1 rounded-xl"
      >
        {filterButtons.map((btn) => {
          const active = filterMode === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeFilterMode(btn.id)}
              className={`min-h-[42px] px-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap truncate ${
                active
                  ? 'bg-white text-[#0f2438] shadow-xs'
                  : 'text-[#475569] hover:text-[#0f2438]'
              }`}
            >
              {language === 'kn' ? btn.labelKn : btn.labelEn}
            </button>
          );
        })}
      </div>

      {/* Alert List or Calm Empty State */}
      {alerts.length === 0 ? (
        <div
          data-testid="alerts-empty-state"
          className="rounded-2xl bg-[#ecfDF3] border border-[#86efac] p-5 text-center space-y-2"
        >
          <div className="w-12 h-12 rounded-2xl bg-white text-[#15803d] mx-auto flex items-center justify-center shadow-xs">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="text-base font-bold text-[#14532d]">
            {language === 'kn'
              ? 'ಈ ಫಿಲ್ಟರ್‌ನಲ್ಲಿ ಸಕ್ರಿಯ ಎಚ್ಚರಿಕೆಗಳಿಲ್ಲ'
              : 'No matching alerts right now'}
          </h3>
          <p className="text-sm text-[#166534] max-w-md mx-auto leading-relaxed">
            {isOffline
              ? language === 'kn'
                ? 'ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ — ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆ ಹೊಸ ಎಚ್ಚರಿಕೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ.'
                : 'You are offline, so ResQ cannot check for new alerts right now.'
              : language === 'kn'
                ? `${primaryAreaLabel} ಪ್ರದೇಶದಲ್ಲಿ ಪ್ರಸ್ತುತ ಯಾವುದೇ ಸಕ್ರಿಯ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ ಇಲ್ಲ. ಎಲ್ಲಾ ಪ್ರದೇಶಗಳನ್ನು ನೋಡಲು "ಎಲ್ಲಾ" ಒತ್ತಿರಿ.`
                : `No active demo alerts match this view (${allAlertsCount} total saved). Switch to "All" to view alerts across all sample Panchayats.`}
          </p>
          {filterMode !== 'all' && (
            <button
              type="button"
              onClick={() => onChangeFilterMode('all')}
              className="mt-2 min-h-[44px] px-4 rounded-xl bg-[#0d7a5f] hover:bg-[#0a634d] text-white text-sm font-bold transition-colors"
            >
              {language === 'kn' ? 'ಎಲ್ಲಾ ಎಚ್ಚರಿಕೆಗಳನ್ನು ತೋರಿಸಿ' : 'Show all alerts'}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3" data-testid="alerts-inbox-list">
          {alerts.map((alert) => {
            const copy = alert.copy[language] ?? alert.copy.en;
            const isExpired = alert.lifecycleStatus === 'expired';
            const isUnread = !isExpired && !readSet.has(alert.id);
            const severity = getSeverityDisplay(
              alert.severity,
              isExpired,
              language
            );
            const trust = getTrustTierMeta(alert.trustTier);
            const area = areaMap.get(alert.areaId);
            const areaName = area
              ? language === 'kn'
                ? area.nameKn
                : area.nameEn
              : alert.areaId;
            const isSpeaking = speakingAlertId === alert.id;

            return (
              <article
                key={alert.id}
                className={`rounded-2xl border transition-colors ${
                  isExpired
                    ? 'bg-[#f8fafc] border-[#e2e8f0] opacity-85'
                    : isUnread
                      ? 'bg-white border-[#94a3b8] shadow-xs'
                      : 'bg-white border-[#d5dde7]'
                }`}
              >
                <div className="p-4">
                  {/* Top Row: Severity + Trust Text + Unread Marker */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className={severity.textColor}>{severity.label}</span>
                      <span className="text-[#94a3b8]" aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-[#475569] font-semibold">
                        <TrustTierIcon
                          tier={alert.trustTier}
                          className={`w-3.5 h-3.5 ${trust.iconClass}`}
                        />
                        <span>
                          {language === 'kn'
                            ? trust.shortLabelKn
                            : trust.shortLabelEn}
                        </span>
                      </span>
                    </div>

                    {isUnread && (
                      <span className="text-[#1d4ed8] font-bold">
                        {language === 'kn' ? 'ಹೊಸದು' : 'Unread'}
                      </span>
                    )}
                  </div>

                  {/* Clickable Main Content */}
                  <button
                    type="button"
                    onClick={() => onSelectAlert(alert)}
                    className="w-full text-left flex items-start gap-3 group"
                  >
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${severity.iconBg}`}
                    >
                      <HazardGlyph
                        hazardType={alert.hazardType}
                        className="w-5 h-5"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-bold text-[#0f2438] group-hover:text-[#0d7a5f] leading-snug transition-colors">
                        {copy.title}
                      </h3>
                      <p className="text-sm text-[#334155] mt-1 line-clamp-2 leading-relaxed">
                        {copy.plainSummary}
                      </p>
                      <p className="text-xs text-[#64748b] mt-2 tabular-nums">
                        {areaName} · {language === 'kn' ? 'ನವೀಕರಣ' : 'Updated'}{' '}
                        {alert.updatedLabel} ·{' '}
                        {language === 'kn' ? 'ಅವಧಿ' : 'Until'} {alert.expiresLabel}
                      </p>
                    </div>
                    <ChevronRight
                      className="w-5 h-5 text-[#94a3b8] group-hover:text-[#0f2438] shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  </button>

                  {/* Action Row: Quick Listen + Open Details */}
                  <div className="mt-3 pt-3 border-t border-[#f1f5f9] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        isSpeaking
                          ? onStopSpeaking()
                          : onQuickListenAlert(alert)
                      }
                      className={`min-h-[42px] px-3.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors ${
                        isSpeaking
                          ? 'bg-[#c81e1e] text-white hover:bg-[#991b1b]'
                          : 'bg-[#eff6ff] text-[#1e3a8a] hover:bg-[#dbeafe]'
                      }`}
                    >
                      {isSpeaking ? (
                        <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {isSpeaking
                          ? language === 'kn'
                            ? 'ನಿಲ್ಲಿಸಿ'
                            : 'Stop'
                          : language === 'kn'
                            ? 'ಕೇಳಿ'
                            : 'Listen'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectAlert(alert)}
                      className="min-h-[42px] px-3.5 rounded-xl bg-[#f4f6f9] hover:bg-[#e2e8f0] text-[#0f2438] text-xs sm:text-sm font-bold flex items-center gap-1 transition-colors"
                    >
                      <span>
                        {language === 'kn' ? 'ವಿವರ ಮತ್ತು ನಕ್ಷೆ' : 'Details & Map'}
                      </span>
                      <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Trust Guide & Partner Scope Transparency Accordion */}
      <div className="bg-white rounded-2xl border border-[#d5dde7] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowTrustGuide((v) => !v)}
          aria-expanded={showTrustGuide}
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-2 text-left text-sm font-bold text-[#0f2438] hover:bg-[#f8fafc] transition-colors"
        >
          <span className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#0d7a5f] shrink-0" aria-hidden="true" />
            <span>
              {language === 'kn'
                ? 'ಎಚ್ಚರಿಕೆ ಮೂಲಗಳ ಅರ್ಥ ಮತ್ತು ಪಾಲುದಾರರ ಮಾಹಿತಿ'
                : 'How alert labels work & demo scope'}
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#64748b] transition-transform ${
              showTrustGuide ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showTrustGuide && (
          <div className="px-4 pb-4 pt-1 border-t border-[#e2e8f0] space-y-2.5 text-xs text-[#334155]">
            {(
              [
                'fictional_demo',
                'official_partner_only',
                'verified_local_demo',
                'unverified_local_demo',
              ] as const
            ).map((tier) => {
              const meta = getTrustTierMeta(tier);
              return (
                <div
                  key={tier}
                  className="flex items-start gap-2.5 p-2.5 rounded-xl bg-[#f8fafc] border border-[#e2e8f0]"
                >
                  <TrustTierIcon
                    tier={tier}
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      tier === 'official_partner_only'
                        ? 'text-[#0f2438]'
                        : meta.iconClass
                    }`}
                  />
                  <div>
                    <p className="font-bold text-[#0f2438]">
                      {language === 'kn' ? meta.shortLabelKn : meta.shortLabelEn}
                    </p>
                    <p className="text-[#475569] mt-0.5 leading-relaxed">
                      {language === 'kn' ? meta.detailLabelKn : meta.detailLabelEn}
                    </p>
                  </div>
                </div>
              );
            })}
            <p className="text-[#64748b] leading-relaxed pt-1">
              {language === 'kn'
                ? 'ಸೂಚನೆ: ಆವೃತ್ತಿ 1 ಕೇವಲ ಆ್ಯಪ್ ಒಳಗಿನ ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆಗಳಿಗೆ ಸೀಮಿತವಾಗಿದೆ. ನಿಜವಾದ SMS ಅಥವಾ ಸೆಲ್-ಬ್ರಾಡ್‌ಕಾಸ್ಟ್ ಎಚ್ಚರಿಕೆಗಳಿಗೆ ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಮತ್ತು ಟೆಲಿಕಾಂ ಪಾಲುದಾರಿಕೆ ಅಗತ್ಯವಿದೆ.'
                : 'Note: Version 1 shows in-app demo alerts only. Real SMS, cell-broadcast alerts, and live official warnings require authorized government or telecom partnerships.'}
            </p>
          </div>
        )}
      </div>

      {/* Collapsible Student Team Demo Test Controls */}
      <div className="bg-white rounded-2xl border border-[#d5dde7] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDemoControls((v) => !v)}
          aria-expanded={showDemoControls}
          data-testid="toggle-alert-demo-controls"
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-2 text-left text-sm font-bold text-[#78350f] bg-[#fffbeb] hover:bg-[#fef3c7] transition-colors"
        >
          <span className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[#b45309] shrink-0" aria-hidden="true" />
            <span>
              {language === 'kn'
                ? 'ಪ್ರದರ್ಶನ ಪರೀಕ್ಷಾ ನಿಯಂತ್ರಣಗಳು'
                : 'Demo test controls (offline, stale, new alert)'}
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-[#b45309] transition-transform ${
              showDemoControls ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showDemoControls && (
          <div className="p-4 border-t border-[#f59e0b]/30 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onSimulateIncomingAlert}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#0d7a5f] hover:bg-[#0a634d] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Simulate new demo alert</span>
              </button>

              <button
                type="button"
                onClick={onSimulateExpireTopAlert}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#f1f5f9] hover:bg-[#e2e8f0] text-[#0f2438] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Mark newest alert expired</span>
              </button>

              <button
                type="button"
                onClick={onToggleSimulateOffline}
                aria-pressed={simulateOffline}
                className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  simulateOffline
                    ? 'bg-[#fef2f2] border-[#c81e1e] text-[#991b1b]'
                    : 'bg-white border-[#cbd5e1] text-[#334155] hover:bg-[#f8fafc]'
                }`}
              >
                <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {simulateOffline ? 'Offline mode: ON' : 'Simulate offline'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleSimulateStaleAlerts}
                aria-pressed={simulateStaleAlerts}
                className={`min-h-[44px] px-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  simulateStaleAlerts
                    ? 'bg-[#fef3c7] border-[#b45309] text-[#78350f]'
                    : 'bg-white border-[#cbd5e1] text-[#334155] hover:bg-[#f8fafc]'
                }`}
              >
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {simulateStaleAlerts
                    ? 'Stale alerts (>30m): ON'
                    : 'Simulate stale alerts'}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={onResetDemoAlerts}
              className="w-full min-h-[40px] px-3 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-xs font-bold text-[#475569] flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Reset sample alerts</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
