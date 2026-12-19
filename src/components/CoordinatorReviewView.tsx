import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  FileCheck2,
  History,
  Lock,
  Map as MapIcon,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Video,
  XCircle,
} from 'lucide-react';
import type {
  AppLanguage,
  RoadIntersection,
  RoadSegment,
} from '../types/emergencyMap';
import type {
  CoordinatorReviewDecision,
  HazardReportStatus,
  PrivateReportMedia,
  ResidentHazardReport,
} from '../types/hazardReport';
import {
  DEFAULT_PROTOTYPE_REVIEWER_NAME,
  DEFAULT_PROTOTYPE_REVIEWER_ROLE,
  MAX_REVIEW_REASON_LENGTH,
  formatFileSize,
  getHazardCategoryOption,
  getHazardReportStatusMeta,
  validateCoordinatorReviewInput,
} from '../utils/hazardReportLogic';
import { loadLocalReportMediaBlob } from '../utils/localReportMediaStore';

type CoordinatorQueueFilter =
  | 'all'
  | 'needs_review'
  | 'verified'
  | 'not_confirmed'
  | 'duplicate'
  | 'resolved';

interface CoordinatorReviewViewProps {
  reports: ResidentHazardReport[];
  selectedReportId: string | null;
  intersections: RoadIntersection[];
  roads: RoadSegment[];
  language: AppLanguage;
  onSelectReport: (reportId: string) => void;
  onSubmitReviewDecision: (input: {
    reportId: string;
    decision: CoordinatorReviewDecision;
    reviewerName: string;
    reviewerRole: string;
    reason: string;
  }) => void;
  onViewReportOnEmergencyMap: (report: ResidentHazardReport) => void;
}

const REVIEWER_ROLES = [
  'Gram Panchayat Response Desk',
  'Taluk Disaster Response Desk',
  'Ward Field Coordinator',
];

