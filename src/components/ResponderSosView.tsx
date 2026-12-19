import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  EyeOff,
  History,
  Lock,
  MapPin,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import type {
  AppLanguage,
  RoadIntersection,
  RoadSegment,
} from '../types/emergencyMap';
import type { SosRequest, SosResponderRole } from '../types/sos';
import {
  DEFAULT_RESPONDER_NAME,
  DEFAULT_RESPONDER_ROLE_LABEL,
  DEFAULT_VOLUNTEER_ID,
  DEFAULT_VOLUNTEER_NAME,
  DEFAULT_VOLUNTEER_ROLE_LABEL,
  getSosHelpTypeLabel,
  getSosLifecycleLabel,
  getVisibleSosForViewer,
  GOVERNMENT_NOT_CONFIGURED_LABEL_EN,
  GOVERNMENT_NOT_CONFIGURED_LABEL_KN,
  isSosActiveStatus,
} from '../utils/sosLogic';

interface ResponderSosViewProps {
  language: AppLanguage;
  requests: SosRequest[];
  intersections: RoadIntersection[];
  roads: RoadSegment[];
  isVolunteerOptedIn: boolean;
  onToggleVolunteerOptIn: (optedIn: boolean) => void;
  onAcknowledgeSos: (
    sosId: string,
    responderName: string,
    responderRoleLabel: string,
    note: string
  ) => void;
  onAcceptSos: (
    sosId: string,
    responderName: string,
    responderRoleLabel: string,
    responderKind: SosResponderRole,
    note: string
  ) => void;
  onResolveSos: (sosId: string) => void;
  onOpenCall112: () => void;
}

