import {
  BadgeCheck,
  FlaskConical,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';
import type { AppLanguage } from '../types/emergencyMap';
import type { AlertTrustTier } from '../types/emergencyAlerts';

export interface TrustTierMeta {
  shortLabelEn: string;
  shortLabelKn: string;
  detailLabelEn: string;
  detailLabelKn: string;
  surfaceClass: string;
  textClass: string;
  iconClass: string;
  borderClass: string;
}

export function getTrustTierMeta(tier: AlertTrustTier): TrustTierMeta {
  switch (tier) {
    case 'official_partner_only':
      return {
        shortLabelEn: 'Official Alert · Partner feed only',
        shortLabelKn: 'ಅಧಿಕೃತ ಎಚ್ಚರಿಕೆ · ಪಾಲುದಾರರ ಫೀಡ್ ಮಾತ್ರ',
        detailLabelEn:
          'Reserved for authorized government disaster agencies. Never simulated with fake official agencies in v1.',
        detailLabelKn:
          'ಅಧಿಕೃತ ಸರ್ಕಾರಿ ವಿಪತ್ತು ಸಂಸ್ಥೆಗಳಿಗೆ ಮಾತ್ರ ಮೀಸಲಾಗಿದೆ. ಆವೃತ್ತಿ 1 ರಲ್ಲಿ ನಕಲಿ ಅಧಿಕೃತ ಮೂಲಗಳನ್ನು ಬಳಸುವುದಿಲ್ಲ.',
        surfaceClass: 'bg-[#0f2438]',
        textClass: 'text-white',
        iconClass: 'text-[#6ee7b7]',
        borderClass: 'border-[#0f2438]',
      };
    case 'verified_local_demo':
      return {
        shortLabelEn: 'Verified local report · Demo preview',
        shortLabelKn: 'ಪರಿಶೀಲಿಸಿದ ಸ್ಥಳೀಯ ವರದಿ · ಪ್ರದರ್ಶನ',
        detailLabelEn:
          'Shows how a local volunteer or Panchayat-checked report appears. Fictional sample data only.',
        detailLabelKn:
          'ಸ್ಥಳೀಯ ಸ್ವಯಂಸೇವಕರು ಅಥವಾ ಪಂಚಾಯತ್ ಪರಿಶೀಲಿಸಿದ ವರದಿ ಹೇಗೆ ಕಾಣುತ್ತದೆ ಎಂಬುದರ ಪ್ರದರ್ಶನ.',
        surfaceClass: 'bg-[#eff6ff]',
        textClass: 'text-[#1e3a8a]',
        iconClass: 'text-[#1d4ed8]',
        borderClass: 'border-[#bfdbfe]',
      };
    case 'unverified_local_demo':
      return {
        shortLabelEn: 'Unverified report · Not yet confirmed',
        shortLabelKn: 'ದೃಢೀಕರಿಸದ ವರದಿ · ಇನ್ನೂ ಖಚಿತವಾಗಿಲ್ಲ',
        detailLabelEn:
          'Local report waiting for confirmation. Do not panic or share as confirmed news.',
        detailLabelKn:
          'ಪರಿಶೀಲನೆಗಾಗಿ ಕಾಯುತ್ತಿರುವ ಸ್ಥಳೀಯ ವರದಿ. ಗಾಬರಿಯಾಗಬೇಡಿ ಅಥವಾ ಖಚಿತ ಸುದ್ದಿಯಂತೆ ಹಂಚಬೇಡಿ.',
        surfaceClass: 'bg-[#f1f5f9]',
        textClass: 'text-[#334155]',
        iconClass: 'text-[#475569]',
        borderClass: 'border-[#cbd5e1]',
      };
    case 'fictional_demo':
    default:
      return {
        shortLabelEn: 'Demo alert · Practice only',
        shortLabelKn: 'ಪ್ರದರ್ಶನ ಎಚ್ಚರಿಕೆ · ಅಭ್ಯಾಸಕ್ಕೆ ಮಾತ್ರ',
        detailLabelEn:
          'Fictional sample alert built into ResQ for testing. Not a live emergency warning.',
        detailLabelKn:
          'ResQ ಪರೀಕ್ಷೆಗಾಗಿ ಇರುವ ಕಾಲ್ಪನಿಕ ಮಾದರಿ ಎಚ್ಚರಿಕೆ. ಇದು ನೇರ ತುರ್ತು ಎಚ್ಚರಿಕೆ ಅಲ್ಲ.',
        surfaceClass: 'bg-[#fef3c7]',
        textClass: 'text-[#78350f]',
        iconClass: 'text-[#b45309]',
        borderClass: 'border-[#f59e0b]/45',
      };
  }
}

export function TrustTierIcon({
  tier,
  className = 'w-4 h-4',
}: {
  tier: AlertTrustTier;
  className?: string;
}) {
  switch (tier) {
    case 'official_partner_only':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'verified_local_demo':
      return <BadgeCheck className={className} aria-hidden="true" />;
    case 'unverified_local_demo':
      return <HelpCircle className={className} aria-hidden="true" />;
    case 'fictional_demo':
    default:
      return <FlaskConical className={className} aria-hidden="true" />;
  }
}

interface AlertTrustBannerProps {
  tier: AlertTrustTier;
  sourceName: string;
  verificationNote: string;
  language: AppLanguage;
}

export function AlertTrustBanner({
  tier,
  sourceName,
  verificationNote,
  language,
}: AlertTrustBannerProps) {
  const meta = getTrustTierMeta(tier);
  const label = language === 'kn' ? meta.shortLabelKn : meta.shortLabelEn;

  return (
    <div
      className={`rounded-2xl border p-3.5 ${meta.surfaceClass} ${meta.borderClass} ${meta.textClass}`}
    >
      <div className="flex items-start gap-2.5">
        <TrustTierIcon
          tier={tier}
          className={`w-5 h-5 shrink-0 mt-0.5 ${meta.iconClass}`}
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold leading-snug">{label}</p>
          <p className="text-xs opacity-90 mt-1 leading-relaxed">
            <span className="font-semibold">
              {language === 'kn' ? 'ಮೂಲ: ' : 'Source: '}
            </span>
            {sourceName}
          </p>
          <p className="text-xs opacity-85 mt-1 leading-relaxed">
            {verificationNote}
          </p>
        </div>
      </div>
    </div>
  );
}