function useCoordinatorMediaUrl(media: PrivateReportMedia | null): {
  url: string | null;
  isLoading: boolean;
} {
  const [url, setUrl] = useState<string | null>(media?.localPreviewUrl ?? null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    let createdObjectUrl: string | null = null;

    if (!media) {
      setUrl(null);
      setIsLoading(false);
      return;
    }

    if (media.localPreviewUrl && !media.localPreviewUrl.startsWith('blob:')) {
      setUrl(media.localPreviewUrl);
      setIsLoading(false);
      return;
    }

    if (media.localMediaKey) {
      setIsLoading(true);
      loadLocalReportMediaBlob(media.localMediaKey)
        .then((blob) => {
          if (!active) return;
          if (blob) {
            createdObjectUrl = URL.createObjectURL(blob);
            setUrl(createdObjectUrl);
          } else {
            setUrl(media.localPreviewUrl ?? null);
          }
        })
        .catch(() => {
          if (active) setUrl(media.localPreviewUrl ?? null);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    } else {
      setUrl(media.localPreviewUrl ?? null);
      setIsLoading(false);
    }

    return () => {
      active = false;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [media?.localMediaKey, media?.localPreviewUrl]);

  return { url, isLoading };
}

function getStatusVisualStyle(status: HazardReportStatus): {
  textClass: string;
  bgClass: string;
  borderClass: string;
  pinBgClass: string;
  pinBorderClass: string;
  pinTextClass: string;
  isDashed: boolean;
} {
  switch (status) {
    case 'verified':
      return {
        textClass: 'text-[#991b1b]',
        bgClass: 'bg-[#fef2f2]',
        borderClass: 'border-[#ef4444]/60',
        pinBgClass: 'bg-[#b91c1c]',
        pinBorderClass: 'border-white',
        pinTextClass: 'text-white',
        isDashed: false,
      };
    case 'resolved':
      return {
        textClass: 'text-[#14532d]',
        bgClass: 'bg-[#ecfdf3]',
        borderClass: 'border-[#86efac]',
        pinBgClass: 'bg-[#0d7a5f]',
        pinBorderClass: 'border-white',
        pinTextClass: 'text-white',
        isDashed: false,
      };
    case 'not_confirmed':
      return {
        textClass: 'text-[#475569]',
        bgClass: 'bg-[#f1f5f9]',
        borderClass: 'border-[#cbd5e1]',
        pinBgClass: 'bg-[#f1f5f9]',
        pinBorderClass: 'border-[#64748b]',
        pinTextClass: 'text-[#334155]',
        isDashed: true,
      };
    case 'duplicate':
      return {
        textClass: 'text-[#1e3a8a]',
        bgClass: 'bg-[#eff6ff]',
        borderClass: 'border-[#93c5fd]',
        pinBgClass: 'bg-[#eff6ff]',
        pinBorderClass: 'border-[#2563eb]',
        pinTextClass: 'text-[#1e3a8a]',
        isDashed: true,
      };
    case 'pending_review':
    case 'waiting_to_send':
    default:
      return {
        textClass: 'text-[#92400e]',
        bgClass: 'bg-[#fffbeb]',
        borderClass: 'border-[#f59e0b]/65',
        pinBgClass: 'bg-[#fffbeb]',
        pinBorderClass: 'border-[#b45309]',
        pinTextClass: 'text-[#78350f]',
        isDashed: true,
      };
  }
}

export function CoordinatorReviewView({
  reports,
  selectedReportId,
  intersections,
  roads,
  language,
  onSelectReport,
  onSubmitReviewDecision,
  onViewReportOnEmergencyMap,
}: CoordinatorReviewViewProps) {
  const isKn = language === 'kn';
  const [queueFilter, setQueueFilter] = useState<CoordinatorQueueFilter>('all');
  const [reviewerName, setReviewerName] = useState(DEFAULT_PROTOTYPE_REVIEWER_NAME);
  const [reviewerRole, setReviewerRole] = useState(DEFAULT_PROTOTYPE_REVIEWER_ROLE);
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [lastActionNotice, setLastActionNotice] = useState<string | null>(null);

  const counts = useMemo(() => {
    let needsReview = 0;
    let verified = 0;
    let notConfirmed = 0;
    let duplicate = 0;
    let resolved = 0;
    for (const r of reports) {
      if (r.status === 'pending_review' || r.status === 'waiting_to_send') {
        needsReview += 1;
      } else if (r.status === 'verified') {
        verified += 1;
      } else if (r.status === 'not_confirmed') {
        notConfirmed += 1;
      } else if (r.status === 'duplicate') {
        duplicate += 1;
      } else if (r.status === 'resolved') {
        resolved += 1;
      }
    }
    return {
      all: reports.length,
      needsReview,
      verified,
      notConfirmed,
      duplicate,
      resolved,
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      if (queueFilter === 'all') return true;
      if (queueFilter === 'needs_review') {
        return report.status === 'pending_review' || report.status === 'waiting_to_send';
      }
      return report.status === queueFilter;
    });
  }, [reports, queueFilter]);

  const selectedReport = useMemo(() => {
    if (selectedReportId) {
      const found = filteredReports.find((r) => r.id === selectedReportId);
      if (found) return found;
      const anyFound = reports.find((r) => r.id === selectedReportId);
      if (anyFound) return anyFound;
    }
    return filteredReports[0] ?? reports[0] ?? null;
  }, [filteredReports, reports, selectedReportId]);

  const photoMedia = useCoordinatorMediaUrl(selectedReport?.privatePhoto ?? null);
  const videoMedia = useCoordinatorMediaUrl(selectedReport?.privateVideoClip ?? null);

  const intersectionMap = useMemo(() => {
    const map = new Map<string, RoadIntersection>();
    for (const node of intersections) {
      map.set(node.id, node);
    }
    return map;
  }, [intersections]);

  useEffect(() => {
    setReason('');
    setValidationError(null);
  }, [selectedReport?.id]);

  const handleDecisionClick = (decision: CoordinatorReviewDecision) => {
    if (!selectedReport) return;
    const errors = validateCoordinatorReviewInput({ reviewerName, reason });
    if (errors.reviewerName || errors.reason) {
      setValidationError(errors.reviewerName ?? errors.reason ?? 'Check review fields.');
      return;
    }
    setValidationError(null);
    onSubmitReviewDecision({
      reportId: selectedReport.id,
      decision,
      reviewerName: reviewerName.trim(),
      reviewerRole: reviewerRole.trim() || DEFAULT_PROTOTYPE_REVIEWER_ROLE,
      reason: reason.trim(),
    });
    const meta = getHazardReportStatusMeta(decision);
    setLastActionNotice(
      `${selectedReport.reportCode} marked ${meta.labelEn} by ${reviewerName.trim()}. Map marker and report status updated locally (no public alerts, SMS, or emergency requests sent).`
    );
    setReason('');
  };

  return (
    <section
      data-testid="coordinator-review-view"
      aria-label="Coordinator Report Review Prototype"
      className="flex-1 min-h-0 overflow-y-auto bg-[#f4f6f9] pb-20 lg:pb-6"
    >
      <div className="max-w-[1400px] mx-auto p-3.5 sm:p-5 lg:p-6 space-y-4">
        {/* Mandatory Honest Prototype Banner — NO hard-coded passwords, NO fake auth security claims */}
        <div
          role="status"
          data-testid="coordinator-prototype-banner"
          className="rounded-2xl bg-[#0f2438] text-white p-4 sm:p-5 border border-[#1b3652] space-y-2.5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 max-w-3xl">
              <div className="flex items-center gap-2 text-xs font-bold text-[#fde68a]">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isKn
                    ? 'ಮಾದರಿ (ಪ್ರೋಟೋಟೈಪ್) ಸಮನ್ವಯಕಾರರ ಪರಿಶೀಲನಾ ಪರದೆ — ಸಿಬ್ಬಂದಿ ಲಾಗಿನ್ ಅಥವಾ ಸರ್ವರ್ ಇಲ್ಲ'
                    : 'PROTOTYPE STAFF SCREEN · NO REAL SIGN-IN OR SERVER CONNECTED'}
                </span>
              </div>
              <h2
                className="text-lg sm:text-2xl font-bold tracking-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {isKn
                  ? 'ಪಂಚಾಯತ್ ಮತ್ತು ವಿಪತ್ತು ನಿರ್ವಹಣಾ ವರದಿ ಪರಿಶೀಲನೆ'
                  : 'Coordinator Hazard Report Review'}
              </h2>
              <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                {isKn
                  ? 'ಇದು ಪ್ರದರ್ಶನಕ್ಕಾಗಿ ಮಾತ್ರ ಇರುವ ಮಾದರಿ ಪರದೆಯಾಗಿದೆ. ನಿಜವಾದ ನಿಯೋಜನೆಗೆ ಇದು ಸುರಕ್ಷಿತವಲ್ಲ; ಅಧಿಕೃತ ಸರ್ವರ್ ದೃಢೀಕರಣ ಅಗತ್ಯವಿದೆ.'
                  : 'For authorized Panchayat or disaster-response workflow demonstration only. This prototype has no password gate, staff authentication, or backend server and is not secure for real deployments.'}
              </p>
            </div>

            <div className="rounded-xl bg-white/10 border border-white/15 px-3.5 py-2.5 text-xs text-[#e2e8f0] max-w-sm">
              <p className="font-bold text-[#fde68a] mb-0.5">
                No automatic public alerts
              </p>
              <p className="leading-snug">
                Marking a report Verified updates its status and map marker locally only. It never
                sends public alerts, SMS, cell broadcasts, or emergency-service requests.
              </p>
            </div>
          </div>
        </div>

        {/* Queue Filter Strip */}
        <div className="bg-white rounded-2xl border border-[#d5dde7] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filter incoming reports for review"
            className="flex flex-wrap items-center gap-1.5"
          >
            {(
              [
                { id: 'all', label: `All incoming (${counts.all})` },
                { id: 'needs_review', label: `Needs review (${counts.needsReview})` },
                { id: 'verified', label: `Verified (${counts.verified})` },
                { id: 'not_confirmed', label: `Not confirmed (${counts.notConfirmed})` },
                { id: 'duplicate', label: `Duplicate (${counts.duplicate})` },
                { id: 'resolved', label: `Resolved (${counts.resolved})` },
              ] as const
            ).map((tab) => {
              const active = queueFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  data-testid={`coordinator-filter-${tab.id}`}
                  onClick={() => setQueueFilter(tab.id)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap transition-colors tabular-nums ${
                    active
                      ? 'bg-[#0f2438] text-white border-[#0f2438]'
                      : 'bg-white text-[#475569] border-[#d5dde7] hover:bg-[#edf1f6]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="text-xs text-[#475569] font-medium tabular-nums">
            Unverified pins remain dashed amber · Verified hazards switch to solid crimson on map
          </div>
        </div>

        {/* Main 2-Column Workspace: Left Incoming Queue List | Right Interactive Map + Review Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Column: Incoming Reports List */}
          <div className="lg:col-span-4 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-[#0f2438]">
                Incoming reports ({filteredReports.length})
              </h3>
              <span className="text-xs text-[#475569]">Newest first</span>
            </div>

            {filteredReports.length === 0 ? (
              <div
                data-testid="coordinator-empty-queue"
                className="bg-white rounded-2xl border border-[#d5dde7] p-6 text-center space-y-2"
              >
                <p className="text-sm font-bold text-[#0f2438]">
                  No reports match this status filter
                </p>
                <p className="text-xs text-[#475569]">
                  Switch back to All incoming or submit a new hazard report to review it here.
                </p>
              </div>
            ) : (
              <ul
                aria-label="Incoming hazard reports list"
                className="space-y-2.5"
              >
                {filteredReports.map((report) => {
                  const isSelected = selectedReport?.id === report.id;
                  const cat = getHazardCategoryOption(report.category);
                  const statusMeta = getHazardReportStatusMeta(report.status);
                  const style = getStatusVisualStyle(report.status);
                  return (
                    <li key={report.id}>
                      <button
                        type="button"
                        data-testid={`coordinator-report-row-${report.reportCode}`}
                        aria-current={isSelected ? 'true' : undefined}
                        onClick={() => onSelectReport(report.id)}
                        className={`w-full text-left rounded-2xl border p-3.5 transition-colors space-y-2 ${
                          isSelected
                            ? 'bg-white border-[#0f2438] ring-2 ring-[#0f2438]/15 shadow-xs'
                            : 'bg-white border-[#d5dde7] hover:bg-[#f8fafc]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono font-bold text-[#0f2438] tabular-nums">
                            {report.reportCode}
                          </span>
                          <span
                            className={`font-bold ${style.textClass}`}
                          >
                            {report.status === 'verified'
                              ? 'Verified'
                              : report.status === 'pending_review' ||
                                  report.status === 'waiting_to_send'
                                ? `Unverified · ${statusMeta.labelEn}`
                                : statusMeta.labelEn}
                          </span>
                        </div>

                        <p className="text-sm font-bold text-[#0f2438] leading-snug">
                          {isKn ? cat.labelKn : cat.labelEn}
                        </p>

                        <p className="text-xs text-[#475569] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#64748b]" aria-hidden="true" />
                          <span className="truncate">{report.incidentLocationLabel}</span>
                        </p>

                        {report.description && (
                          <p className="text-xs text-[#334155] line-clamp-2 leading-relaxed">
                            {report.description}
                          </p>
                        )}

                        <div className="pt-1.5 border-t border-[#edf1f6] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569] tabular-nums">
                          <span>
                            {report.createdDateLabel} · {report.createdAtLabel}
                          </span>
                          <span className="flex items-center gap-2 font-semibold">
                            {report.privatePhoto && (
                              <span className="text-[#0d7a5f] inline-flex items-center gap-1">
                                <Camera className="w-3 h-3" aria-hidden="true" />
                                Photo
                              </span>
                            )}
                            {report.privateVideoClip && (
                              <span className="text-[#1d4ed8] inline-flex items-center gap-1">
                                <Video className="w-3 h-3" aria-hidden="true" />
                                Video
                              </span>
                            )}
                            {report.sourceKind === 'sample_incoming_demo' && (
                              <span className="text-[#64748b]">Sample</span>
                            )}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Right Column: Interactive Coordinator Incident Map + Selected Report Review Panel */}
          <div className="lg:col-span-8 space-y-4">
            {/* Interactive Coordinator Incoming Reports Map */}
            <div
              data-testid="coordinator-review-map"
              className="bg-white rounded-2xl border border-[#d5dde7] overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapIcon className="w-4 h-4 text-[#0f2438]" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-[#0f2438]">
                    Incoming reports map ({filteredReports.length} pinned)
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#78350f]">
                    <span className="w-3 h-3 rounded-sm border-2 border-dashed border-[#b45309] bg-[#fffbeb]" />
                    Unverified
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#991b1b]">
                    <span className="w-3 h-3 rounded-sm bg-[#b91c1c]" />
                    Verified
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#14532d]">
                    <span className="w-3 h-3 rounded-sm bg-[#0d7a5f]" />
                    Resolved
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#475569]">
                    <span className="w-3 h-3 rounded-sm border border-dashed border-[#64748b] bg-[#f1f5f9]" />
                    Not confirmed / Duplicate
                  </span>
                </div>
              </div>

              <div className="relative h-[270px] sm:h-[310px] bg-[#edf2f7] overflow-hidden">
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-label="Coordinator incoming hazard reports map"
                  className="absolute inset-0 w-full h-full"
                >
                  <rect x="0" y="0" width="100" height="100" fill="#eef3f8" />
                  {/* Subtle terrain bands */}
                  <path
                    d="M0 16 Q32 10 64 18 T100 14 L100 0 L0 0 Z"
                    fill="#dce8df"
                    opacity="0.7"
                  />
                  <path
                    d="M55 76 Q74 72 100 84 L100 100 L48 100 Z"
                    fill="#d7e6f5"
                    opacity="0.75"
                  />

                  {/* Neighborhood road segments */}
                  {roads.map((road) => {
                    const from = intersectionMap.get(road.fromNodeId);
                    const to = intersectionMap.get(road.toNodeId);
                    if (!from || !to) return null;
                    return (
                      <line
                        key={road.id}
                        x1={from.location.x}
                        y1={from.location.y}
                        x2={to.location.x}
                        y2={to.location.y}
                        stroke={road.isArterial ? '#cbd5e1' : '#dbe3ec'}
                        strokeWidth={road.isArterial ? 2.2 : 1.3}
                        strokeLinecap="round"
                      />
                    );
                  })}

                  {/* Road intersection reference dots */}
                  {intersections.map((node) => (
                    <circle
                      key={node.id}
                      cx={node.location.x}
                      cy={node.location.y}
                      r="0.9"
                      fill="#94a3b8"
                    />
                  ))}
                </svg>

                {/* Interactive Incoming Report Pins */}
                {filteredReports.map((report) => {
                  if (!report.incidentLocation) return null;
                  const isSelected = selectedReport?.id === report.id;
                  const style = getStatusVisualStyle(report.status);
                  const leftPct = Math.max(10, Math.min(88, report.incidentLocation.x));
                  const topPct = Math.max(14, Math.min(86, report.incidentLocation.y));
                  const statusShort =
                    report.status === 'verified'
                      ? 'Verified'
                      : report.status === 'resolved'
                        ? 'Resolved'
                        : report.status === 'not_confirmed'
                          ? 'Not confirmed'
                          : report.status === 'duplicate'
                            ? 'Duplicate'
                            : 'Unverified';
                  return (
                    <button
                      key={report.id}
                      type="button"
                      data-testid={`coordinator-map-pin-${report.reportCode}`}
                      aria-label={`Select incoming report ${report.reportCode}, ${statusShort}, ${report.incidentLocationLabel}`}
                      aria-pressed={isSelected}
                      onClick={() => onSelectReport(report.id)}
                      style={{
                        left: `${leftPct}%`,
                        top: `${topPct}%`,
                        transform: 'translate(-50%, -50%)',
                      }}
                      className={`absolute min-h-[38px] px-2.5 py-1 rounded-xl border-2 shadow-sm flex items-center gap-1.5 text-left transition-transform ${
                        style.pinBgClass
                      } ${style.pinBorderClass} ${style.pinTextClass} ${
                        style.isDashed ? 'border-dashed' : 'border-solid'
                      } ${
                        isSelected
                          ? 'z-30 scale-105 ring-4 ring-[#0f2438]/25 shadow-md'
                          : 'z-10 hover:scale-105'
                      }`}
                    >
                      {report.status === 'verified' ? (
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : report.status === 'resolved' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : report.status === 'not_confirmed' ? (
                        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : report.status === 'duplicate' ? (
                        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-[11px] font-bold whitespace-nowrap tabular-nums">
                        {statusShort} · {report.reportCode.replace('RESQ-RPT-', '#')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Report Review Detail + Reviewer Actions + Audit Trail */}
            {selectedReport && (
              <article
                data-testid="coordinator-report-inspector"
                className="bg-white rounded-2xl border border-[#d5dde7] overflow-hidden"
              >
                {(() => {
                  const cat = getHazardCategoryOption(selectedReport.category);
                  const statusMeta = getHazardReportStatusMeta(selectedReport.status);
                  const style = getStatusVisualStyle(selectedReport.status);
                  const canShowOnEmergencyMap =
                    selectedReport.status !== 'not_confirmed' &&
                    selectedReport.status !== 'duplicate' &&
                    selectedReport.status !== 'draft' &&
                    Boolean(selectedReport.incidentLocation);

                  return (
                    <>
                      {/* Header */}
                      <div className="px-4 sm:px-6 py-4 bg-[#f8fafc] border-b border-[#e2e8f0] flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569] tabular-nums">
                            <span
                              data-testid="coordinator-selected-code"
                              className="font-mono font-bold text-[#0f2438]"
                            >
                              {selectedReport.reportCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              Reported {selectedReport.createdDateLabel} at{' '}
                              {selectedReport.createdAtLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className={`font-bold ${style.textClass}`}>
                              {selectedReport.status === 'verified'
                                ? 'Verified'
                                : selectedReport.status === 'pending_review' ||
                                    selectedReport.status === 'waiting_to_send'
                                  ? `Unverified (${statusMeta.labelEn})`
                                  : statusMeta.labelEn}
                            </span>
                          </div>
                          <h3
                            className="text-lg font-bold text-[#0f2438] leading-snug"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {isKn ? cat.labelKn : cat.labelEn}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#475569] flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-[#b45309] shrink-0" aria-hidden="true" />
                            <span>{selectedReport.incidentLocationLabel}</span>
                            {selectedReport.incidentLocation && (
                              <span className="font-mono text-xs text-[#64748b] tabular-nums">
                                ({selectedReport.incidentLocation.lat.toFixed(4)},{' '}
                                {selectedReport.incidentLocation.lng.toFixed(4)})
                              </span>
                            )}
                          </p>
                        </div>

                        {canShowOnEmergencyMap && (
                          <button
                            type="button"
                            data-testid="coordinator-view-on-emergency-map-btn"
                            onClick={() => onViewReportOnEmergencyMap(selectedReport)}
                            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#edf1f6] text-[#0f2438] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                          >
                            <MapIcon className="w-4 h-4 text-[#0d7a5f]" aria-hidden="true" />
                            <span>View marker on Emergency Map</span>
                          </button>
                        )}
                      </div>

                      <div className="p-4 sm:p-6 space-y-5">
                        {/* Resident Description & Attached Private Media */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <p className="text-xs font-bold text-[#475569]">
                              Resident description
                            </p>
                            <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3.5 text-sm text-[#14212e] leading-relaxed min-h-[84px]">
                              {selectedReport.description
                                ? selectedReport.description
                                : 'No written description added by the resident.'}
                            </div>
                          </div>

                          <div
                            data-testid="coordinator-attached-media"
                            className="space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-[#475569]">
                                Attached report media
                              </p>
                              <span className="text-[11px] text-[#0d7a5f] font-semibold inline-flex items-center gap-1">
                                <Lock className="w-3 h-3" aria-hidden="true" />
                                Private — hidden from public map
                              </span>
                            </div>

                            {!selectedReport.privatePhoto && !selectedReport.privateVideoClip ? (
                              <div className="rounded-xl bg-[#f8fafc] border border-dashed border-[#cbd5e1] p-3.5 text-xs text-[#64748b] min-h-[84px] flex items-center">
                                No photo or recorded video clip attached to this report.
                              </div>
                            ) : (
                              <div className="space-y-2.5">
                                {selectedReport.privatePhoto && (
                                  <div className="rounded-xl border border-[#d5dde7] bg-[#f8fafc] p-2.5 space-y-2">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      <span className="font-bold text-[#0f2438] truncate">
                                        Photo · {selectedReport.privatePhoto.fileName}
                                      </span>
                                      <span className="text-[#475569] tabular-nums shrink-0">
                                        {formatFileSize(selectedReport.privatePhoto.sizeBytes)}
                                      </span>
                                    </div>
                                    {photoMedia.isLoading ? (
                                      <p className="text-xs text-[#475569] py-2">
                                        Loading attached photo…
                                      </p>
                                    ) : photoMedia.url ? (
                                      <img
                                        src={photoMedia.url}
                                        alt={`Attached hazard photo for ${selectedReport.reportCode}`}
                                        data-testid="coordinator-detail-photo"
                                        className="w-full max-h-56 object-contain rounded-lg bg-[#0f2438]/5 border border-[#e2e8f0]"
                                      />
                                    ) : (
                                      <p className="text-xs text-[#78350f] bg-[#fffbeb] rounded-lg px-2.5 py-2">
                                        Photo metadata saved, but local image blob is unavailable on this browser.
                                      </p>
                                    )}
                                  </div>
                                )}

                                {selectedReport.privateVideoClip && (
                                  <div className="rounded-xl border border-[#d5dde7] bg-[#f8fafc] p-2.5 space-y-2">
                                    <div className="flex items-center justify-between gap-2 text-xs">
                                      <span className="font-bold text-[#0f2438] truncate">
                                        Video clip · {selectedReport.privateVideoClip.fileName}
                                      </span>
                                      <span className="text-[#475569] tabular-nums shrink-0">
                                        {formatFileSize(selectedReport.privateVideoClip.sizeBytes)}
                                        {typeof selectedReport.privateVideoClip.durationSeconds ===
                                        'number'
                                          ? ` · ${selectedReport.privateVideoClip.durationSeconds}s`
                                          : ''}
                                      </span>
                                    </div>
                                    {videoMedia.isLoading ? (
                                      <p className="text-xs text-[#475569] py-2">
                                        Loading recorded video clip…
                                      </p>
                                    ) : videoMedia.url ? (
                                      <video
                                        src={videoMedia.url}
                                        controls
                                        playsInline
                                        data-testid="coordinator-detail-video"
                                        className="w-full max-h-56 rounded-lg bg-black border border-[#e2e8f0]"
                                      />
                                    ) : (
                                      <p className="text-xs text-[#78350f] bg-[#fffbeb] rounded-lg px-2.5 py-2">
                                        Video clip metadata saved, but local video blob is unavailable.
                                      </p>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Reviewer Decision Controls */}
                        <div className="rounded-2xl border border-[#cbd5e1] bg-[#f8fafc] p-4 space-y-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <UserCheck className="w-4 h-4 text-[#0f2438]" aria-hidden="true" />
                              <h4 className="text-sm font-bold text-[#0f2438]">
                                Record review decision (traceable audit)
                              </h4>
                            </div>
                            <span className="text-xs text-[#475569]">
                              Prototype local state · No password required
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label
                                htmlFor="coordinator-reviewer-name"
                                className="block text-xs font-bold text-[#334155] mb-1"
                              >
                                Reviewer name (recorded for traceability) *
                              </label>
                              <input
                                id="coordinator-reviewer-name"
                                data-testid="coordinator-reviewer-name-input"
                                type="text"
                                value={reviewerName}
                                onChange={(e) => {
                                  setReviewerName(e.target.value);
                                  if (validationError) setValidationError(null);
                                }}
                                placeholder="e.g., Meera Rao"
                                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm text-[#0f2438] focus:outline-2 focus:outline-[#0f2438]"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor="coordinator-reviewer-role"
                                className="block text-xs font-bold text-[#334155] mb-1"
                              >
                                Office / response desk
                              </label>
                              <select
                                id="coordinator-reviewer-role"
                                data-testid="coordinator-reviewer-role-select"
                                value={reviewerRole}
                                onChange={(e) => setReviewerRole(e.target.value)}
                                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm text-[#0f2438] focus:outline-2 focus:outline-[#0f2438]"
                              >
                                {REVIEWER_ROLES.map((role) => (
                                  <option key={role} value={role}>
                                    {role}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label
                                htmlFor="coordinator-review-reason"
                                className="text-xs font-bold text-[#334155]"
                              >
                                Optional reason / verification note
                              </label>
                              <span className="text-[11px] text-[#64748b] tabular-nums">
                                {reason.length}/{MAX_REVIEW_REASON_LENGTH}
                              </span>
                            </div>
                            <textarea
                              id="coordinator-review-reason"
                              data-testid="coordinator-review-reason-input"
                              rows={2}
                              maxLength={MAX_REVIEW_REASON_LENGTH}
                              value={reason}
                              onChange={(e) => setReason(e.target.value)}
                              placeholder="Optional: e.g., Confirmed by ward volunteer on site, or Duplicate of RESQ-RPT-1042"
                              className="w-full px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm text-[#0f2438] focus:outline-2 focus:outline-[#0f2438]"
                            />
                          </div>

                          {validationError && (
                            <p
                              role="alert"
                              className="text-xs font-bold text-[#c81e1e] bg-[#fef2f2] border border-[#fca5a5] rounded-xl px-3 py-2"
                            >
                              {validationError}
                            </p>
                          )}

                          {/* 4 Clear Coordinator Actions */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            <button
                              type="button"
                              data-testid="review-action-verified"
                              onClick={() => handleDecisionClick('verified')}
                              className="min-h-[48px] px-3 py-2 rounded-xl bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                            >
                              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Mark Verified</span>
                            </button>

                            <button
                              type="button"
                              data-testid="review-action-not_confirmed"
                              onClick={() => handleDecisionClick('not_confirmed')}
                              className="min-h-[48px] px-3 py-2 rounded-xl border border-[#94a3b8] bg-white hover:bg-[#edf1f6] text-[#1e293b] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <XCircle className="w-4 h-4 shrink-0 text-[#475569]" aria-hidden="true" />
                              <span>Not confirmed</span>
                            </button>

                            <button
                              type="button"
                              data-testid="review-action-duplicate"
                              onClick={() => handleDecisionClick('duplicate')}
                              className="min-h-[48px] px-3 py-2 rounded-xl border border-[#93c5fd] bg-[#eff6ff] hover:bg-[#dbeafe] text-[#1e3a8a] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Copy className="w-4 h-4 shrink-0 text-[#1d4ed8]" aria-hidden="true" />
                              <span>Duplicate</span>
                            </button>

                            <button
                              type="button"
                              data-testid="review-action-resolved"
                              onClick={() => handleDecisionClick('resolved')}
                              className="min-h-[48px] px-3 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                            >
                              <FileCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Resolved</span>
                            </button>
                          </div>

                          <p className="text-xs text-[#475569] flex items-start gap-1.5 leading-snug">
                            <AlertTriangle
                              className="w-3.5 h-3.5 text-[#b45309] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>
                              Updating status changes the report &amp; Emergency Map marker locally
                              only. It does <strong>not</strong> automatically send public alerts,
                              SMS, cell broadcasts, or emergency-service requests.
                            </span>
                          </p>

                          {lastActionNotice && (
                            <div
                              role="status"
                              data-testid="coordinator-action-confirmation"
                              className="rounded-xl bg-[#ecfdf3] border border-[#86efac] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#14532d]"
                            >
                              {lastActionNotice}
                            </div>
                          )}
                        </div>

                        {/* Traceable Review History (Audit Trail) */}
                        <div
                          data-testid="coordinator-audit-trail"
                          className="space-y-2.5 pt-2 border-t border-[#e2e8f0]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs sm:text-sm font-bold text-[#0f2438] flex items-center gap-1.5">
                              <History className="w-4 h-4 text-[#475569]" aria-hidden="true" />
                              <span>
                                Review audit trail ({selectedReport.reviewHistory.length})
                              </span>
                            </h4>
                            <span className="text-xs text-[#64748b]">
                              Stored locally on this device
                            </span>
                          </div>

                          {selectedReport.reviewHistory.length === 0 ? (
                            <p className="text-xs text-[#64748b] bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3.5 py-3">
                              Not reviewed yet. Use one of the actions above to record a traceable
                              status change with reviewer name and timestamp.
                            </p>
                          ) : (
                            <ol className="space-y-2">
                              {selectedReport.reviewHistory.map((entry) => {
                                const prevMeta = getHazardReportStatusMeta(entry.previousStatus);
                                const nextMeta = getHazardReportStatusMeta(entry.newStatus);
                                return (
                                  <li
                                    key={entry.id}
                                    data-testid="audit-trail-entry"
                                    className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5 text-xs space-y-1"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="font-bold text-[#0f2438]">
                                        {prevMeta.labelEn} → {nextMeta.labelEn}
                                      </span>
                                      <span className="text-[#475569] tabular-nums">
                                        {entry.reviewedDateLabel} · {entry.reviewedAtLabel}
                                      </span>
                                    </div>
                                    <p className="text-[#334155]">
                                      Reviewed by <strong>{entry.reviewerName}</strong> (
                                      {entry.reviewerRole})
                                    </p>
                                    {entry.reason ? (
                                      <p className="text-[#475569]">
                                        Reason: {entry.reason}
                                      </p>
                                    ) : (
                                      <p className="text-[#64748b]">No optional reason entered.</p>
                                    )}
                                  </li>
                                );
                              })}
                            </ol>
                          )}
                        </div>
                      </div>
                    </>
                  );
                })()}
              </article>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