export function ResponderSosView({
  language,
  requests,
  intersections,
  roads,
  isVolunteerOptedIn,
  onToggleVolunteerOptIn,
  onAcknowledgeSos,
  onAcceptSos,
  onResolveSos,
  onOpenCall112,
}: ResponderSosViewProps) {
  const isKn = language === 'kn';
  const [viewerRole, setViewerRole] = useState<SosResponderRole>(
    'authorized_responder'
  );
  const [selectedSosId, setSelectedSosId] = useState<string | null>(null);
  const [responderName, setResponderName] = useState(DEFAULT_RESPONDER_NAME);
  const [responderNote, setResponderNote] = useState('');
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const visibleItems = useMemo(
    () =>
      getVisibleSosForViewer(requests, viewerRole, {
        isVolunteerOptedIn,
        volunteerId: DEFAULT_VOLUNTEER_ID,
      }),
    [requests, viewerRole, isVolunteerOptedIn]
  );

  useEffect(() => {
    if (visibleItems.length === 0) {
      setSelectedSosId(null);
      return;
    }
    if (!visibleItems.some((item) => item.request.id === selectedSosId)) {
      setSelectedSosId(visibleItems[0].request.id);
    }
  }, [visibleItems, selectedSosId]);

  const selectedItem =
    visibleItems.find((item) => item.request.id === selectedSosId) ??
    visibleItems[0] ??
    null;

  const intersectionMap = useMemo(() => {
    const map = new Map<string, RoadIntersection>();
    for (const node of intersections) {
      map.set(node.id, node);
    }
    return map;
  }, [intersections]);

  const activeName =
    responderName.trim() ||
    (viewerRole === 'verified_volunteer'
      ? DEFAULT_VOLUNTEER_NAME
      : DEFAULT_RESPONDER_NAME);

  const activeRoleLabel =
    viewerRole === 'verified_volunteer'
      ? DEFAULT_VOLUNTEER_ROLE_LABEL
      : DEFAULT_RESPONDER_ROLE_LABEL;

  const handleSwitchRole = (nextRole: SosResponderRole) => {
    setViewerRole(nextRole);
    setActionBanner(null);
    setResponderName(
      nextRole === 'verified_volunteer'
        ? DEFAULT_VOLUNTEER_NAME
        : DEFAULT_RESPONDER_NAME
    );
  };

  return (
    <div data-testid="responder-sos-view" className="space-y-4">
      {/* Prototype / No Authorized Backend + Government Connection Not Configured Banner */}
      <section
        data-testid="responder-sos-prototype-banner"
        className="rounded-2xl bg-[#0f2438] text-white p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs font-bold text-[#fde68a] flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isKn
                ? 'ಪ್ರದರ್ಶನ ಪ್ರತಿಕ್ರಿಯೆ ಪರದೆ · ಅಧಿಕೃತ ಬ್ಯಾಕೆಂಡ್ ಸಂಪರ್ಕವಿಲ್ಲ'
                : 'PROTOTYPE RESPONDER VIEW · DEMO MODE (NO AUTHORIZED BACKEND)'}
            </span>
          </p>
          <h2
            className="text-lg sm:text-xl font-bold"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {isKn
              ? 'ResQ ಪ್ರತಿಕ್ರಿಯೆದಾರರು ಮತ್ತು ಸ್ವಯಂಸೇವಕರ SOS ಡೆಸ್ಕ್'
              : 'Authorized ResQ Responder & Opt-In Volunteer SOS View'}
          </h2>
          <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
            Exact locations and personal details stay strictly restricted to
            trusted contacts and authorized responders. Verified nearby volunteers
            see requests only after opting in, and see the exact pin only after
            accepting. Personal details are never broadcast to general app users.
          </p>
        </div>

        {/* Official ERSS / 112 Integration Honesty Card */}
        <div
          data-testid="responder-govt-not-configured-card"
          className="rounded-xl bg-white/10 border border-white/15 p-3.5 lg:max-w-xs shrink-0 space-y-2"
        >
          <p className="text-xs font-bold text-[#fca5a5]">
            {isKn
              ? GOVERNMENT_NOT_CONFIGURED_LABEL_KN
              : GOVERNMENT_NOT_CONFIGURED_LABEL_EN}
          </p>
          <p className="text-xs text-[#e2e8f0] leading-snug">
            No ERSS API, SMS gateway, or government dispatch is connected. Never
            rely on this demo to notify police, fire, or ambulance.
          </p>
          <button
            type="button"
            data-testid="responder-call-112-btn"
            onClick={onOpenCall112}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg bg-[#c81e1e] hover:bg-[#991b1b] text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isKn ? '112 ಗೆ ಕರೆ ಮಾಡಿ' : 'Call 112'}</span>
          </button>
        </div>
      </section>

      {/* Role Perspective Switcher (Authorized Responder vs Verified Opt-in Volunteer) */}
      <div className="bg-white rounded-2xl border border-[#d5dde7] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Responder perspective demo switcher"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewerRole === 'authorized_responder'}
            data-testid="responder-role-authorized-btn"
            onClick={() => handleSwitchRole('authorized_responder')}
            className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors ${
              viewerRole === 'authorized_responder'
                ? 'bg-[#0f2438] border-[#0f2438] text-white'
                : 'bg-white border-[#cbd5e1] text-[#334155] hover:bg-[#f4f6f9]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Authorized ResQ / Panchayat Responder</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewerRole === 'verified_volunteer'}
            data-testid="responder-role-volunteer-btn"
            onClick={() => handleSwitchRole('verified_volunteer')}
            className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors ${
              viewerRole === 'verified_volunteer'
                ? 'bg-[#0d7a5f] border-[#0d7a5f] text-white'
                : 'bg-white border-[#cbd5e1] text-[#334155] hover:bg-[#f4f6f9]'
            }`}
          >
            <Users className="w-4 h-4" aria-hidden="true" />
            <span>Verified Nearby Volunteer</span>
          </button>
        </div>

        {viewerRole === 'verified_volunteer' && (
          <label className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#0f2438] bg-[#f4f6f9] border border-[#cbd5e1] rounded-xl px-3.5 py-2 cursor-pointer min-h-[42px]">
            <input
              type="checkbox"
              data-testid="volunteer-opt-in-toggle"
              checked={isVolunteerOptedIn}
              onChange={(e) => onToggleVolunteerOptIn(e.target.checked)}
              className="w-4 h-4 accent-[#0d7a5f]"
            />
            <span>
              {isVolunteerOptedIn
                ? 'Opted in to nearby SOS requests (ON)'
                : 'Opt in to receive nearby SOS requests (OFF)'}
            </span>
          </label>
        )}
      </div>

      {/* Volunteer Opted-Out Empty Privacy State */}
      {viewerRole === 'verified_volunteer' && !isVolunteerOptedIn ? (
        <section
          data-testid="volunteer-opted-out-notice"
          className="bg-white rounded-2xl border border-[#d5dde7] p-8 text-center space-y-3"
        >
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#f4f6f9] flex items-center justify-center text-[#475569]">
            <EyeOff className="w-6 h-6" aria-hidden="true" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-[#0f2438]">
            You have not opted in to volunteer SOS requests
          </h3>
          <p className="text-xs sm:text-sm text-[#475569] max-w-lg mx-auto leading-relaxed">
            Nearby volunteers only receive SOS requests if they are verified and
            explicitly opt in. Even after opting in, exact pins and personal
            details stay hidden until you accept a request.
          </p>
          <button
            type="button"
            data-testid="volunteer-opt-in-cta"
            onClick={() => onToggleVolunteerOptIn(true)}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm font-bold inline-flex items-center gap-2"
          >
            <UserCheck className="w-4 h-4" aria-hidden="true" />
            <span>Opt in as Verified Volunteer (Demo)</span>
          </button>
        </section>
      ) : (
        /* Incoming SOS List + Interactive SOS Map + Inspector */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Queue: Incoming SOS Requests */}
          <section className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-sm font-bold text-[#0f2438]">
                Incoming SOS Requests ({visibleItems.length})
              </h3>
              <span className="text-xs text-[#64748b]">
                {viewerRole === 'verified_volunteer'
                  ? 'Exact pin locked until accepted'
                  : 'Authorized desk view'}
              </span>
            </div>

            {visibleItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#d5dde7] p-6 text-center text-sm text-[#475569]">
                No incoming SOS requests right now.
              </div>
            ) : (
              visibleItems.map((item) => {
                const req = item.request;
                const selected = selectedItem?.request.id === req.id;
                const isActive = isSosActiveStatus(req.status);
                return (
                  <button
                    key={req.id}
                    type="button"
                    data-testid={`responder-sos-row-${req.sosCode}`}
                    onClick={() => {
                      setSelectedSosId(req.id);
                      setActionBanner(null);
                    }}
                    className={`w-full text-left rounded-2xl border p-4 transition-colors space-y-1.5 ${
                      selected
                        ? 'bg-[#f8fafc] border-[#0f2438] ring-1 ring-[#0f2438]'
                        : 'bg-white border-[#d5dde7] hover:bg-[#f8fafc]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-[#0f2438]">
                        {req.sosCode}
                      </span>
                      <span
                        className={`font-bold ${
                          req.helpIsOnTheWay
                            ? 'text-[#0d7a5f]'
                            : isActive
                              ? 'text-[#c81e1e]'
                              : 'text-[#64748b]'
                        }`}
                      >
                        {getSosLifecycleLabel(req.status, language)}
                      </span>
                    </div>

                    <p className="text-sm sm:text-base font-bold text-[#0f2438]">
                      {getSosHelpTypeLabel(req.helpType, language)}
                    </p>

                    <p className="text-xs text-[#475569] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-[#c81e1e]" aria-hidden="true" />
                      <span className="truncate">
                        {item.canViewExactLocation && req.exactLocation
                          ? req.exactLocation.areaLabel
                          : `${req.approximateAreaLabel} (${req.approximateDistanceLabel})`}
                      </span>
                    </p>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748b] pt-1">
                      <span className="tabular-nums">
                        {req.createdDateLabel} · {req.createdAtLabel}
                      </span>
                      {item.requiresVolunteerAcceptanceFirst ? (
                        <span className="font-bold text-[#b45309] flex items-center gap-1">
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>Accept to unlock exact pin</span>
                        </span>
                      ) : req.source === 'resident_device' ? (
                        <span className="font-bold text-[#0d7a5f]">
                          Live local SOS
                        </span>
                      ) : (
                        <span>Demo incoming</span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </section>

          {/* Right Column: SOS Map + Selected Request Actions */}
          <div className="lg:col-span-7 space-y-4">
            {/* Interactive Incoming SOS Map */}
            <section
              data-testid="responder-sos-map"
              className="bg-white rounded-2xl border border-[#d5dde7] overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="font-bold text-[#0f2438]">
                  {(() => {
                    const exactPinCount = visibleItems.filter(
                      (i) => i.canViewExactLocation && i.request.exactLocation
                    ).length;
                    return `Incoming SOS Map (${exactPinCount} exact ${
                      exactPinCount === 1 ? 'pin' : 'pins'
                    } visible)`;
                  })()}
                </p>
                <span className="text-[#475569]">
                  {viewerRole === 'verified_volunteer'
                    ? 'Exact pin shown only after accepting'
                    : 'Authorized responder map'}
                </span>
              </div>

              <div className="relative h-60 sm:h-64 bg-[#eaf2f8] overflow-hidden">
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  aria-label="Responder SOS location map"
                  className="w-full h-full"
                >
                  <rect width="100" height="100" fill="#eef4f8" />
                  <path
                    d="M 0 86 Q 30 82 55 86 T 100 84 L 100 100 L 0 100 Z"
                    fill="#cfe6f7"
                  />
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
                        stroke="#cbd5e1"
                        strokeWidth={road.isArterial ? 2.1 : 1.2}
                        strokeLinecap="round"
                      />
                    );
                  })}
                </svg>

                {/* Render exact pins ONLY when canViewExactLocation === true */}
                {visibleItems.map((item) => {
                  const req = item.request;
                  if (!item.canViewExactLocation || !req.exactLocation) {
                    return null;
                  }
                  const selected = selectedItem?.request.id === req.id;
                  return (
                    <button
                      key={req.id}
                      type="button"
                      data-testid={`responder-map-pin-${req.sosCode}`}
                      onClick={() => setSelectedSosId(req.id)}
                      style={{
                        left: `${req.exactLocation.point.x}%`,
                        top: `${req.exactLocation.point.y}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold flex items-center gap-1 shadow-md transition-transform ${
                        req.helpIsOnTheWay
                          ? 'bg-[#0d7a5f] text-white border-2 border-white'
                          : 'bg-[#c81e1e] text-white border-2 border-white'
                      } ${selected ? 'scale-110 ring-2 ring-[#0f2438]' : ''}`}
                    >
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span className="whitespace-nowrap">
                        SOS #{req.sosCode.slice(-4)}
                      </span>
                    </button>
                  );
                })}

                {viewerRole === 'verified_volunteer' &&
                  visibleItems.every((i) => !i.canViewExactLocation) && (
                    <div
                      data-testid="volunteer-map-privacy-overlay"
                      className="absolute inset-x-4 bottom-3 bg-[#0f2438]/90 text-white rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2"
                    >
                      <Lock
                        className="w-4 h-4 text-[#fde68a] shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Exact SOS pins are hidden until you accept a request below.
                      </span>
                    </div>
                  )}
              </div>
            </section>

            {/* Selected SOS Inspector & Responder Actions */}
            {selectedItem && (
              <section
                data-testid="responder-sos-inspector"
                className="bg-white rounded-2xl border border-[#d5dde7] p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-bold text-[#475569]">
                      {selectedItem.request.sosCode} ·{' '}
                      {selectedItem.request.createdDateLabel} ·{' '}
                      {selectedItem.request.createdAtLabel}
                    </p>
                    <h3 className="text-lg font-bold text-[#0f2438] mt-0.5">
                      {getSosHelpTypeLabel(selectedItem.request.helpType, language)}
                    </h3>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      selectedItem.request.helpIsOnTheWay
                        ? 'text-[#0d7a5f]'
                        : isSosActiveStatus(selectedItem.request.status)
                          ? 'text-[#c81e1e]'
                          : 'text-[#64748b]'
                    }`}
                  >
                    {getSosLifecycleLabel(selectedItem.request.status, language)}
                  </span>
                </div>

                {/* Message & Optional Note */}
                <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3.5 text-xs sm:text-sm space-y-1">
                  <p className="font-bold text-[#0f2438]">
                    {selectedItem.request.message}
                  </p>
                  {selectedItem.request.note && (
                    <p className="text-[#334155] leading-relaxed">
                      Note: {selectedItem.request.note}
                    </p>
                  )}
                </div>

                {/* Location & Shared Profile Privacy Gating */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div
                    data-testid="responder-inspector-location"
                    className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3.5 space-y-1"
                  >
                    <p className="font-bold text-[#64748b]">Location access</p>
                    {selectedItem.canViewExactLocation &&
                    selectedItem.request.exactLocation ? (
                      <>
                        <p className="font-bold text-[#0f2438]">
                          {selectedItem.request.exactLocation.areaLabel}
                        </p>
                        <p className="font-mono text-[#334155] tabular-nums">
                          {selectedItem.request.exactLocation.point.lat.toFixed(5)},{' '}
                          {selectedItem.request.exactLocation.point.lng.toFixed(5)}
                        </p>
                        <p className="text-[#475569]">
                          {selectedItem.request.exactLocation.source ===
                          'manual_pin'
                            ? 'Manually selected pin'
                            : `GPS (±${selectedItem.request.exactLocation.accuracyMeters ?? '?'} m)`}{' '}
                          · {selectedItem.request.exactLocation.capturedAtLabel}
                        </p>
                      </>
                    ) : selectedItem.requiresVolunteerAcceptanceFirst ? (
                      <div className="text-[#78350f] space-y-1">
                        <p className="font-bold">
                          Approximate area: {selectedItem.request.approximateAreaLabel}
                        </p>
                        <p>
                          Exact pin hidden until you accept this request as an
                          opted-in volunteer.
                        </p>
                      </div>
                    ) : (
                      <p className="text-[#475569]">
                        Location sharing stopped — exact coordinates cleared.
                      </p>
                    )}
                  </div>

                  <div
                    data-testid="responder-inspector-profile"
                    className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3.5 space-y-1"
                  >
                    <p className="font-bold text-[#64748b]">
                      Caller details (opt-in only)
                    </p>
                    {selectedItem.canViewPersonalDetails ? (
                      <>
                        <p className="font-semibold text-[#0f2438]">
                          Name:{' '}
                          {selectedItem.request.sharedProfile.name ??
                            'Not shared by caller'}
                        </p>
                        <p className="text-[#334155] tabular-nums">
                          Callback:{' '}
                          {selectedItem.request.sharedProfile.callbackNumber ??
                            'Not shared by caller'}
                        </p>
                        {selectedItem.request.sharedProfile
                          .medicalOrAccessibilityNote && (
                          <p className="text-[#881313] font-semibold">
                            Medical note:{' '}
                            {
                              selectedItem.request.sharedProfile
                                .medicalOrAccessibilityNote
                            }
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-[#78350f]">
                        Personal details are hidden until you accept this request.
                      </p>
                    )}
                  </div>
                </div>

                {/* Responder Actions */}
                {isSosActiveStatus(selectedItem.request.status) && (
                  <div className="rounded-xl border border-[#d5dde7] p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="responder-sos-name"
                          className="block text-xs font-bold text-[#334155] mb-1"
                        >
                          {viewerRole === 'verified_volunteer'
                            ? 'Volunteer name (demo)'
                            : 'Responder name (demo)'}
                        </label>
                        <input
                          id="responder-sos-name"
                          type="text"
                          value={responderName}
                          onChange={(e) => setResponderName(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-[#cbd5e1] text-sm"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="responder-sos-note"
                          className="block text-xs font-bold text-[#334155] mb-1"
                        >
                          Optional dispatch note
                        </label>
                        <input
                          id="responder-sos-note"
                          type="text"
                          value={responderNote}
                          onChange={(e) => setResponderNote(e.target.value)}
                          placeholder="e.g., En route with first-aid kit"
                          className="w-full min-h-[42px] px-3 py-1.5 rounded-xl border border-[#cbd5e1] text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {viewerRole === 'authorized_responder' && (
                        <button
                          type="button"
                          data-testid="responder-acknowledge-sos-btn"
                          onClick={() => {
                            onAcknowledgeSos(
                              selectedItem.request.id,
                              activeName,
                              activeRoleLabel,
                              responderNote
                            );
                            setResponderNote('');
                            setActionBanner(
                              `${selectedItem.request.sosCode} acknowledged by ${activeName}. Resident will NOT see "Help is on the way" until a responder accepts/confirms dispatch.`
                            );
                          }}
                          className="min-h-[46px] px-4 py-2 rounded-xl border border-[#0f2438] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-xs sm:text-sm font-bold flex items-center gap-1.5"
                        >
                          <Clock className="w-4 h-4" aria-hidden="true" />
                          <span>Acknowledge</span>
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid="responder-accept-sos-btn"
                        onClick={() => {
                          onAcceptSos(
                            selectedItem.request.id,
                            activeName,
                            activeRoleLabel,
                            viewerRole,
                            responderNote
                          );
                          setResponderNote('');
                          setActionBanner(
                            `${selectedItem.request.sosCode} accepted by ${activeName}. Resident status updated to "Help is on the way" (local demo — no SMS or government ERSS sent).`
                          );
                        }}
                        className="flex-1 min-w-[190px] min-h-[46px] px-4 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {selectedItem.request.helpIsOnTheWay &&
                          viewerRole === 'verified_volunteer' &&
                          !selectedItem.requiresVolunteerAcceptanceFirst
                            ? 'Accepted · Help is on the way (Update Note)'
                            : viewerRole === 'verified_volunteer'
                              ? 'Accept Request (Unlock Exact Pin & Send Help)'
                              : selectedItem.request.helpIsOnTheWay
                                ? 'Confirmed · Help is on the way (Update Note)'
                                : 'Accept & Confirm — Help is on the way'}
                        </span>
                      </button>

                      {viewerRole === 'authorized_responder' && (
                        <button
                          type="button"
                          data-testid="responder-resolve-sos-btn"
                          onClick={() => {
                            onResolveSos(selectedItem.request.id);
                            setActionBanner(
                              `${selectedItem.request.sosCode} marked Resolved. Location sharing stopped and exact coordinates cleared.`
                            );
                          }}
                          className="min-h-[46px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#e2e8f0] text-[#334155] text-xs font-bold"
                        >
                          Mark Resolved
                        </button>
                      )}
                    </div>

                    {actionBanner && (
                      <p
                        role="status"
                        data-testid="responder-action-feedback"
                        className="text-xs font-semibold text-[#065f46] bg-[#ecfdf3] border border-[#86efac] rounded-xl px-3 py-2"
                      >
                        {actionBanner}
                      </p>
                    )}
                  </div>
                )}

                {/* Responder Audit Timeline */}
                {selectedItem.request.responderEvents.length > 0 && (
                  <div className="pt-2 border-t border-[#e2e8f0] space-y-2">
                    <p className="text-xs font-bold text-[#0f2438] flex items-center gap-1.5">
                      <History className="w-3.5 h-3.5 text-[#475569]" aria-hidden="true" />
                      <span>
                        Response timeline ({selectedItem.request.responderEvents.length})
                      </span>
                    </p>
                    <div className="space-y-1.5">
                      {selectedItem.request.responderEvents.map((evt) => (
                        <div
                          key={evt.id}
                          className="rounded-lg bg-[#f8fafc] border border-[#e2e8f0] px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-1"
                        >
                          <div>
                            <span className="font-bold text-[#0f2438]">
                              {evt.action === 'accepted_dispatch'
                                ? 'Accepted — Help is on the way'
                                : evt.action === 'acknowledged'
                                  ? 'Acknowledged'
                                  : 'Resolved'}
                            </span>{' '}
                            · {evt.responderName} ({evt.responderRoleLabel})
                            {evt.note && (
                              <p className="text-[#475569] mt-0.5">{evt.note}</p>
                            )}
                          </div>
                          <span className="text-[#64748b] tabular-nums">
                            {evt.timestampLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
