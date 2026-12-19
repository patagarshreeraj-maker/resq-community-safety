import {
  AlertTriangle,
  Bell,
  BookmarkCheck,
  ClipboardList,
  Clock,
  Home,
  Map as MapIcon,
  PhoneCall,
  ShieldAlert,
  ShieldPlus,
  UserCheck,
  WifiOff,
} from 'lucide-react';
import type {
  AppLanguage,
  CacheFreshness,
  WorkspaceViewMode,
} from '../types/emergencyMap';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  language: AppLanguage;
  onToggleLanguage: () => void;
  hasGoogleMapsKey: boolean;
  isOffline: boolean;
  cacheFreshness: CacheFreshness;
  onOpenOfflineDirectory: () => void;
  onOpenResidentProfile: () => void;
  activeView: WorkspaceViewMode;
  unreadAlertsCount: number;
  savedReportsCount: number;
  coordinatorPendingCount: number;
  hasActiveSos: boolean;
  onSelectView: (mode: WorkspaceViewMode) => void;
  onQuickSosClick: () => void;
}

export function TopBar({
  language,
  onToggleLanguage,
  hasGoogleMapsKey,
  isOffline,
  cacheFreshness,
  onOpenOfflineDirectory,
  onOpenResidentProfile,
  activeView,
  unreadAlertsCount,
  savedReportsCount,
  hasActiveSos,
  onSelectView,
  onQuickSosClick,
}: TopBarProps) {
  const title = language === 'en' ? 'ResQ' : 'ResQ ರೆಸ್ಕ್ಯೂ';
  const langLabel = language === 'en' ? 'ಕನ್ನಡ' : 'English';
  const savedLabelDesktop = isOffline
    ? language === 'en'
      ? 'Offline · Saved'
      : 'ಆಫ್‌ಲೈನ್ · ಉಳಿಸಿದ'
    : cacheFreshness.isStale
      ? language === 'en'
        ? 'Saved (Old)'
        : 'ಹಳೆಯ ಮಾಹಿತಿ'
      : language === 'en'
        ? 'Saved & Help'
        : 'ಉಳಿಸಿದ ಮಾಹಿತಿ';

  const savedLabelMobile = isOffline
    ? language === 'en'
      ? 'Offline'
      : 'ಆಫ್‌ಲೈನ್'
    : language === 'en'
      ? 'Help'
      : 'ಸಹಾಯ';

  return (
    <div className="shrink-0 z-30">
      <header className="bg-[#0f2438] text-white px-3.5 sm:px-5 lg:px-6 h-14 flex items-center justify-between gap-4">
        {/* Zone 1: Clean single-line brand lockup (tapping returns to Home) */}
        <button
          type="button"
          onClick={() => onSelectView('home')}
          aria-label={language === 'kn' ? 'ResQ ಮುಖ್ಯ ಪುಟಕ್ಕೆ ಹೋಗಿ' : 'Go to ResQ Home'}
          className="flex items-center gap-2.5 min-w-0 shrink-0 text-left rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7]"
        >
          <div className="w-9 h-9 rounded-xl bg-[#0d7a5f] flex items-center justify-center shrink-0 shadow-xs">
            <ShieldPlus className="w-5 h-5 text-white" aria-hidden="true" />
          </div>
          <h1
            className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {title}
          </h1>
        </button>

        {/* Zone 2: Clean Desktop Resident Primary Navigation Links (Home / Map / Alerts / My Reports) */}
        <nav
          aria-label={language === 'kn' ? 'ಮುಖ್ಯ ವಿಭಾಗಗಳು' : 'Main sections'}
          className="hidden lg:flex items-center gap-6"
        >
          <button
            type="button"
            onClick={() => onSelectView('home')}
            data-testid="desktop-nav-home"
            aria-current={activeView === 'home' ? 'page' : undefined}
            className={`min-h-[40px] px-1 text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeView === 'home'
                ? 'border-[#6ee7b7] text-white'
                : 'border-transparent text-[#cbd5e1] hover:text-white'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{language === 'kn' ? 'ಮುಖಪುಟ' : 'Home'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('map')}
            data-testid="desktop-nav-map"
            aria-current={activeView === 'map' || activeView === 'list' ? 'page' : undefined}
            className={`min-h-[40px] px-1 text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeView === 'map' || activeView === 'list'
                ? 'border-[#6ee7b7] text-white'
                : 'border-transparent text-[#cbd5e1] hover:text-white'
            }`}
          >
            <MapIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{language === 'kn' ? 'ತುರ್ತು ನಕ್ಷೆ' : 'Emergency Map'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectView('alerts')}
            data-testid="desktop-nav-alerts"
            aria-current={activeView === 'alerts' ? 'page' : undefined}
            className={`min-h-[40px] px-1 text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeView === 'alerts'
                ? 'border-[#6ee7b7] text-white'
                : 'border-transparent text-[#cbd5e1] hover:text-white'
            }`}
          >
            <Bell className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{language === 'kn' ? 'ತುರ್ತು ಎಚ್ಚರಿಕೆಗಳು' : 'Emergency Alerts'}</span>
            {unreadAlertsCount > 0 && (
              <span
                data-testid="desktop-alerts-unread-count"
                className="text-xs font-bold text-[#fef3c7] tabular-nums"
              >
                ({unreadAlertsCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectView('my_reports')}
            data-testid="desktop-nav-my-reports"
            aria-current={activeView === 'my_reports' ? 'page' : undefined}
            className={`min-h-[40px] px-1 text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
              activeView === 'my_reports'
                ? 'border-[#6ee7b7] text-white'
                : 'border-transparent text-[#cbd5e1] hover:text-white'
            }`}
          >
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{language === 'kn' ? 'ನನ್ನ ವರದಿಗಳು' : 'My Reports'}</span>
            {savedReportsCount > 0 && (
              <span
                data-testid="desktop-my-reports-count"
                className="text-xs font-bold text-[#fef3c7] tabular-nums"
              >
                ({savedReportsCount})
              </span>
            )}
          </button>
        </nav>

        {/* Zone 3: Calm, high-contrast utility actions + prominent 1-tap SOS */}
        <div className="flex items-center gap-2 shrink-0">
          {activeView === 'map' && (
            <span className="hidden xl:inline text-xs text-[#cbd5e1] whitespace-nowrap mr-1">
              {hasGoogleMapsKey ? 'Live map ready' : 'Demo road map'}
            </span>
          )}

          <button
            type="button"
            data-testid="topbar-sos-btn"
            onClick={onQuickSosClick}
            aria-label={
              hasActiveSos
                ? language === 'kn'
                  ? 'ಸಕ್ರಿಯ SOS ಸ್ಥಿತಿ ತೆರೆಯಿರಿ'
                  : 'Open active SOS status'
                : language === 'kn'
                  ? 'ತುರ್ತು SOS ಸಹಾಯ ವಿನಂತಿಸಿ'
                  : 'Request emergency SOS help'
            }
            className={`min-h-[40px] px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7] ${
              activeView === 'sos'
                ? 'bg-[#991b1b] text-white ring-2 ring-[#fca5a5]'
                : 'bg-[#c81e1e] hover:bg-[#991b1b] active:scale-[0.98] text-white'
            }`}
          >
            {hasActiveSos ? (
              <span
                className="w-2 h-2 rounded-full bg-[#fef3c7] animate-pulse shrink-0"
                aria-hidden="true"
              />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {hasActiveSos
                ? language === 'kn'
                  ? 'SOS ಸಕ್ರಿಯ'
                  : 'SOS Active'
                : 'SOS'}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenOfflineDirectory}
            aria-label="Open offline shelter directory, emergency contacts, and connection status"
            className={`min-h-[40px] px-3 sm:px-3.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7] ${
              isOffline
                ? 'bg-[#fef3c7] text-[#78350f] hover:bg-[#fde68a]'
                : cacheFreshness.isStale
                  ? 'bg-[#b45309] text-white hover:bg-[#92400e]'
                  : 'bg-[#1b3652] hover:bg-[#2b4c6f] text-white border border-white/15'
            }`}
          >
            {isOffline ? (
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : cacheFreshness.isStale ? (
              <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <PhoneCall className="w-4 h-4 text-[#6ee7b7] shrink-0" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{savedLabelDesktop}</span>
            <span className="sm:hidden">{savedLabelMobile}</span>
          </button>

          <button
            type="button"
            data-testid="topbar-profile-btn"
            onClick={onOpenResidentProfile}
            aria-label={
              language === 'kn'
                ? 'ನನ್ನ ವಿವರಗಳು, ಆದ್ಯತೆಗಳು ಮತ್ತು ಅನುಮತಿಗಳು'
                : 'Open resident profile, preferences, and permissions guide'
            }
            className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#1b3652] hover:bg-[#2b4c6f] text-white border border-white/15 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7]"
          >
            <UserCheck className="w-4 h-4 text-[#a7f3d0] shrink-0" aria-hidden="true" />
            <span className="hidden md:inline">
              {language === 'kn' ? 'ಪ್ರೊಫೈಲ್' : 'Profile'}
            </span>
          </button>

          <PWAInstallButton />

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label="Toggle language between English and Kannada"
            className="min-h-[40px] px-3 rounded-xl bg-white/12 hover:bg-white/22 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fef3c7]"
          >
            {langLabel}
          </button>
        </div>
      </header>

      {/* Persistent non-dismissible DEMO DATA safety strip in crisp Daylight Amber */}
      <div
        role="status"
        aria-live="polite"
        className="bg-[#fef3c7] text-[#78350f] border-b border-[#f59e0b]/45 px-3.5 sm:px-5 lg:px-6 py-1.5 flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold"
      >
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangle
            className="w-4 h-4 text-[#b45309] shrink-0"
            aria-hidden="true"
          />
          <span className="truncate">
            {language === 'en'
              ? 'DEMO DATA — fictional practice alerts & map, not live emergency info'
              : 'ಪ್ರದರ್ಶನ ಮಾಹಿತಿ — ಕಾಲ್ಪನಿಕ ಅಭ್ಯಾಸ ಎಚ್ಚರಿಕೆಗಳು ಮತ್ತು ನಕ್ಷೆ, ನೇರ ತುರ್ತು ಮಾಹಿತಿ ಅಲ್ಲ'}
          </span>
        </div>
        <span className="hidden sm:inline text-xs font-medium text-[#92400e] whitespace-nowrap shrink-0 tabular-nums">
          {cacheFreshness.ageLabel} · {cacheFreshness.formattedTime}
        </span>
      </div>

      {/* Conditional Plain-Language Offline or Stale-Data Banner */}
      {(isOffline || cacheFreshness.isStale) && (
        <div
          role="status"
          data-testid="offline-or-stale-banner"
          className={`px-3.5 sm:px-5 lg:px-6 py-2.5 border-b flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm ${
            isOffline
              ? 'bg-[#fef2f2] text-[#881313] border-[#fca5a5]'
              : 'bg-[#fffbeb] text-[#78350f] border-[#f59e0b]/50'
          }`}
        >
          <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
            {isOffline ? (
              <WifiOff className="w-4 h-4 text-[#c81e1e] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            ) : (
              <Clock className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            )}
            <p className="font-semibold leading-snug">
              {isOffline
                ? 'No internet right now — you can still read saved shelters and phone numbers. Live Google maps need internet.'
                : `Saved shelter list is old (${cacheFreshness.ageLabel}). Update when internet is back.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenOfflineDirectory}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#f4f6f9] border border-current/30 font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-xs"
          >
            <BookmarkCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Open saved directory</span>
          </button>
        </div>
      )}
    </div>
  );
}
