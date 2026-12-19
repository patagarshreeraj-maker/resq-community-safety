import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Construction,
  HelpCircle,
  Home,
  LocateFixed,
  Lock,
  MapPin,
  Mountain,
  ShieldAlert,
  Square,
  Trash2,
  Video,
  Waves,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import type { AppLanguage, RoadIntersection } from '../types/emergencyMap';
import type {
  HazardReportCategoryId,
  HazardReportDraft,
  HazardReportValidationErrors,
  ResidentHazardReport,
} from '../types/hazardReport';
import {
  HAZARD_REPORT_CATEGORIES,
  MAX_REPORT_DESCRIPTION_LENGTH,
  MAX_VIDEO_DURATION_SECONDS,
  formatFileSize,
  getHazardCategoryOption,
  getHazardReportStatusMeta,
  hasValidationErrors,
  validateHazardReportDraft,
  validatePhotoFileMeta,
  validateVideoClipMeta,
} from '../utils/hazardReportLogic';
import {
  createLocalMediaKey,
  saveLocalReportMediaBlob,
} from '../utils/localReportMediaStore';

export type ReportHazardModalStep = 'form' | 'review' | 'confirmed';

interface ReportHazardModalProps {
  isOpen: boolean;
  step: ReportHazardModalStep;
  language: AppLanguage;
  draft: HazardReportDraft;
  savedReport: ResidentHazardReport | null;
  manualLandmarks: RoadIntersection[];
  gpsRequesting: boolean;
  gpsFeedbackMessage: string | null;
  onChangeDraft: (updater: (prev: HazardReportDraft) => HazardReportDraft) => void;
  onChangeStep: (step: ReportHazardModalStep) => void;
  onPickLocationOnMap: () => void;
  onRequestMyLocationForIncident: () => void;
  onSelectManualLandmark: (intersection: RoadIntersection) => void;
  onSaveDraft?: () => void;
  onSubmitReport: () => void;
  onViewSavedPinOnMap: (report: ResidentHazardReport) => void;
  onOpenInMyReports?: (report: ResidentHazardReport) => void;
  onStartAnotherReport: () => void;
  onClose: () => void;
}

function CategoryIcon({ id, active }: { id: HazardReportCategoryId; active: boolean }) {
  const cls = `w-5 h-5 shrink-0 ${active ? 'text-[#0f2438]' : 'text-[#475569]'}`;
  switch (id) {
    case 'flooding_rising_water':
      return <Waves className={cls} aria-hidden="true" />;
    case 'blocked_damaged_road_bridge':
      return <Construction className={cls} aria-hidden="true" />;
    case 'landslide_debris':
      return <Mountain className={cls} aria-hidden="true" />;
    case 'earthquake_damage':
      return <Building2 className={cls} aria-hidden="true" />;
    case 'shelter_full_supplies_unavailable':
      return <Home className={cls} aria-hidden="true" />;
    default:
      return <HelpCircle className={cls} aria-hidden="true" />;
  }
}

