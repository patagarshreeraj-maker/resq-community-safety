import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Camera,
  FileEdit,
  HardDrive,
  Lock,
  MapPin,
  Server,
  SlidersHorizontal,
  Trash2,
  UploadCloud,
  Video,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppLanguage } from '../types/emergencyMap';
import type { BackendReportUploadResult } from '../services/resqBackend';
import type {
  HazardReportStatus,
  PrivateReportMedia,
  ResidentHazardReport,
} from '../types/hazardReport';
import {
  HAZARD_REPORT_STATUSES,
  formatFileSize,
  getDeliveryStateLabel,
  getHazardCategoryOption,
  getHazardReportStatusMeta,
} from '../utils/hazardReportLogic';
import { loadLocalReportMediaBlob } from '../utils/localReportMediaStore';
import { ReportStatusBadge } from './MyReportsView';

interface MyReportDetailSheetProps {
  report: ResidentHazardReport;
  language: AppLanguage;
  isOffline?: boolean;
  onBack: () => void;
  onViewOnMap: (report: ResidentHazardReport) => void;
  onResumeDraft: (report: ResidentHazardReport) => void;
  onTryUploadReport?: (
    report: ResidentHazardReport
  ) => Promise<BackendReportUploadResult>;
  onChangeDemoStatus: (reportId: string, nextStatus: HazardReportStatus) => void;
  onDeleteReport: (report: ResidentHazardReport) => void;
}

/**
 * Resolves a resident's own private photo or video from either an active preview URL
 * or the offline local IndexedDB blob store (so it works offline and after reloads).
 */
