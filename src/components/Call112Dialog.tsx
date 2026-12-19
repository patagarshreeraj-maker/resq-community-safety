import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Phone,
  PhoneCall,
  PhoneOff,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';
import type { AppLanguage } from '../types/emergencyMap';

interface Call112DialogProps {
  isOpen: boolean;
  language: AppLanguage;
  onClose: () => void;
}

/**
 * Simulated 112 Dialer for Demo / Emulator / Web Preview mode.
 * Never places a call automatically. On a real Android phone, ResQ opens
 * Android's ACTION_DIAL intent prefilled with tel:112 so the caller confirms manually.
 */
export function Call112Dialog({
  isOpen,
  language,
  onClose,
}: Call112DialogProps) {
  const [simulatedRinging, setSimulatedRinging] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSimulatedRinging(false);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isKn = language === 'kn';

  const handleClose = () => {
    setSimulatedRinging(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="call-112-dialog-title"
      data-testid="call-112-dialog"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-50 bg-[#0f2438]/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-[#d5dde7] shadow-2xl overflow-hidden text-[#14212e]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#881313] text-white flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#fde68a] tracking-wide">
              {isKn
                ? 'ಪ್ರದರ್ಶನ ಡಯಲರ್ · ಸ್ವಯಂಚಾಲಿತ ಕರೆ ಇಲ್ಲ'
                : 'DEMO SIMULATED DIALER · NEVER AUTO-CALLS'}
            </p>
            <h2
              id="call-112-dialog-title"
              className="text-lg sm:text-xl font-bold mt-0.5 leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isKn ? 'ತುರ್ತು ಸಹಾಯವಾಣಿ 112 ಕರೆ' : 'Call 112 — Emergency Dialer'}
            </h2>
          </div>
          <button
            type="button"
            data-testid="close-call-112-dialog-btn"
            onClick={handleClose}
            aria-label={isKn ? '112 ಡಯಲರ್ ಮುಚ್ಚಿ' : 'Close 112 dialer'}
            className="w-11 h-11 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Honest demo disclaimer */}
          <div className="rounded-xl bg-[#fef3c7] border border-[#f59e0b]/50 p-3.5 text-xs sm:text-sm text-[#78350f] flex items-start gap-2.5">
            <AlertTriangle
              className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              {isKn
                ? 'ಪ್ರದರ್ಶನ / ಎಮ್ಯುಲೇಟರ್ ಮೋಡ್: ಯಾವುದೇ ನಿಜವಾದ ಕರೆ ಪ್ರಾರಂಭವಾಗುವುದಿಲ್ಲ. ನಿಜವಾದ Android ಫೋನ್‌ನಲ್ಲಿ, ಇದು ACTION_DIAL ಮೂಲಕ 112 ಅನ್ನು ಡಯಲರ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ ಮತ್ತು ನೀವು ಒತ್ತಿದಾಗ ಮಾತ್ರ ಕರೆ ಮಾಡುತ್ತದೆ.'
                : 'Demo / emulator mode: No real call is placed here. On a physical Android phone, ResQ opens the system dialer with 112 using ACTION_DIAL and never calls automatically.'}
            </p>
          </div>

          {/* Dialer Preview Surface */}
          <div className="rounded-2xl bg-[#0f2438] text-white p-5 text-center space-y-3">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#c81e1e] flex items-center justify-center">
              {simulatedRinging ? (
                <PhoneCall className="w-7 h-7 text-white" aria-hidden="true" />
              ) : (
                <Phone className="w-7 h-7 text-white" aria-hidden="true" />
              )}
            </div>
            <div>
              <p className="text-3xl font-extrabold tracking-widest tabular-nums">
                112
              </p>
              <p className="text-xs sm:text-sm text-[#cbd5e1] mt-1">
                {simulatedRinging
                  ? isKn
                    ? 'ಪ್ರದರ್ಶನ ಕರೆ ಪರದೆ ಸಕ್ರಿಯವಾಗಿದೆ (ನಿಜವಾದ ಕರೆ ಇಲ್ಲ)'
                    : 'Simulated 112 call screen active (no real call started)'
                  : isKn
                    ? 'ರಾಷ್ಟ್ರೀಯ ತುರ್ತು ಸಹಾಯವಾಣಿ ಸಂಖ್ಯೆ — ಕರೆ ಮಾಡಲು ನೀವೇ ದೃಢೀಕರಿಸಬೇಕು'
                    : 'Emergency Helpline — dialer prefilled, waiting for your tap'}
              </p>
            </div>

            {!simulatedRinging ? (
              <button
                type="button"
                data-testid="simulate-112-call-btn"
                onClick={() => setSimulatedRinging(true)}
                className="w-full min-h-[50px] px-4 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <PhoneCall className="w-5 h-5" aria-hidden="true" />
                <span>
                  {isKn ? 'ಪ್ರದರ್ಶನ ಕರೆ ಪರೀಕ್ಷಿಸಿ' : 'Simulate 112 call screen (Demo)'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="end-simulated-112-btn"
                onClick={() => setSimulatedRinging(false)}
                className="w-full min-h-[50px] px-4 py-2.5 rounded-xl bg-[#c81e1e] hover:bg-[#991b1b] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <PhoneOff className="w-5 h-5" aria-hidden="true" />
                <span>
                  {isKn ? 'ಪ್ರದರ್ಶನ ಕರೆ ನಿಲ್ಲಿಸಿ' : 'End simulated call'}
                </span>
              </button>
            )}
          </div>

          {/* Real Phone Manual Dial Link (user-triggered only) */}
          <div className="rounded-xl bg-[#f4f6f9] border border-[#d5dde7] p-3.5 text-xs text-[#475569] flex items-start gap-2.5">
            <Smartphone
              className="w-4 h-4 text-[#0f2438] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-bold text-[#0f2438]">
                {isKn ? 'ನಿಜವಾದ ತುರ್ತುಸ್ಥಿತಿಯಲ್ಲಿದ್ದೀರಾ?' : 'In a real emergency?'}
              </p>
              <p className="leading-relaxed">
                {isKn
                  ? 'ನಿಮ್ಮ ಫೋನ್ ಡಯಲರ್ ತೆರೆಯಲು ಕೆಳಗಿನ ಲಿಂಕ್ ಒತ್ತಿರಿ (ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಕರೆ ಮಾಡುವುದಿಲ್ಲ).'
                  : 'Tap below to open your device phone dialer with 112 prefilled. You must press call yourself.'}
              </p>
              <a
                href="tel:112"
                data-testid="manual-tel-112-link"
                className="inline-flex items-center gap-1.5 mt-1 text-sm font-bold text-[#c81e1e] hover:underline"
              >
                <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                <span>{isKn ? 'ಫೋನ್ ಡಯಲರ್‌ನಲ್ಲಿ 112 ತೆರೆಯಿರಿ' : 'Open device dialer with 112'}</span>
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="w-full min-h-[46px] px-4 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-sm font-bold"
          >
            {isKn ? 'ಮುಚ್ಚಿ' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
