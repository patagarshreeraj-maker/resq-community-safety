import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  FileEdit,
  Flag,
  HardDrive,
  HelpCircle,
  MapPin,
  Server,
  Video,
  WifiOff,
} from 'lucide-react';
import type { AppLanguage } from '../types/emergencyMap';
import type {
  HazardReportStatus,
  ResidentHazardReport,
} from '../types/hazardReport';
import {
  HAZARD_REPORT_STATUSES,
  getDeliveryStateLabel,
  getHazardCategoryOption,
  getHazardReportStatusMeta,
} from '../utils/hazardReportLogic';

export type MyReportsFilterStatus = 'all' | HazardReportStatus;

interface MyReportsViewProps {
  language: AppLanguage;
  reports: ResidentHazardReport[];
  allReportsCount: number;
  selectedReportId: string | null;
  statusFilter: MyReportsFilterStatus;
  isOffline: boolean;
  onChangeStatusFilter: (filter: MyReportsFilterStatus) => void;
  onSelectReport: (report: ResidentHazardReport) => void;
  onOpenNewReport: () => void;
}

export function ReportStatusBadge({
  status,
  language,
}: {
  status: HazardReportStatus;
  language: AppLanguage;
}) {
  const meta = getHazardReportStatusMeta(status);
  const label = language === 'kn' ? meta.labelKn : meta.labelEn;

  const toneClasses =
    meta.tone === 'emerald'
      ? 'bg-[#ecfdf3] text-[#14532d] border-[#86efac]'
      : meta.tone === 'amber'
        ? 'bg-[#fef3c7] text-[#78350f] border-[#f59e0b]/60'
        : meta.tone === 'rose'
          ? 'bg-[#fef2f2] text-[#881313] border-[#fca5a5]'
          : meta.tone === 'blue'
            ? 'bg-[#eff6ff] text-[#1e3a8a] border-[#93c5fd]'
            : 'bg-[#f1f5f9] text-[#334155] border-[#cbd5e1]';

  const Icon =
    status === 'draft'
      ? FileEdit
      : status === 'waiting_to_send' || status === 'pending_review'
        ? Clock
        : status === 'verified' || status === 'resolved'
          ? CheckCircle2
          : status === 'duplicate'
            ? Copy
            : HelpCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold leading-none whitespace-nowrap ${toneClasses}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function MyReportsView({
  language,
  reports,
  allReportsCount,
  selectedReportId,
  statusFilter,
  isOffline,
  onChangeStatusFilter,
  onSelectReport,
  onOpenNewReport,
}: MyReportsViewProps) {
  const isKn = language === 'kn';

  return (
    <div
      data-testid="my-reports-view"
      className="flex flex-col gap-3.5 pb-6 text-[#14212e]"
    >
      {/* Header + Primary "Report a hazard" CTA */}
      <div className="bg-white rounded-2xl border border-[#d5dde7] p-4 shadow-xs space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              className="text-lg sm:text-xl font-bold text-[#0f2438] leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isKn ? 'ನನ್ನ ವರದಿಗಳು' : 'My Reports'}
            </h2>
            <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
              {isKn
                ? 'ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಿದ ನಿಮ್ಮ ಅಪಾಯ ವರದಿಗಳು — ಇಂಟರ್ನೆಟ್ ಇಲ್ಲದೆಯೂ ಲಭ್ಯ.'
                : 'Reports saved on this device — always readable even without internet.'}
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-[#edf1f6] text-[#0f2438] text-xs font-bold tabular-nums shrink-0">
            {allReportsCount}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenNewReport}
          className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-xs transition-colors"
        >
          <Flag className="w-4 h-4 text-[#a7f3d0] shrink-0" aria-hidden="true" />
          <span>{isKn ? 'ಹೊಸ ಅಪಾಯ ವರದಿ ಮಾಡಿ' : 'Report a hazard'}</span>
        </button>

        {/* Honest Demo & Device-Only Storage Notice */}
        <div
          role="status"
          data-testid="my-reports-demo-notice"
          className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm flex items-start gap-2.5 ${
            isOffline
              ? 'bg-[#fef2f2] border-[#fca5a5] text-[#881313]'
              : 'bg-[#fef3c7] border-[#f59e0b]/50 text-[#78350f]'
          }`}
        >
          {isOffline ? (
            <WifiOff className="w-4 h-4 text-[#c81e1e] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="leading-snug space-y-0.5">
            <p className="font-bold">
              {isOffline
                ? isKn
                  ? 'ಆಫ್‌ಲೈನ್ ಮೋಡ್ — ಉಳಿಸಿದ ವರದಿಗಳು ಈ ಸಾಧನದಲ್ಲಿ ಲಭ್ಯವಿವೆ'
                  : 'Offline mode — your locally saved reports remain available'
                : isKn
                  ? 'ಪ್ರದರ್ಶನ ಮೋಡ್ — ಯಾವುದೇ ಸರ್ವರ್ ಸಂಪರ್ಕವಿಲ್ಲ'
                  : 'Demo mode — saved on this device only (no server connected)'}
            </p>
            <p className="text-xs opacity-90">
              {isKn
                ? 'ವರದಿಗಳನ್ನು ಸ್ಥಳೀಯ ಅಧಿಕಾರಿಗಳಿಗೆ, ಪಂಚಾಯತ್‌ಗೆ ಅಥವಾ ತುರ್ತು ಸೇವೆಗಳಿಗೆ ಕಳುಹಿಸಲಾಗಿಲ್ಲ.'
                : 'Reports have not been sent to local authorities, Panchayat, or emergency services. A report is never marked "Submitted" unless a server confirms receipt.'}
            </p>
          </div>
        </div>
      </div>

      {/* Status Filter Strip covering all 7 clear statuses */}
      <div
        role="tablist"
        aria-label="Filter my reports by status"
        className="flex flex-wrap items-center gap-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={statusFilter === 'all'}
          onClick={() => onChangeStatusFilter('all')}
          className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors ${
            statusFilter === 'all'
              ? 'bg-[#0f2438] text-white border-[#0f2438]'
              : 'bg-white text-[#475569] border-[#d5dde7] hover:bg-[#edf1f6]'
          }`}
        >
          {isKn ? 'ಎಲ್ಲಾ' : 'All'} ({allReportsCount})
        </button>

        {HAZARD_REPORT_STATUSES.map((statusMeta) => {
          const active = statusFilter === statusMeta.id;
          return (
            <button
              key={statusMeta.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeStatusFilter(statusMeta.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#0f2438] text-white border-[#0f2438]'
                  : 'bg-white text-[#475569] border-[#d5dde7] hover:bg-[#edf1f6]'
              }`}
            >
              {isKn ? statusMeta.labelKn : statusMeta.labelEn}
            </button>
          );
        })}
      </div>

      {/* Report List or Empty State */}
      {reports.length === 0 ? (
        <div
          data-testid="my-reports-empty-state"
          className="bg-white rounded-2xl border border-[#d5dde7] p-6 text-center space-y-3"
        >
          <div className="w-12 h-12 rounded-2xl bg-[#f4f6f9] border border-[#d5dde7] flex items-center justify-center mx-auto">
            <HardDrive className="w-6 h-6 text-[#475569]" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-bold text-[#0f2438]">
              {allReportsCount === 0
                ? isKn
                  ? 'ಇನ್ನೂ ಯಾವುದೇ ವರದಿ ಉಳಿಸಿಲ್ಲ'
                  : 'No saved reports yet'
                : isKn
                  ? 'ಈ ಸ್ಥಿತಿಯಲ್ಲಿ ಯಾವುದೇ ವರದಿಗಳಿಲ್ಲ'
                  : 'No reports match this status'}
            </p>
            <p className="text-xs sm:text-sm text-[#475569] max-w-sm mx-auto leading-relaxed">
              {allReportsCount === 0
                ? isKn
                  ? 'ನೀವು ಅಪಾಯವನ್ನು ವರದಿ ಮಾಡಿದಾಗ ಅಥವಾ ಕರಡು ಉಳಿಸಿದಾಗ, ಅದರ ಕೋಡ್, ಸ್ಥಳ, ದಿನಾಂಕ, ಫೋಟೋ ಮತ್ತು ಸ್ಥಿತಿ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.'
                  : 'When you save a hazard report or draft, its report code, location, date, status, and private photo or video will appear here even without internet.'
                : isKn
                  ? 'ನಿಮ್ಮ ಎಲ್ಲಾ ಉಳಿಸಿದ ವರದಿಗಳನ್ನು ನೋಡಲು "ಎಲ್ಲಾ" ಆಯ್ಕೆಮಾಡಿ.'
                  : 'Select "All" above to see all locally saved reports on this device.'}
            </p>
          </div>
          {allReportsCount === 0 ? (
            <button
              type="button"
              onClick={onOpenNewReport}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-sm font-bold inline-flex items-center gap-2"
            >
              <Flag className="w-4 h-4 text-[#fde68a]" aria-hidden="true" />
              <span>{isKn ? 'ಮೊದಲ ವರದಿ ರಚಿಸಿ' : 'Create your first demo report'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChangeStatusFilter('all')}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-xs sm:text-sm font-bold"
            >
              {isKn ? 'ಎಲ್ಲಾ ವರದಿಗಳನ್ನು ತೋರಿಸಿ' : 'Show all reports'}
            </button>
          )}
        </div>
      ) : (
        <ul aria-label="Saved resident hazard reports" className="space-y-2.5">
          {reports.map((report) => {
            const cat = getHazardCategoryOption(report.category);
            const delivery = getDeliveryStateLabel(report, language);
            const selected = report.id === selectedReportId;

            return (
              <li key={report.id}>
                <button
                  type="button"
                  data-testid={`my-report-card-${report.reportCode}`}
                  onClick={() => onSelectReport(report)}
                  className={`w-full text-left bg-white rounded-2xl border-2 p-4 transition-all hover:bg-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438] ${
                    selected
                      ? 'border-[#0f2438] shadow-sm'
                      : 'border-[#d5dde7] shadow-xs'
                  }`}
                >
                  {/* Top Row: Status + Report Code */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <ReportStatusBadge status={report.status} language={language} />
                    <span className="font-mono text-xs font-bold text-[#0f2438] bg-[#edf1f6] px-2 py-0.5 rounded-md tabular-nums">
                      {report.reportCode}
                    </span>
                  </div>

                  {/* Category */}
                  <div className="mt-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-sm sm:text-base font-bold text-[#0f2438] leading-snug">
                        {isKn ? cat.labelKn : cat.labelEn}
                      </p>
                      <p className="text-xs sm:text-sm text-[#475569] flex items-center gap-1.5 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#64748b] shrink-0" aria-hidden="true" />
                        <span className="truncate">{report.incidentLocationLabel}</span>
                      </p>
                    </div>
                    <ChevronRight
                      className="w-5 h-5 text-[#64748b] shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  </div>

                  {/* Date + Device/Server Receipt + Attached Media Hints */}
                  <div className="mt-3 pt-2.5 border-t border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#475569] tabular-nums">
                      {report.createdDateLabel} · {report.createdAtLabel}
                    </span>

                    <div className="flex items-center gap-2 flex-wrap">
                      {report.privatePhoto && (
                        <span className="inline-flex items-center gap-1 text-[#0d7a5f] font-semibold">
                          <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isKn ? 'ಫೋಟೋ' : 'Photo'}</span>
                        </span>
                      )}
                      {report.privateVideoClip && (
                        <span className="inline-flex items-center gap-1 text-[#0d7a5f] font-semibold">
                          <Video className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isKn ? 'ವೀಡಿಯೊ' : 'Video'}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Explicit Device-Only vs Server-Received Strip */}
                  <div
                    className={`mt-2 rounded-lg px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5 ${
                      delivery.isReceivedByServer
                        ? 'bg-[#ecfdf3] text-[#14532d]'
                        : 'bg-[#f4f6f9] text-[#334155]'
                    }`}
                  >
                    {delivery.isReceivedByServer ? (
                      <Server className="w-3.5 h-3.5 text-[#15803d] shrink-0" aria-hidden="true" />
                    ) : (
                      <HardDrive className="w-3.5 h-3.5 text-[#64748b] shrink-0" aria-hidden="true" />
                    )}
                    <span>{delivery.badgeText}</span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