function useResolvedLocalMediaUrl(media: PrivateReportMedia | null): {
  url: string | null;
  loading: boolean;
} {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(
    media?.localPreviewUrl ?? null
  );
  const [loading, setLoading] = useState<boolean>(
    Boolean(media && !media.localPreviewUrl && media.localMediaKey)
  );

  useEffect(() => {
    if (!media) {
      setResolvedUrl(null);
      setLoading(false);
      return;
    }

    if (media.localPreviewUrl) {
      setResolvedUrl(media.localPreviewUrl);
      setLoading(false);
      return;
    }

    if (!media.localMediaKey) {
      setResolvedUrl(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    let createdObjectUrl: string | null = null;
    setLoading(true);

    loadLocalReportMediaBlob(media.localMediaKey)
      .then((blob) => {
        if (cancelled) return;
        if (blob) {
          createdObjectUrl = URL.createObjectURL(blob);
          setResolvedUrl(createdObjectUrl);
        } else {
          setResolvedUrl(null);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedUrl(null);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [media?.localPreviewUrl, media?.localMediaKey, media?.fileName]);

  return { url: resolvedUrl, loading };
}

export function MyReportDetailSheet({
  report,
  language,
  isOffline = false,
  onBack,
  onViewOnMap,
  onResumeDraft,
  onTryUploadReport,
  onChangeDemoStatus,
  onDeleteReport,
}: MyReportDetailSheetProps) {
  const isKn = language === 'kn';
  const [showDemoStatusControls, setShowDemoStatusControls] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] =
    useState<BackendReportUploadResult | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setUploadResult(null);
    setUploading(false);
  }, [report.id]);

  const handleTryUpload = async () => {
    if (!onTryUploadReport) return;
    setUploading(true);
    try {
      const result = await onTryUploadReport(report);
      setUploadResult(result);
    } finally {
      setUploading(false);
    }
  };

  const category = getHazardCategoryOption(report.category);
  const statusMeta = getHazardReportStatusMeta(report.status);
  const delivery = getDeliveryStateLabel(report, language);

  const photoMedia = useResolvedLocalMediaUrl(report.privatePhoto);
  const videoMedia = useResolvedLocalMediaUrl(report.privateVideoClip);

  return (
    <article
      data-testid="my-report-detail-sheet"
      className="bg-white rounded-2xl border border-[#d5dde7] shadow-sm overflow-hidden text-[#14212e]"
    >
      {/* Top Bar */}
      <div className="px-4 sm:px-6 py-4 bg-[#0f2438] text-white flex items-start gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to My Reports"
          className="lg:hidden w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 mt-0.5"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-[#fde68a] font-mono tabular-nums">
              {report.reportCode}
            </p>
            <ReportStatusBadge status={report.status} language={language} />
          </div>
          <h2
            className="text-base sm:text-lg font-bold leading-snug"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isKn ? category.labelKn : category.labelEn}
          </h2>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-5">
        {/* Explicit Device-Only vs Server-Received Banner (never claims "Submitted" without server receipt) */}
        <div
          data-testid="report-delivery-state-banner"
          className={`rounded-2xl border p-4 space-y-3 ${
            delivery.isReceivedByServer
              ? 'bg-[#ecfdf3] border-[#86efac] text-[#14532d]'
              : 'bg-[#fef3c7] border-[#f59e0b]/55 text-[#78350f]'
          }`}
        >
          <div className="flex items-start gap-3">
            {delivery.isReceivedByServer ? (
              <Server className="w-5 h-5 text-[#15803d] shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <HardDrive className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-1">
              <p className="text-sm font-bold leading-snug">{delivery.badgeText}</p>
              <p className="text-xs sm:text-sm leading-relaxed opacity-95">
                {delivery.detailText}
              </p>
            </div>
          </div>

          {!delivery.isReceivedByServer &&
            report.status !== 'draft' &&
            onTryUploadReport && (
              <div className="pt-2 border-t border-current/15 space-y-2.5">
                <button
                  type="button"
                  data-testid="try-upload-report-btn"
                  disabled={uploading}
                  onClick={handleTryUpload}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white hover:bg-[#fffbeb] border border-[#b45309]/40 text-[#78350f] text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-xs disabled:opacity-60"
                >
                  <UploadCloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {uploading
                      ? isKn
                        ? 'ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…'
                        : 'Checking connection…'
                      : isOffline
                        ? isKn
                          ? 'ಮತ್ತೆ ಕಳುಹಿಸಲು ಪ್ರಯತ್ನಿಸಿ (ಆಫ್‌ಲೈನ್)'
                          : 'Try sending report now (offline)'
                        : isKn
                          ? 'ಸರ್ವರ್‌ಗೆ ಕಳುಹಿಸಲು ಪ್ರಯತ್ನಿಸಿ'
                          : 'Try sending report now'}
                  </span>
                </button>

                {uploadResult && !uploadResult.receivedByServer && (
                  <div
                    role="alert"
                    data-testid="report-upload-error-banner"
                    className="rounded-xl bg-[#fef2f2] border border-[#fca5a5] p-3 text-xs sm:text-sm text-[#881313] flex items-start gap-2"
                  >
                    <AlertTriangle
                      className="w-4 h-4 text-[#c81e1e] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="font-semibold leading-relaxed">
                      {isKn ? uploadResult.messageKn : uploadResult.messageEn}
                    </p>
                  </div>
                )}
              </div>
            )}
        </div>

        {/* Status Meaning Card */}
        <div className="rounded-xl bg-[#f4f6f9] border border-[#e2e8f0] p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-[#475569]">
              {isKn ? 'ಪ್ರಸ್ತುತ ಸ್ಥಿತಿ' : 'Current status'}
            </span>
            <ReportStatusBadge status={report.status} language={language} />
          </div>
          <p className="text-xs sm:text-sm text-[#14212e] leading-relaxed">
            {isKn ? statusMeta.explanationKn : statusMeta.explanationEn}
          </p>
          {report.latestReview && (
            <div
              data-testid="my-report-latest-review"
              className="mt-2 pt-2 border-t border-[#e2e8f0] text-xs text-[#334155] space-y-0.5"
            >
              <p className="font-semibold text-[#0f2438]">
                Reviewed by {report.latestReview.reviewerName} (
                {report.latestReview.reviewerRole}) ·{' '}
                <span className="tabular-nums">
                  {report.latestReview.reviewedDateLabel} ·{' '}
                  {report.latestReview.reviewedAtLabel}
                </span>
              </p>
              {report.latestReview.reason && (
                <p className="text-[#475569]">
                  Note: {report.latestReview.reason}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Core Metadata Grid: Code, Category, Location, Date */}
        <div className="rounded-2xl border border-[#d5dde7] bg-white divide-y divide-[#e2e8f0]">
          <div className="p-3.5 sm:p-4 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#64748b]">
                {isKn ? 'ವರದಿ ಕೋಡ್' : 'Report code'}
              </p>
              <p
                data-testid="detail-report-code"
                className="text-sm sm:text-base font-bold font-mono text-[#0f2438] mt-0.5 tabular-nums"
              >
                {report.reportCode}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-[#64748b] flex items-center justify-end gap-1">
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isKn ? 'ಉಳಿಸಿದ ದಿನಾಂಕ' : 'Date saved'}</span>
              </p>
              <p className="text-xs sm:text-sm font-bold text-[#0f2438] mt-0.5 tabular-nums">
                {report.createdDateLabel} · {report.createdAtLabel}
              </p>
            </div>
          </div>

          <div className="p-3.5 sm:p-4">
            <p className="text-xs font-semibold text-[#64748b]">
              {isKn ? 'ಅಪಾಯದ ವರ್ಗ' : 'Category'}
            </p>
            <p className="text-sm sm:text-base font-bold text-[#0f2438] mt-0.5">
              {isKn ? category.labelKn : category.labelEn}
            </p>
          </div>

          <div className="p-3.5 sm:p-4 space-y-2">
            <p className="text-xs font-semibold text-[#64748b]">
              {isKn ? 'ಘಟನೆಯ ಸ್ಥಳ' : 'Incident location'}
            </p>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#0f2438]">
                  {report.incidentLocationLabel}
                </p>
                {report.incidentLocation && (
                  <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
                    {report.incidentLocation.lat.toFixed(5)},{' '}
                    {report.incidentLocation.lng.toFixed(5)}
                  </p>
                )}
              </div>
            </div>

            {report.incidentLocation && report.status !== 'draft' && (
              <button
                type="button"
                onClick={() => onViewOnMap(report)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#0f2438] bg-[#f8fafc] hover:bg-[#edf1f6] text-[#0f2438] text-xs sm:text-sm font-bold inline-flex items-center gap-2"
              >
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isKn ? 'ನಕ್ಷೆಯಲ್ಲಿ ನೋಡಿ' : 'View incident pin on map'}</span>
              </button>
            )}
          </div>

          <div className="p-3.5 sm:p-4">
            <p className="text-xs font-semibold text-[#64748b]">
              {isKn ? 'ವಿವರಣೆ' : 'Short description'}
            </p>
            <p className="text-sm text-[#14212e] mt-1 leading-relaxed">
              {report.description ||
                (isKn ? 'ಯಾವುದೇ ವಿವರಣೆ ಸೇರಿಸಿಲ್ಲ.' : 'No short description added.')}
            </p>
          </div>
        </div>

        {/* Private Photo & Recorded Video Clip Viewer (Resident-only view; never shown publicly on map) */}
        <section
          data-testid="my-report-media-section"
          className="rounded-2xl border border-[#d5dde7] bg-[#f8fafc] p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-[#0f2438]">
              {isKn ? 'ನಿಮ್ಮ ಫೋಟೋ ಮತ್ತು ವೀಡಿಯೊ' : 'Your attached photo & video'}
            </h3>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0d7a5f]">
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isKn
                  ? 'ನಿಮ್ಮ ವರದಿಗೆ ಮಾತ್ರ ಖಾಸಗಿ'
                  : 'Private to your report — hidden from public map'}
              </span>
            </span>
          </div>

          {!report.privatePhoto && !report.privateVideoClip ? (
            <p className="text-xs sm:text-sm text-[#475569]">
              {isKn
                ? 'ಈ ವರದಿಗೆ ಯಾವುದೇ ಫೋಟೋ ಅಥವಾ ವೀಡಿಯೊ ಲಗತ್ತಿಸಲಾಗಿಲ್ಲ.'
                : 'No photo or recorded video clip was attached to this report.'}
            </p>
          ) : (
            <div className="space-y-3">
              {report.privatePhoto && (
                <div
                  data-testid="my-report-photo-card"
                  className="bg-white rounded-xl border border-[#e2e8f0] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Camera className="w-4 h-4 text-[#0d7a5f] shrink-0" aria-hidden="true" />
                      <p className="text-xs sm:text-sm font-bold text-[#0f2438] truncate">
                        {report.privatePhoto.fileName}
                      </p>
                    </div>
                    <span className="text-xs text-[#64748b] tabular-nums shrink-0">
                      {formatFileSize(report.privatePhoto.sizeBytes)}
                    </span>
                  </div>

                  {photoMedia.loading ? (
                    <div className="h-44 rounded-lg bg-[#edf1f6] flex items-center justify-center text-xs text-[#475569]">
                      Loading saved photo from device…
                    </div>
                  ) : photoMedia.url ? (
                    <img
                      src={photoMedia.url}
                      alt={`Attached photo for ${report.reportCode}`}
                      data-testid="my-report-detail-photo"
                      className="w-full max-h-72 object-contain rounded-lg bg-[#0f2438]/5 border border-[#e2e8f0]"
                    />
                  ) : (
                    <p className="text-xs text-[#78350f] bg-[#fffbeb] border border-[#f59e0b]/40 rounded-lg px-3 py-2">
                      Photo metadata is saved on this device, but the local image file is no longer cached in browser storage.
                    </p>
                  )}
                </div>
              )}

              {report.privateVideoClip && (
                <div
                  data-testid="my-report-video-card"
                  className="bg-white rounded-xl border border-[#e2e8f0] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Video className="w-4 h-4 text-[#0d7a5f] shrink-0" aria-hidden="true" />
                      <p className="text-xs sm:text-sm font-bold text-[#0f2438] truncate">
                        {report.privateVideoClip.fileName}
                      </p>
                    </div>
                    <span className="text-xs text-[#64748b] tabular-nums shrink-0">
                      {formatFileSize(report.privateVideoClip.sizeBytes)}
                      {report.privateVideoClip.durationSeconds
                        ? ` · ${report.privateVideoClip.durationSeconds}s`
                        : ''}
                    </span>
                  </div>

                  {videoMedia.loading ? (
                    <div className="h-44 rounded-lg bg-[#edf1f6] flex items-center justify-center text-xs text-[#475569]">
                      Loading saved video clip from device…
                    </div>
                  ) : videoMedia.url ? (
                    <video
                      src={videoMedia.url}
                      controls
                      playsInline
                      data-testid="my-report-detail-video"
                      className="w-full max-h-72 rounded-lg bg-black"
                    />
                  ) : (
                    <p className="text-xs text-[#78350f] bg-[#fffbeb] border border-[#f59e0b]/40 rounded-lg px-3 py-2">
                      Recorded video clip metadata is saved on this device, but the local video blob is no longer cached in browser storage.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Draft Resume Action */}
        {report.status === 'draft' && (
          <button
            type="button"
            data-testid="resume-draft-btn"
            onClick={() => onResumeDraft(report)}
            className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-xs"
          >
            <FileEdit className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>
              {isKn ? 'ಕರಡು ವರದಿಯನ್ನು ಮುಂದುವರಿಸಿ' : 'Continue editing draft'}
            </span>
          </button>
        )}

        {/* Clearly Labeled Demo Status Preview Panel (no server connection pretended) */}
        <div className="rounded-xl border border-[#d5dde7] bg-[#f8fafc] p-3.5 space-y-2.5">
          <button
            type="button"
            onClick={() => setShowDemoStatusControls((prev) => !prev)}
            aria-expanded={showDemoStatusControls}
            className="w-full flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-[#0f2438]"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[#475569]" aria-hidden="true" />
              <span>
                {isKn
                  ? 'ಪ್ರದರ್ಶನ ಸ್ಥಿತಿ ಪರೀಕ್ಷೆ (ಸರ್ವರ್ ಇಲ್ಲ)'
                  : 'Demo status preview (practice only — no server)'}
              </span>
            </span>
            <span className="text-xs text-[#1d4ed8]">
              {showDemoStatusControls ? 'Hide' : 'Preview statuses'}
            </span>
          </button>

          {showDemoStatusControls && (
            <div className="space-y-2 pt-1">
              <p className="text-xs text-[#475569] leading-relaxed">
                Tap any status below to preview how ResQ displays each stage locally. This never
                sends your report to a server or marks it as Submitted.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {HAZARD_REPORT_STATUSES.map((statusOption) => {
                  const active = report.status === statusOption.id;
                  return (
                    <button
                      key={statusOption.id}
                      type="button"
                      data-testid={`demo-status-btn-${statusOption.id}`}
                      onClick={() => onChangeDemoStatus(report.id, statusOption.id)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                        active
                          ? 'bg-[#0f2438] text-white border-[#0f2438]'
                          : 'bg-white text-[#14212e] border-[#cbd5e1] hover:bg-[#edf1f6]'
                      }`}
                    >
                      {isKn ? statusOption.labelKn : statusOption.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Delete Local Copy (two-step inline confirmation, no browser confirm dialog) */}
        <div className="pt-2 border-t border-[#e2e8f0] flex items-center justify-between gap-3 flex-wrap">
          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#c81e1e] hover:bg-[#fef2f2] inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isKn ? 'ಸ್ಥಳೀಯ ನಕಲು ಅಳಿಸಿ' : 'Delete local demo report'}</span>
            </button>
          ) : (
            <div className="w-full rounded-xl bg-[#fef2f2] border border-[#fca5a5] p-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs sm:text-sm font-bold text-[#881313]">
                Remove {report.reportCode} from this device?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[40px] px-3.5 rounded-lg border border-[#cbd5e1] bg-white text-xs font-bold text-[#0f2438]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteReport(report)}
                  className="min-h-[40px] px-3.5 rounded-lg bg-[#c81e1e] text-white text-xs font-bold"
                >
                  Confirm delete
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