export function ReportHazardModal({
  isOpen,
  step,
  language,
  draft,
  savedReport,
  manualLandmarks,
  gpsRequesting,
  gpsFeedbackMessage,
  onChangeDraft,
  onChangeStep,
  onPickLocationOnMap,
  onRequestMyLocationForIncident,
  onSelectManualLandmark,
  onSaveDraft,
  onSubmitReport,
  onViewSavedPinOnMap,
  onOpenInMyReports,
  onStartAnotherReport,
  onClose,
}: ReportHazardModalProps) {
  const isKn = language === 'kn';
  const [errors, setErrors] = useState<HazardReportValidationErrors>({});
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [showLandmarkList, setShowLandmarkList] = useState(false);

  // In-browser short video clip recorder (max 30 seconds — recorded clip only, NOT live streaming)
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordDurationRef = useRef<number>(0);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);

  const stopRecordingHardware = () => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setIsRecordingClip(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopRecordingHardware();
      setErrors({});
      setPhotoError(null);
      setVideoError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      stopRecordingHardware();
    };
  }, []);

  if (!isOpen) return null;

  const handlePhotoSelected = (event: ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validationErr = validatePhotoFileMeta({
      name: file.name,
      type: file.type,
      sizeBytes: file.size,
    });
    if (validationErr) {
      setPhotoError(validationErr);
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const localMediaKey = createLocalMediaKey('photo');
    void saveLocalReportMediaBlob(localMediaKey, file);
    onChangeDraft((prev) => {
      if (prev.privatePhoto?.localPreviewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.privatePhoto.localPreviewUrl);
      }
      return {
        ...prev,
        privatePhoto: {
          kind: 'photo',
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
          localMediaKey,
          localPreviewUrl: previewUrl,
          isPrivateToReport: true,
        },
      };
    });
    setErrors((prev) => ({ ...prev, photo: undefined }));
  };

  const handleVideoFileSelected = (event: ChangeEvent<HTMLInputElement>) => {
    setVideoError(null);
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const basicErr = validateVideoClipMeta({
      name: file.name,
      type: file.type,
      sizeBytes: file.size,
    });
    if (basicErr) {
      setVideoError(basicErr);
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const probeVideo = document.createElement('video');
    probeVideo.preload = 'metadata';

    const finalizeVideo = (durationSeconds?: number) => {
      const durationErr = validateVideoClipMeta({
        name: file.name,
        type: file.type,
        sizeBytes: file.size,
        durationSeconds,
      });
      if (durationErr) {
        URL.revokeObjectURL(previewUrl);
        setVideoError(durationErr);
        return;
      }

      const localMediaKey = createLocalMediaKey('video');
      void saveLocalReportMediaBlob(localMediaKey, file);

      onChangeDraft((prev) => {
        if (prev.privateVideoClip?.localPreviewUrl?.startsWith('blob:')) {
          URL.revokeObjectURL(prev.privateVideoClip.localPreviewUrl);
        }
        return {
          ...prev,
          privateVideoClip: {
            kind: 'video',
            fileName: file.name,
            mimeType: file.type,
            sizeBytes: file.size,
            durationSeconds:
              typeof durationSeconds === 'number' && Number.isFinite(durationSeconds)
                ? Math.round(durationSeconds)
                : undefined,
            localMediaKey,
            localPreviewUrl: previewUrl,
            isPrivateToReport: true,
          },
        };
      });
      setErrors((prev) => ({ ...prev, video: undefined }));
    };

    probeVideo.onloadedmetadata = () => {
      finalizeVideo(probeVideo.duration);
    };
    probeVideo.onerror = () => {
      // Allow attachment if browser codec metadata probe is unavailable in headless/desktop environments
      finalizeVideo(undefined);
    };
    probeVideo.src = previewUrl;
  };

  const handleStartClipRecording = async () => {
    setVideoError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVideoError(
        'Camera clip recording is not available in this browser. Use "Attach video clip" to select a short recorded clip instead.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: true,
      });
      mediaStreamRef.current = stream;
      recordedChunksRef.current = [];
      recordDurationRef.current = 0;
      setRecordingSeconds(0);

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'video/webm';
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        const recordedSecs = Math.max(1, recordDurationRef.current);
        stopRecordingHardware();

        const err = validateVideoClipMeta({
          name: `recorded-clip-${Date.now()}.webm`,
          type: mimeType,
          sizeBytes: blob.size,
          durationSeconds: recordedSecs,
        });
        if (err) {
          setVideoError(err);
          return;
        }

        const url = URL.createObjectURL(blob);
        const localMediaKey = createLocalMediaKey('video');
        void saveLocalReportMediaBlob(localMediaKey, blob);
        onChangeDraft((prev) => {
          if (prev.privateVideoClip?.localPreviewUrl?.startsWith('blob:')) {
            URL.revokeObjectURL(prev.privateVideoClip.localPreviewUrl);
          }
          return {
            ...prev,
            privateVideoClip: {
              kind: 'video',
              fileName: `hazard-clip-${recordedSecs}s.webm`,
              mimeType,
              sizeBytes: blob.size,
              durationSeconds: recordedSecs,
              localMediaKey,
              localPreviewUrl: url,
              isPrivateToReport: true,
            },
          };
        });
      };

      recorder.start();
      setIsRecordingClip(true);

      recordTimerRef.current = window.setInterval(() => {
        recordDurationRef.current += 1;
        setRecordingSeconds(recordDurationRef.current);
        if (recordDurationRef.current >= MAX_VIDEO_DURATION_SECONDS) {
          if (mediaRecorderRef.current?.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        }
      }, 1000);
    } catch {
      stopRecordingHardware();
      setVideoError(
        'Camera permission was denied or no camera is connected. You can still attach a recorded clip file or submit without video.'
      );
    }
  };

  const handleStopClipRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    } else {
      stopRecordingHardware();
    }
  };

  const handleRemovePhoto = () => {
    onChangeDraft((prev) => {
      if (prev.privatePhoto?.localPreviewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.privatePhoto.localPreviewUrl);
      }
      return { ...prev, privatePhoto: null };
    });
    setPhotoError(null);
  };

  const handleRemoveVideo = () => {
    onChangeDraft((prev) => {
      if (prev.privateVideoClip?.localPreviewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(prev.privateVideoClip.localPreviewUrl);
      }
      return { ...prev, privateVideoClip: null };
    });
    setVideoError(null);
  };

  const handleContinueToReview = () => {
    const nextErrors = validateHazardReportDraft(draft);
    setErrors(nextErrors);
    if (hasValidationErrors(nextErrors)) {
      return;
    }
    onChangeStep('review');
  };

  const selectedCategoryOption = draft.category
    ? getHazardCategoryOption(draft.category)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0f2438]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-hazard-title"
        className="bg-white w-full sm:max-w-2xl max-h-[92dvh] rounded-t-3xl sm:rounded-2xl border border-[#cbd5e1] shadow-2xl flex flex-col overflow-hidden text-[#14212e]"
      >
        {/* Top Header */}
        <div className="px-4 sm:px-6 py-4 bg-[#0f2438] text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#fde68a]">
              {isKn
                ? 'ಪ್ರದರ್ಶನ ವರದಿ — ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗುತ್ತದೆ'
                : 'DEMO REPORT — saved locally on this device only'}
            </p>
            <h2
              id="report-hazard-title"
              className="text-lg sm:text-xl font-bold leading-snug mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {step === 'form'
                ? isKn
                  ? 'ಅಪಾಯವನ್ನು ವರದಿ ಮಾಡಿ'
                  : 'Report a hazard'
                : step === 'review'
                  ? isKn
                    ? 'ನಿಮ್ಮ ವರದಿಯನ್ನು ಪರಿಶೀಲಿಸಿ'
                    : 'Review your hazard report'
                  : isKn
                    ? 'ವರದಿಯನ್ನು ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗಿದೆ (ಪ್ರದರ್ಶನ)'
                    : 'Report saved locally (Demo)'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close report a hazard form"
            className="w-11 h-11 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Step Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
          {step === 'form' && (
            <>
              {/* Validation summary banner if resident tried to continue with missing required fields */}
              {hasValidationErrors(errors) && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#fef2f2] border border-[#fca5a5] px-4 py-3 text-sm text-[#881313] flex items-start gap-2.5"
                >
                  <ShieldAlert className="w-5 h-5 text-[#c81e1e] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="font-bold">Please fix the items below before reviewing:</p>
                    <ul className="list-disc pl-4 space-y-0.5 text-xs sm:text-sm">
                      {errors.category && <li>{errors.category}</li>}
                      {errors.incidentLocation && <li>{errors.incidentLocation}</li>}
                      {errors.description && <li>{errors.description}</li>}
                      {errors.photo && <li>{errors.photo}</li>}
                      {errors.video && <li>{errors.video}</li>}
                    </ul>
                  </div>
                </div>
              )}

              {/* Section 1: Required Hazard Category */}
              <fieldset className="space-y-2.5">
                <legend className="text-sm sm:text-base font-bold text-[#0f2438]">
                  {isKn
                    ? '1. ನೀವು ಯಾವ ಅಪಾಯವನ್ನು ನೋಡುತ್ತಿದ್ದೀರಿ? *'
                    : '1. What hazard are you reporting? *'}
                </legend>
                <p className="text-xs sm:text-sm text-[#475569]">
                  {isKn
                    ? 'ಒಂದು ವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
                    : 'Tap the category that best matches the situation.'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {HAZARD_REPORT_CATEGORIES.map((category) => {
                    const selected = draft.category === category.id;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          onChangeDraft((prev) => ({ ...prev, category: category.id }));
                          setErrors((prev) => ({ ...prev, category: undefined }));
                        }}
                        className={`min-h-[58px] p-3.5 rounded-xl border-2 text-left flex items-start gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438] ${
                          selected
                            ? 'border-[#0f2438] bg-[#eff6ff] text-[#0f2438]'
                            : 'border-[#d5dde7] bg-white hover:bg-[#f4f6f9] text-[#14212e]'
                        }`}
                      >
                        <span
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            selected ? 'bg-[#dbeafe]' : 'bg-[#f4f6f9]'
                          }`}
                        >
                          <CategoryIcon id={category.id} active={selected} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-bold leading-snug">
                            {isKn ? category.labelKn : category.labelEn}
                          </span>
                          <span className="block text-xs text-[#475569] mt-0.5 leading-snug">
                            {isKn ? category.helperKn : category.helperEn}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {errors.category && (
                  <p className="text-xs sm:text-sm font-semibold text-[#c81e1e]">
                    {errors.category}
                  </p>
                )}
              </fieldset>

              {/* Section 2: Required Incident Location (Explicitly distinct from reporter location) */}
              <section className="space-y-2.5 pt-4 border-t border-[#e2e8f0]">
                <h3 className="text-sm sm:text-base font-bold text-[#0f2438]">
                  {isKn
                    ? '2. ಅಪಾಯದ ಸ್ಥಳವನ್ನು ನಕ್ಷೆಯಲ್ಲಿ ಗುರುತಿಸಿ *'
                    : '2. Incident location on the map *'}
                </h3>

                <div className="rounded-xl bg-[#fffbeb] border border-[#f59e0b]/45 px-3.5 py-2.5 text-xs sm:text-sm text-[#78350f]">
                  <strong>
                    {isKn
                      ? 'ಇದು ಅಪಾಯ ನಡೆದ ಸ್ಥಳ — ನಿಮ್ಮ ಪ್ರಸ್ತುತ ಸ್ಥಳಕ್ಕಿಂತ ಭಿನ್ನವಾಗಿರಬಹುದು.'
                      : 'This is the incident location — it may be different from where you are standing right now.'}
                  </strong>{' '}
                  {isKn
                    ? 'ನಕ್ಷೆಯಲ್ಲಿ ಪಿನ್ ಇರಿಸಿ ಅಥವಾ ಸರಿಹೊಂದಿಸಿ.'
                    : 'Place or adjust the pin directly on the map where the hazard is.'}
                </div>

                {draft.incidentLocation ? (
                  <div
                    data-testid="selected-incident-location-summary"
                    className="rounded-xl bg-[#f4f6f9] border border-[#cbd5e1] p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <MapPin className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0f2438] leading-snug">
                          {draft.incidentLocationLabel}
                        </p>
                        <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
                          {draft.incidentLocation.lat.toFixed(4)},{' '}
                          {draft.incidentLocation.lng.toFixed(4)} ·{' '}
                          {draft.locationChosenBy === 'gps_then_map'
                            ? 'Started from your GPS (you can adjust on map)'
                            : 'Pinned manually on map'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#94a3b8] bg-[#f8fafc] px-4 py-3 text-sm text-[#475569]">
                    {isKn
                      ? 'ಇನ್ನೂ ಅಪಾಯದ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆ ಮಾಡಿಲ್ಲ. ಕೆಳಗಿನ ಬಟನ್ ಒತ್ತಿ ನಕ್ಷೆಯಲ್ಲಿ ಪಿನ್ ಇರಿಸಿ.'
                      : 'No incident pin placed yet. Tap "Place pin on map" below to mark where the hazard is.'}
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setErrors((prev) => ({ ...prev, incidentLocation: undefined }));
                      onPickLocationOnMap();
                    }}
                    className="flex-1 min-w-[200px] min-h-[50px] px-4 py-2.5 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-[#fde68a] shrink-0" aria-hidden="true" />
                    <span>
                      {draft.incidentLocation
                        ? isKn
                          ? 'ನಕ್ಷೆಯಲ್ಲಿ ಪಿನ್ ಬದಲಿಸಿ'
                          : 'Adjust pin on map'
                        : isKn
                          ? 'ನಕ್ಷೆಯಲ್ಲಿ ಪಿನ್ ಇರಿಸಿ'
                          : 'Place pin on map'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onRequestMyLocationForIncident}
                    disabled={gpsRequesting}
                    className="min-h-[50px] px-4 py-2.5 rounded-xl border border-[#93c5fd] bg-[#eff6ff] hover:bg-[#dbeafe] text-[#1e3a8a] text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                  >
                    <LocateFixed className="w-4 h-4 text-[#1d4ed8] shrink-0" aria-hidden="true" />
                    <span>
                      {gpsRequesting
                        ? isKn
                          ? 'ಸ್ಥಳ ಹುಡುಕುತ್ತಿದೆ…'
                          : 'Finding…'
                        : isKn
                          ? 'ನನ್ನ ಸ್ಥಳ ಬಳಸಿ'
                          : 'Use my location'}
                    </span>
                  </button>
                </div>

                {gpsFeedbackMessage && (
                  <p
                    role="status"
                    className="text-xs sm:text-sm font-medium text-[#78350f] bg-[#fef3c7] border border-[#f59e0b]/45 rounded-xl px-3.5 py-2"
                  >
                    {gpsFeedbackMessage}
                  </p>
                )}

                {/* Always allow picking a manual nearby landmark directly if preferred */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowLandmarkList((prev) => !prev)}
                    aria-expanded={showLandmarkList}
                    className="text-xs sm:text-sm font-bold text-[#1d4ed8] hover:underline py-1"
                  >
                    {showLandmarkList
                      ? 'Hide manual nearby landmarks'
                      : 'Or choose a nearby landmark manually'}
                  </button>

                  {showLandmarkList && (
                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {manualLandmarks.map((node) => (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => {
                            onSelectManualLandmark(node);
                            setErrors((prev) => ({ ...prev, incidentLocation: undefined }));
                            setShowLandmarkList(false);
                          }}
                          className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-left text-xs sm:text-sm font-semibold text-[#0f2438]"
                        >
                          {node.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {errors.incidentLocation && (
                  <p className="text-xs sm:text-sm font-semibold text-[#c81e1e]">
                    {errors.incidentLocation}
                  </p>
                )}
              </section>

              {/* Section 3: Optional Short Description */}
              <section className="space-y-2 pt-4 border-t border-[#e2e8f0]">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="hazard-report-description"
                    className="text-sm sm:text-base font-bold text-[#0f2438]"
                  >
                    {isKn
                      ? '3. ಚಿಕ್ಕ ವಿವರಣೆ (ಐಚ್ಛಿಕ)'
                      : '3. Short description (optional)'}
                  </label>
                  <span className="text-xs font-medium text-[#475569] tabular-nums">
                    {draft.description.length} / {MAX_REPORT_DESCRIPTION_LENGTH}
                  </span>
                </div>
                <textarea
                  id="hazard-report-description"
                  rows={3}
                  maxLength={MAX_REPORT_DESCRIPTION_LENGTH + 20}
                  value={draft.description}
                  onChange={(e) => {
                    onChangeDraft((prev) => ({ ...prev, description: e.target.value }));
                    setErrors((prev) => ({ ...prev, description: undefined }));
                  }}
                  placeholder={
                    isKn
                      ? 'ಉದಾಹರಣೆ: ಬಸ್ ನಿಲ್ದಾಣದ ಹತ್ತಿರ ಮೊಣಕಾಲು ಮಟ್ಟದ ನೀರು ನಿಂತಿದೆ'
                      : 'Example: Knee-deep water across the road near the bus stop'
                  }
                  className="w-full rounded-xl border border-[#cbd5e1] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-2 focus:border-[#0f2438] px-3.5 py-2.5 text-sm text-[#14212e]"
                />
                {errors.description && (
                  <p className="text-xs sm:text-sm font-semibold text-[#c81e1e]">
                    {errors.description}
                  </p>
                )}
              </section>

              {/* Section 4: Optional Photo & Short Recorded Video Clip (NOT live streaming) */}
              <section className="space-y-3 pt-4 border-t border-[#e2e8f0]">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#0f2438]">
                    {isKn
                      ? '4. ಫೋಟೋ ಅಥವಾ ಚಿಕ್ಕ ರೆಕಾರ್ಡ್ ವೀಡಿಯೊ (ಐಚ್ಛಿಕ)'
                      : '4. Photo and short recorded video clip (optional)'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#475569] mt-0.5 flex items-start gap-1.5">
                    <Lock className="w-4 h-4 text-[#0d7a5f] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {isKn
                        ? 'ಫೋಟೋ ಮತ್ತು ವೀಡಿಯೊ ಈ ವರದಿಗೆ ಮಾತ್ರ ಖಾಸಗಿಯಾಗಿರುತ್ತವೆ — ನಕ್ಷೆಯಲ್ಲಿ ಸಾರ್ವಜನಿಕವಾಗಿ ತೋರಿಸಲಾಗುವುದಿಲ್ಲ.'
                        : 'Photos and video clips stay private to this report and are never shown publicly on the map.'}
                    </span>
                  </p>
                </div>

                {/* Hidden file inputs */}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  aria-label="Upload or take hazard photo"
                  onChange={handlePhotoSelected}
                  className="sr-only"
                />
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  capture="environment"
                  aria-label="Attach or capture short recorded video clip"
                  onChange={handleVideoFileSelected}
                  className="sr-only"
                />

                {/* Photo attachment card */}
                <div className="rounded-xl border border-[#d5dde7] bg-[#f8fafc] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#0f2438]">Photo (optional)</p>
                      <p className="text-xs text-[#475569]">JPG, PNG, or WebP · up to 10 MB</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="min-h-[46px] px-4 py-2 rounded-xl border border-[#0f2438] bg-white hover:bg-[#edf1f6] text-[#0f2438] text-xs sm:text-sm font-bold flex items-center gap-2"
                    >
                      <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{draft.privatePhoto ? 'Change photo' : 'Add or take photo'}</span>
                    </button>
                  </div>

                  {photoError && (
                    <p role="alert" className="text-xs font-semibold text-[#c81e1e]">
                      {photoError}
                    </p>
                  )}

                  {draft.privatePhoto && (
                    <div className="flex items-center justify-between gap-3 bg-white border border-[#e2e8f0] rounded-xl p-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        {draft.privatePhoto.localPreviewUrl && (
                          <img
                            src={draft.privatePhoto.localPreviewUrl}
                            alt="Private preview of attached hazard photo"
                            className="w-14 h-14 rounded-lg object-cover border border-[#cbd5e1] shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#0f2438] truncate">
                            {draft.privatePhoto.fileName}
                          </p>
                          <p className="text-xs text-[#475569]">
                            {formatFileSize(draft.privatePhoto.sizeBytes)} · Private to report
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        aria-label="Remove attached photo"
                        className="min-h-[40px] px-3 rounded-lg text-xs font-bold text-[#c81e1e] hover:bg-[#fef2f2] flex items-center gap-1 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Short recorded video clip card (explicitly NOT live streaming) */}
                <div className="rounded-xl border border-[#d5dde7] bg-[#f8fafc] p-3.5 space-y-2.5">
                  <div>
                    <p className="text-sm font-bold text-[#0f2438]">
                      Short recorded video clip (optional)
                    </p>
                    <p className="text-xs text-[#475569]">
                      Record or attach a short clip (up to {MAX_VIDEO_DURATION_SECONDS} seconds) for
                      this report — this is a recorded clip, not live streaming.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!isRecordingClip ? (
                      <>
                        <button
                          type="button"
                          onClick={handleStartClipRecording}
                          className="min-h-[46px] px-4 py-2 rounded-xl border border-[#0f2438] bg-white hover:bg-[#edf1f6] text-[#0f2438] text-xs sm:text-sm font-bold flex items-center gap-2"
                        >
                          <Video className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Record short clip</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => videoInputRef.current?.click()}
                          className="min-h-[46px] px-4 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#edf1f6] text-[#0f2438] text-xs sm:text-sm font-bold flex items-center gap-2"
                        >
                          <span>
                            {draft.privateVideoClip ? 'Replace video clip' : 'Attach recorded clip'}
                          </span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStopClipRecording}
                        className="min-h-[46px] px-4 py-2 rounded-xl bg-[#c81e1e] hover:bg-[#991b1b] text-white text-xs sm:text-sm font-bold flex items-center gap-2"
                      >
                        <Square className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">
                          Stop recording ({recordingSeconds}s / {MAX_VIDEO_DURATION_SECONDS}s)
                        </span>
                      </button>
                    )}
                  </div>

                  {videoError && (
                    <p role="alert" className="text-xs font-semibold text-[#c81e1e]">
                      {videoError}
                    </p>
                  )}

                  {draft.privateVideoClip && (
                    <div className="space-y-2 bg-white border border-[#e2e8f0] rounded-xl p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-[#0f2438] truncate">
                            {draft.privateVideoClip.fileName}
                          </p>
                          <p className="text-xs text-[#475569] tabular-nums">
                            {formatFileSize(draft.privateVideoClip.sizeBytes)}
                            {draft.privateVideoClip.durationSeconds
                              ? ` · ${draft.privateVideoClip.durationSeconds}s clip`
                              : ''}
                            {' · Private to report'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveVideo}
                          aria-label="Remove recorded video clip"
                          className="min-h-[40px] px-3 rounded-lg text-xs font-bold text-[#c81e1e] hover:bg-[#fef2f2] flex items-center gap-1 shrink-0"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </div>
                      {draft.privateVideoClip.localPreviewUrl && (
                        <video
                          src={draft.privateVideoClip.localPreviewUrl}
                          controls
                          className="w-full max-h-40 rounded-lg bg-black"
                        />
                      )}
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          {step === 'review' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#fef3c7] border border-[#f59e0b]/55 px-4 py-3 text-sm text-[#78350f] flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">Local demo save only — NOT sent to authorities</p>
                  <p className="text-xs sm:text-sm mt-0.5 leading-snug">
                    Saving will store this report only on this device. It will not be sent to a
                    server, Panchayat, or emergency service, and it will not automatically create an
                    alert or block a road.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-[#d5dde7] bg-[#f8fafc] divide-y divide-[#e2e8f0]">
                <div className="p-4">
                  <p className="text-xs font-semibold text-[#64748b]">Hazard category</p>
                  <p className="text-base font-bold text-[#0f2438] mt-0.5">
                    {selectedCategoryOption
                      ? isKn
                        ? selectedCategoryOption.labelKn
                        : selectedCategoryOption.labelEn
                      : 'Not selected'}
                  </p>
                </div>

                <div className="p-4">
                  <p className="text-xs font-semibold text-[#64748b]">
                    Incident location (may differ from your current location)
                  </p>
                  <p className="text-sm font-bold text-[#0f2438] mt-0.5">
                    {draft.incidentLocationLabel}
                  </p>
                  {draft.incidentLocation && (
                    <p className="text-xs text-[#475569] mt-0.5 tabular-nums">
                      Pin coordinates: {draft.incidentLocation.lat.toFixed(5)},{' '}
                      {draft.incidentLocation.lng.toFixed(5)}
                    </p>
                  )}
                </div>

                <div className="p-4">
                  <p className="text-xs font-semibold text-[#64748b]">Short description</p>
                  <p className="text-sm text-[#14212e] mt-0.5 leading-relaxed">
                    {draft.description.trim() || 'No description added.'}
                  </p>
                </div>

                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#64748b]">
                      Private media attachments
                    </p>
                    <span className="text-xs font-bold text-[#0d7a5f] flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Private — never shown on public map</span>
                    </span>
                  </div>

                  {!draft.privatePhoto && !draft.privateVideoClip ? (
                    <p className="text-sm text-[#475569]">No photo or video clip attached.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {draft.privatePhoto && (
                        <div className="flex items-center gap-3 bg-white border border-[#e2e8f0] rounded-xl p-2.5">
                          {draft.privatePhoto.localPreviewUrl && (
                            <img
                              src={draft.privatePhoto.localPreviewUrl}
                              alt="Private review thumbnail of attached hazard photo"
                              className="w-16 h-16 rounded-lg object-cover border border-[#cbd5e1] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#0f2438] truncate">
                              Photo: {draft.privatePhoto.fileName}
                            </p>
                            <p className="text-xs text-[#475569]">
                              {formatFileSize(draft.privatePhoto.sizeBytes)} · Kept private
                            </p>
                          </div>
                        </div>
                      )}

                      {draft.privateVideoClip && (
                        <div className="bg-white border border-[#e2e8f0] rounded-xl p-2.5 space-y-2">
                          <p className="text-sm font-bold text-[#0f2438] truncate">
                            Recorded clip: {draft.privateVideoClip.fileName}
                          </p>
                          <p className="text-xs text-[#475569]">
                            {formatFileSize(draft.privateVideoClip.sizeBytes)}
                            {draft.privateVideoClip.durationSeconds
                              ? ` · ${draft.privateVideoClip.durationSeconds}s`
                              : ''}{' '}
                            · Recorded clip (not live streaming) · Kept private
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {step === 'confirmed' && savedReport && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#ecfdf3] border border-[#86efac] p-4 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#15803d] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-base font-bold text-[#14532d]">
                    Saved locally as demo data
                  </p>
                  <p className="text-sm text-[#166534] mt-1">
                    <strong>Not sent to authorities.</strong> This report is stored only on your
                    device for practice and has not been sent to any server, Panchayat, or emergency
                    service.
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-[#0f2438] text-white p-4 text-center">
                <p className="text-xs font-semibold text-[#cbd5e1]">Your local report code</p>
                <p
                  data-testid="saved-report-code"
                  className="text-2xl font-bold tracking-wider mt-1 font-mono tabular-nums text-[#fde68a]"
                >
                  {savedReport.reportCode}
                </p>
                <p className="text-xs text-[#cbd5e1] mt-1">
                  Status:{' '}
                  <strong className="text-white">
                    {isKn
                      ? getHazardReportStatusMeta(savedReport.status).labelKn
                      : getHazardReportStatusMeta(savedReport.status).labelEn}
                  </strong>{' '}
                  · Saved on this device only
                </p>
              </div>

              <ul className="space-y-2 text-sm text-[#14212e] bg-[#f4f6f9] border border-[#e2e8f0] rounded-xl p-4">
                <li>
                  • Your pin on the map is marked <strong>Pending review</strong>.
                </li>
                <li>
                  • It does <strong>not</strong> automatically trigger an alert or block any road on
                  the map.
                </li>
                <li>
                  • Any photo or video clip stays <strong>private to this report</strong> and is not
                  shown publicly on the map.
                </li>
              </ul>
            </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="px-4 sm:px-6 py-3.5 bg-white border-t border-[#d5dde7] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          {step === 'form' && (
            <>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-4 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-sm font-bold"
                >
                  {isKn ? 'ರದ್ದುಮಾಡಿ' : 'Cancel'}
                </button>
                {onSaveDraft && (
                  <button
                    type="button"
                    data-testid="save-report-draft-btn"
                    onClick={onSaveDraft}
                    disabled={isRecordingClip}
                    className="min-h-[48px] px-4 py-2 rounded-xl border border-[#0f2438] bg-[#f8fafc] hover:bg-[#edf1f6] text-[#0f2438] text-sm font-bold disabled:opacity-50"
                  >
                    {isKn ? 'ಕರಡು ಉಳಿಸಿ' : 'Save draft'}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={handleContinueToReview}
                disabled={isRecordingClip}
                className="flex-1 sm:flex-none min-h-[50px] px-6 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
              >
                <ClipboardCheck className="w-5 h-5 text-[#a7f3d0]" aria-hidden="true" />
                <span>{isKn ? 'ವರದಿ ಪರಿಶೀಲಿಸಿ' : 'Review report'}</span>
              </button>
            </>
          )}

          {step === 'review' && (
            <>
              <button
                type="button"
                onClick={() => onChangeStep('form')}
                className="min-h-[48px] px-4 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-sm font-bold flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>{isKn ? 'ತಿದ್ದುಪಡಿ ಮಾಡಿ' : 'Edit report'}</span>
              </button>
              <button
                type="button"
                onClick={onSubmitReport}
                className="flex-1 sm:flex-none min-h-[50px] px-6 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-xs"
              >
                <CheckCircle2 className="w-5 h-5 text-[#a7f3d0]" aria-hidden="true" />
                <span>{isKn ? 'ಪ್ರದರ್ಶನ ವರದಿ ಉಳಿಸಿ' : 'Save demo report'}</span>
              </button>
            </>
          )}

          {step === 'confirmed' && savedReport && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onStartAnotherReport}
                  className="min-h-[48px] px-4 py-2 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-sm font-bold"
                >
                  {isKn ? 'ಇನ್ನೊಂದು ವರದಿ ಮಾಡಿ' : 'Report another'}
                </button>
                {onOpenInMyReports && (
                  <button
                    type="button"
                    data-testid="open-saved-in-my-reports-btn"
                    onClick={() => onOpenInMyReports(savedReport)}
                    className="min-h-[48px] px-4 py-2 rounded-xl border border-[#0f2438] bg-[#f8fafc] hover:bg-[#edf1f6] text-[#0f2438] text-sm font-bold"
                  >
                    {isKn ? 'ನನ್ನ ವರದಿಗಳಲ್ಲಿ ನೋಡಿ' : 'Open in My Reports'}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => onViewSavedPinOnMap(savedReport)}
                className="flex-1 sm:flex-none min-h-[50px] px-6 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-xs"
              >
                <MapPin className="w-5 h-5 text-[#a7f3d0]" aria-hidden="true" />
                <span>{isKn ? 'ನಕ್ಷೆಯಲ್ಲಿ ಪಿನ್ ನೋಡಿ' : 'View pin on map'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
