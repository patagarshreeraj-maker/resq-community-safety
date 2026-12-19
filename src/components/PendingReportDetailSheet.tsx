import {
  CheckCircle2,
  Clock,
  Crosshair,
  Lock,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { AppLanguage } from '../types/emergencyMap';
import type { PublicPendingReportMapPin } from '../types/hazardReport';

interface PendingReportDetailSheetProps {
  pin: PublicPendingReportMapPin;
  language: AppLanguage;
  onCenterOnMap: (pin: PublicPendingReportMapPin) => void;
  onClose: () => void;
}

/**
 * Public map detail card for a resident hazard report pin (Unverified, Verified, or Resolved).
 * Strictly receives PublicPendingReportMapPin (no media URLs) so submitted photos
 * and recorded video clips remain private to the report and coordinator review only.
 */
export function PendingReportDetailSheet({
  pin,
  language,
  onCenterOnMap,
  onClose,
}: PendingReportDetailSheetProps) {
  const isKn = language === 'kn';
  const isVerified = pin.isVerified || pin.status === 'verified';
  const isResolved = pin.status === 'resolved';

  return (
    <aside
      aria-label={`${isVerified ? 'Verified' : isResolved ? 'Resolved' : 'Unverified'} report ${pin.reportCode}`}
      data-testid="pending-report-detail-sheet"
      data-report-status={pin.status}
      className="bg-white border-t lg:border lg:rounded-2xl border-[#d5dde7] shadow-lg p-4 sm:p-5 text-[#14212e]"
    >
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div
            className={`flex items-center gap-1.5 flex-wrap text-xs font-bold mb-1 ${
              isVerified
                ? 'text-[#b91c1c]'
                : isResolved
                  ? 'text-[#0d7a5f]'
                  : 'text-[#b45309]'
            }`}
          >
            {isVerified ? (
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : isResolved ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {isVerified
                ? isKn
                  ? 'ದೃಢೀಕರಿಸಿದ ವರದಿ'
                  : 'Verified report'
                : isResolved
                  ? isKn
                    ? 'ಪರಿಹರಿಸಲಾಗಿದೆ'
                    : 'Resolved'
                  : isKn
                    ? `ದೃಢೀಕರಿಸಿಲ್ಲ · ${pin.statusLabelKn}`
                    : `Unverified · ${pin.statusLabelEn}`}
            </span>
            <span aria-hidden="true" className="text-[#94a3b8]">
              ·
            </span>
            <span className="font-mono tabular-nums text-[#0f2438]">{pin.reportCode}</span>
            <span aria-hidden="true" className="text-[#94a3b8]">
              ·
            </span>
            <span className="text-[#475569] font-medium">{pin.createdAtLabel}</span>
          </div>

          <h2
            className="text-lg font-bold text-[#0f2438] leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isKn ? pin.categoryLabelKn : pin.categoryLabelEn}
          </h2>

          <p className="text-sm text-[#475569] mt-0.5 flex items-center gap-1.5">
            <MapPin className="w-4 h-4 shrink-0 text-[#64748b]" aria-hidden="true" />
            <span>{pin.incidentLocationLabel}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={`Close report ${pin.reportCode}`}
          className="w-11 h-11 rounded-xl bg-[#edf1f6] hover:bg-[#e2e8f0] flex items-center justify-center text-[#475569] shrink-0"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Clear Verification & Non-Auto-Alert Status Banner */}
      {isVerified ? (
        <div
          data-testid="public-pin-verified-banner"
          className="mt-3 rounded-xl bg-[#fef2f2] border border-[#ef4444]/50 px-3.5 py-2.5 text-xs sm:text-sm text-[#7f1d1d] space-y-1"
        >
          <div className="flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-[#b91c1c] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-snug">
              <strong>Verified in local coordinator prototype:</strong>{' '}
              {pin.reviewedByLabel
                ? `Marked Verified by ${pin.reviewedByLabel}${pin.reviewedAtLabel ? ` (${pin.reviewedAtLabel})` : ''}.`
                : 'Marked Verified locally.'}{' '}
              Does not automatically send public alerts, SMS, cell broadcasts, or emergency-service
              requests.
            </p>
          </div>
          {pin.reviewReason && (
            <p className="text-xs text-[#991b1b] pl-6">Review note: {pin.reviewReason}</p>
          )}
        </div>
      ) : isResolved ? (
        <div className="mt-3 rounded-xl bg-[#ecfdf3] border border-[#86efac] px-3.5 py-2.5 text-xs sm:text-sm text-[#14532d] space-y-1">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#0d7a5f] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-snug">
              <strong>Resolved (Local prototype):</strong>{' '}
              {pin.reviewedByLabel
                ? `Marked Resolved by ${pin.reviewedByLabel}${pin.reviewedAtLabel ? ` (${pin.reviewedAtLabel})` : ''}.`
                : 'Marked Resolved locally.'}
            </p>
          </div>
          {pin.reviewReason && (
            <p className="text-xs text-[#166534] pl-6">Review note: {pin.reviewReason}</p>
          )}
        </div>
      ) : (
        <div className="mt-3 rounded-xl bg-[#fef3c7] border border-[#f59e0b]/50 px-3.5 py-2.5 text-xs sm:text-sm text-[#78350f] flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-snug">
            <strong>Unverified · Pending review (Local demo only):</strong> Not yet confirmed by a
            coordinator and not sent to authorities, Panchayat, or emergency services. Does not
            automatically trigger alerts or block roads.
          </p>
        </div>
      )}

      {pin.description && (
        <div className="mt-3 rounded-xl bg-[#f4f6f9] border border-[#e2e8f0] px-3.5 py-2.5 text-sm text-[#14212e]">
          <p className="text-xs font-bold text-[#475569] mb-0.5">Resident note</p>
          <p className="leading-relaxed">{pin.description}</p>
        </div>
      )}

      {/* Privacy guarantee: media is never rendered publicly on the map */}
      <div className="mt-3 rounded-xl bg-[#f8fafc] border border-[#cbd5e1] px-3.5 py-2.5 text-xs sm:text-sm text-[#475569] flex items-start gap-2">
        <Lock className="w-4 h-4 text-[#0d7a5f] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-snug">
          {pin.hasPrivatePhoto || pin.hasPrivateVideoClip
            ? 'Submitted photo/video media is kept private to this report and authorized coordinator review — never shown publicly on the map.'
            : 'No media attached. Any submitted media stays private to the report.'}
        </p>
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onCenterOnMap(pin)}
          className="flex-1 min-h-[46px] px-4 py-2 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-sm font-semibold flex items-center justify-center gap-2"
        >
          <Crosshair className="w-4 h-4" aria-hidden="true" />
          <span>{isKn ? 'ನಕ್ಷೆಯಲ್ಲಿ ತೋರಿಸಿ' : 'Center on map'}</span>
        </button>
      </div>
    </aside>
  );
}
