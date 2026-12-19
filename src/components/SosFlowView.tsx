import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Crosshair,
  Edit3,
  HeartPulse,
  HelpCircle,
  LifeBuoy,
  LocateFixed,
  Lock,
  MapPin,
  PhoneCall,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  AppLanguage,
  EmergencyContact,
  LocationPermissionState,
  RoadIntersection,
} from '../types/emergencyMap';
import type {
  ResidentSosProfile,
  SosHelpType,
  SosRequest,
} from '../types/sos';
import {
  DEFAULT_SOS_MESSAGE_EN,
  DEFAULT_SOS_MESSAGE_KN,
  DEMO_NO_BACKEND_BANNER_EN,
  DEMO_NO_BACKEND_BANNER_KN,
  getSosDeliveryStatusLabel,
  getSosHelpTypeLabel,
  getSosLifecycleLabel,
  GOVERNMENT_NOT_CONFIGURED_LABEL_EN,
  GOVERNMENT_NOT_CONFIGURED_LABEL_KN,
  MAX_SOS_NOTE_LENGTH,
  SOS_HELP_TYPES,
} from '../utils/sosLogic';
import { isPlaceholderPhoneNumber } from '../utils/offlineCache';

export type SosHubSubTab = 'status' | 'contacts' | 'responder';

interface SosFlowViewProps {
  language: AppLanguage;
  subTab: SosHubSubTab;
  onSelectSubTab: (tab: SosHubSubTab) => void;
  activeSos: SosRequest | null;
  residentSosHistory: SosRequest[];
  profile: ResidentSosProfile;
  contacts: EmergencyContact[];
  isOffline: boolean;
  locationPermission: LocationPermissionState;
  sosGpsRequesting: boolean;
  sosGpsMessage: string | null;
  manualLandmarks: RoadIntersection[];
  incomingResponderSosCount: number;
  onTriggerOneTapSos: () => void;
  onUpdateActiveSosDetails: (updates: {
    helpType?: SosHelpType | null;
    note?: string;
  }) => void;
  onRequestSosGps: () => void;
  onStartManualSosPinPicker: () => void;
  onSelectManualLandmarkForSos: (node: RoadIntersection) => void;
  onCancelActiveSos: () => void;
  onResolveActiveSos: () => void;
  onSaveProfile: (nextProfile: ResidentSosProfile) => void;
  onSaveContacts: (nextContacts: EmergencyContact[]) => void;
  onOpenCall112: () => void;
  responderContent: React.ReactNode;
}

function HelpTypeIcon({ id, active }: { id: SosHelpType; active: boolean }) {
  const cls = `w-5 h-5 shrink-0 ${active ? 'text-[#881313]' : 'text-[#475569]'}`;
  switch (id) {
    case 'medical':
      return <HeartPulse className={cls} aria-hidden="true" />;
    case 'trapped':
      return <AlertTriangle className={cls} aria-hidden="true" />;
    case 'evacuation':
      return <LifeBuoy className={cls} aria-hidden="true" />;
    case 'other':
      return <HelpCircle className={cls} aria-hidden="true" />;
  }
}

export function SosFlowView({
  language,
  subTab,
  onSelectSubTab,
  activeSos,
  residentSosHistory,
  profile,
  contacts,
  isOffline,
  locationPermission,
  sosGpsRequesting,
  sosGpsMessage,
  manualLandmarks,
  incomingResponderSosCount,
  onTriggerOneTapSos,
  onUpdateActiveSosDetails,
  onRequestSosGps,
  onStartManualSosPinPicker,
  onSelectManualLandmarkForSos,
  onCancelActiveSos,
  onResolveActiveSos,
  onSaveProfile,
  onSaveContacts,
  onOpenCall112,
  responderContent,
}: SosFlowViewProps) {
  const isKn = language === 'kn';

  // Local state for Trusted Contact Add / Edit form
  const [editingContactId, setEditingContactId] = useState<string | null>(null);
  const [addingTrustedContact, setAddingTrustedContact] = useState(false);
  const [contactLabel, setContactLabel] = useState('');
  const [contactRelationship, setContactRelationship] = useState('Family');
  const [contactPhone, setContactPhone] = useState('');
  const [contactNotifyOnSos, setContactNotifyOnSos] = useState(true);
  const [contactShareExactLocation, setContactShareExactLocation] =
    useState(true);
  const [contactFormError, setContactFormError] = useState<string | null>(null);

  const [profileSavedNotice, setProfileSavedNotice] = useState(false);
  const [confirmFinishAction, setConfirmFinishAction] = useState<
    'cancel' | 'resolve' | null
  >(null);

  const trustedContacts = contacts.filter((c) => Boolean(c.isTrustedSosContact));

  const startAddTrusted = () => {
    setEditingContactId(null);
    setAddingTrustedContact(true);
    setContactLabel('');
    setContactRelationship('Family');
    setContactPhone('');
    setContactNotifyOnSos(true);
    setContactShareExactLocation(true);
    setContactFormError(null);
  };

  const startEditContact = (contact: EmergencyContact) => {
    setAddingTrustedContact(false);
    setEditingContactId(contact.id);
    setContactLabel(contact.label);
    setContactRelationship(contact.relationship || 'Family');
    setContactPhone(contact.isPlaceholder ? '' : contact.phoneNumber);
    setContactNotifyOnSos(Boolean(contact.isTrustedSosContact));
    setContactShareExactLocation(Boolean(contact.shareExactLocationOnSos));
    setContactFormError(null);
  };

  const handleSaveTrustedContact = () => {
    const cleanLabel = contactLabel.trim();
    const cleanPhone = contactPhone.trim();
    if (!cleanLabel) {
      setContactFormError('Enter a name for your trusted contact.');
      return;
    }
    if (cleanPhone.length < 3) {
      setContactFormError('Enter a valid phone number so you know who to reach.');
      return;
    }

    const isPlaceholder = isPlaceholderPhoneNumber(cleanPhone);
    const cleanRelation = contactRelationship.trim() || 'Family / Friend';

    if (addingTrustedContact) {
      const next: EmergencyContact = {
        id: `trusted-${Date.now()}`,
        label: cleanLabel,
        phoneNumber: cleanPhone,
        notes: `${cleanRelation} — saved locally for SOS`,
        isPlaceholder,
        isTrustedSosContact: contactNotifyOnSos,
        shareExactLocationOnSos: contactNotifyOnSos && contactShareExactLocation,
        relationship: cleanRelation,
      };
      onSaveContacts([next, ...contacts]);
      setAddingTrustedContact(false);
    } else if (editingContactId) {
      const nextList = contacts.map((c) =>
        c.id === editingContactId
          ? {
              ...c,
              label: cleanLabel,
              phoneNumber: cleanPhone,
              isPlaceholder,
              isTrustedSosContact: contactNotifyOnSos,
              shareExactLocationOnSos:
                contactNotifyOnSos && contactShareExactLocation,
              relationship: cleanRelation,
            }
          : c
      );
      onSaveContacts(nextList);
      setEditingContactId(null);
    }
    setContactFormError(null);
  };

  const toggleContactTrusted = (contactId: string) => {
    const nextList = contacts.map((c) => {
      if (c.id !== contactId) return c;
      const nextTrusted = !c.isTrustedSosContact;
      return {
        ...c,
        isTrustedSosContact: nextTrusted,
        shareExactLocationOnSos: nextTrusted
          ? (c.shareExactLocationOnSos ?? true)
          : false,
      };
    });
    onSaveContacts(nextList);
  };

  const toggleContactExactLocation = (contactId: string) => {
    const nextList = contacts.map((c) => {
      if (c.id !== contactId) return c;
      const nextShare = !c.shareExactLocationOnSos;
      return {
        ...c,
        isTrustedSosContact: nextShare ? true : c.isTrustedSosContact,
        shareExactLocationOnSos: nextShare,
      };
    });
    onSaveContacts(nextList);
  };

  const handleDeleteTrustedContact = (contactId: string) => {
    onSaveContacts(contacts.filter((c) => c.id !== contactId));
  };

  return (
    <div
      data-testid="sos-flow-view"
      className="flex-1 overflow-y-auto bg-[#f7f9fb]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5 pb-10">
        {/* Top Segmented Sub-Navigation + Prominent Call 112 Action */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label={isKn ? 'SOS ವಿಭಾಗಗಳು' : 'SOS sections'}
            className="flex flex-wrap items-center gap-1 p-1 bg-[#e2e8f0] rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'status'}
              data-testid="sos-tab-status"
              onClick={() => onSelectSubTab('status')}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                subTab === 'status'
                  ? 'bg-[#0f2438] text-white shadow-xs'
                  : 'text-[#334155] hover:text-[#0f2438]'
              }`}
            >
              {activeSos
                ? isKn
                  ? 'ಸಕ್ರಿಯ SOS ಸ್ಥಿತಿ'
                  : 'Active SOS Status'
                : isKn
                  ? 'ತುರ್ತು SOS'
                  : 'Resident SOS'}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'contacts'}
              data-testid="sos-tab-contacts"
              onClick={() => onSelectSubTab('contacts')}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                subTab === 'contacts'
                  ? 'bg-[#0f2438] text-white shadow-xs'
                  : 'text-[#334155] hover:text-[#0f2438]'
              }`}
            >
              {isKn ? 'ನಂಬಿಕಸ್ತ ಸಂಪರ್ಕಗಳು' : 'Trusted Contacts & Profile'}
              {trustedContacts.length > 0 && (
                <span className="ml-1.5 tabular-nums opacity-85">
                  ({trustedContacts.length})
                </span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'responder'}
              data-testid="sos-tab-responder"
              onClick={() => onSelectSubTab('responder')}
              className={`min-h-[44px] px-4 py-2 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                subTab === 'responder'
                  ? 'bg-[#0f2438] text-white shadow-xs'
                  : 'text-[#334155] hover:text-[#0f2438]'
              }`}
            >
              {isKn ? 'ಪ್ರತಿಕ್ರಿಯೆದಾರರ SOS (ಪ್ರದರ್ಶನ)' : 'Responder SOS Desk (Demo)'}
              {incomingResponderSosCount > 0 && (
                <span className="ml-1.5 tabular-nums opacity-85">
                  ({incomingResponderSosCount})
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            data-testid="sos-prominent-call-112-btn"
            onClick={onOpenCall112}
            className="w-full sm:w-auto min-h-[48px] px-5 py-2.5 rounded-xl bg-[#c81e1e] hover:bg-[#991b1b] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-sm whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
          >
            <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{isKn ? '112 ಗೆ ಕರೆ ಮಾಡಿ' : 'Call 112'}</span>
          </button>
        </div>

        {/* SUB-TAB 3: Authorized Responder / Volunteer SOS Desk */}
        {subTab === 'responder' && responderContent}

        {/* SUB-TAB 1: Resident SOS Trigger & Live SOS Status Screen */}
        {subTab === 'status' && (
          <div className="space-y-5">
            {/* Non-dismissible Honest Demo Banner */}
            <div
              role="status"
              data-testid="sos-demo-disclaimer-banner"
              className="rounded-2xl bg-[#fef3c7] border border-[#f59e0b]/55 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[#78350f]"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="text-sm sm:text-base font-bold">
                    {isKn ? DEMO_NO_BACKEND_BANNER_KN : DEMO_NO_BACKEND_BANNER_EN}
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed">
                    {isKn
                      ? 'ಈ ಆ್ಯಪ್‌ನಲ್ಲಿ ನಿಜವಾದ SOS ಸರ್ವರ್ ಅಥವಾ SMS ಸೇವೆ ಇಲ್ಲ. ನಿಜವಾದ ತುರ್ತುಸ್ಥಿತಿಯಲ್ಲಿ "112 ಗೆ ಕರೆ ಮಾಡಿ" ಒತ್ತಿರಿ.'
                      : 'No live SOS server or SMS gateway is configured yet. Delivery states remain saved locally only — in a real emergency, use Call 112.'}
                  </p>
                </div>
              </div>
              <div
                data-testid="sos-government-status-badge"
                className="text-xs font-bold text-[#881313] bg-white/80 border border-[#fca5a5] rounded-xl px-3 py-2 shrink-0"
              >
                {isKn
                  ? GOVERNMENT_NOT_CONFIGURED_LABEL_KN
                  : GOVERNMENT_NOT_CONFIGURED_LABEL_EN}
              </div>
            </div>

            {!activeSos ? (
              /* Ready / One-Tap SOS Trigger Screen */
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <section className="lg:col-span-7 bg-white rounded-2xl border border-[#d5dde7] p-5 sm:p-6 space-y-5 shadow-xs">
                  <div className="space-y-1.5">
                    <h2
                      className="text-xl sm:text-2xl font-bold text-[#0f2438]"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {isKn
                        ? 'ಒಂದು ಟ್ಯಾಪ್‌ನಲ್ಲಿ ತುರ್ತು SOS ಕಳುಹಿಸಿ'
                        : 'One-Tap Emergency SOS'}
                    </h2>
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {isKn
                        ? `ಒಂದು ಬಾರಿ ಒತ್ತಿದರೆ ತಕ್ಷಣ "${DEFAULT_SOS_MESSAGE_KN}" ಸಂದೇಶದೊಂದಿಗೆ SOS ರಚನೆಯಾಗುತ್ತದೆ. ಸಹಾಯದ ಪ್ರಕಾರ ಅಥವಾ ಟಿಪ್ಪಣಿ ಐಚ್ಛಿಕ.`
                        : `One tap immediately creates an SOS request with "${DEFAULT_SOS_MESSAGE_EN}". Choosing a help type or adding a note is optional.`}
                    </p>
                  </div>

                  {/* Primary Large Accessible One-Tap SOS Button */}
                  <button
                    type="button"
                    data-testid="create-one-tap-sos-btn"
                    onClick={onTriggerOneTapSos}
                    className="w-full min-h-[76px] px-6 py-4 rounded-2xl bg-[#c81e1e] hover:bg-[#991b1b] active:scale-[0.99] text-white font-extrabold text-lg sm:text-xl flex items-center justify-center gap-3 shadow-md transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2438]"
                  >
                    <ShieldAlert className="w-7 h-7 shrink-0" aria-hidden="true" />
                    <span>
                      {isKn
                        ? 'ಈಗ SOS ಪ್ರಾರಂಭಿಸಿ (1 ಟ್ಯಾಪ್)'
                        : 'Send Emergency SOS Now (1 Tap)'}
                    </span>
                  </button>

                  {/* Prominent Call 112 Secondary Hero Action */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <button
                      type="button"
                      onClick={onOpenCall112}
                      className="min-h-[54px] px-4 py-3 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <PhoneCall className="w-5 h-5 text-[#fca5a5]" aria-hidden="true" />
                      <span>{isKn ? '112 ತುರ್ತು ಕರೆ ಮಾಡಿ' : 'Call 112 (Emergency Dialer)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectSubTab('contacts')}
                      className="min-h-[54px] px-4 py-3 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] text-[#0f2438] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Users className="w-5 h-5 text-[#0d7a5f]" aria-hidden="true" />
                      <span>
                        {isKn
                          ? `ನಂಬಿಕಸ್ತ ಸಂಪರ್ಕಗಳು (${trustedContacts.length})`
                          : `Manage Trusted Contacts (${trustedContacts.length})`}
                      </span>
                    </button>
                  </div>

                  {/* Privacy Promise */}
                  <div className="rounded-xl bg-[#f4f6f9] border border-[#d5dde7] p-3.5 text-xs sm:text-sm text-[#334155] flex items-start gap-2.5">
                    <Lock
                      className="w-4 h-4 text-[#0d7a5f] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="leading-relaxed">
                      {isKn
                        ? 'ನಿಮ್ಮ ನಿಖರ ಸ್ಥಳವನ್ನು ಸಕ್ರಿಯ SOS ಸಮಯದಲ್ಲಿ ಮಾತ್ರ ಬಳಸಲಾಗುತ್ತದೆ. SOS ರದ್ದುಗೊಳಿಸಿದಾಗ ಅಥವಾ ಪರಿಹರಿಸಿದಾಗ ಸ್ಥಳ ಹಂಚಿಕೆ ನಿಲ್ಲುತ್ತದೆ ಮತ್ತು ನಿಖರ ನಿರ್ದೇಶಾಂಕಗಳನ್ನು ತೆಗೆದುಹಾಕಲಾಗುತ್ತದೆ.'
                        : 'Privacy guarantee: Exact location is captured only during an active SOS and is never stored or shared outside an active SOS. Cancelling or resolving immediately stops sharing and clears exact coordinates.'}
                    </p>
                  </div>
                </section>

                {/* Right summary column: Profile sharing preview & Recent SOS history */}
                <div className="lg:col-span-5 space-y-4">
                  <section className="bg-white rounded-2xl border border-[#d5dde7] p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-[#0f2438]">
                        {isKn ? 'SOS ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳುವ ವಿವರಗಳು' : 'Profile Details Ready for SOS'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onSelectSubTab('contacts')}
                        className="text-xs font-bold text-[#0d7a5f] hover:underline min-h-[36px] px-2"
                      >
                        {isKn ? 'ತಿದ್ದುಪಡಿ' : 'Edit'}
                      </button>
                    </div>
                    <dl className="text-xs sm:text-sm space-y-2 text-[#334155]">
                      <div className="flex justify-between gap-2 py-1.5 border-b border-[#edf1f6]">
                        <dt className="text-[#64748b]">Name</dt>
                        <dd className="font-semibold text-right">
                          {profile.shareNameInSos && profile.fullName.trim()
                            ? profile.fullName
                            : 'Not shared'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5 border-b border-[#edf1f6]">
                        <dt className="text-[#64748b]">Callback number</dt>
                        <dd className="font-semibold text-right tabular-nums">
                          {profile.shareCallbackNumberInSos &&
                          profile.callbackNumber.trim()
                            ? profile.callbackNumber
                            : 'Not shared'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2 py-1.5">
                        <dt className="text-[#64748b]">Trusted SOS contacts</dt>
                        <dd className="font-semibold text-right tabular-nums">
                          {trustedContacts.length} selected
                        </dd>
                      </div>
                    </dl>
                  </section>

                  {residentSosHistory.length > 0 && (
                    <section
                      data-testid="resident-sos-history"
                      className="bg-white rounded-2xl border border-[#d5dde7] p-5 space-y-3"
                    >
                      <h3 className="text-sm sm:text-base font-bold text-[#0f2438]">
                        {isKn ? 'ಹಿಂದಿನ SOS ದಾಖಲೆಗಳು' : 'Recent SOS Activity (Local Demo)'}
                      </h3>
                      <div className="space-y-2.5">
                        {residentSosHistory.slice(0, 4).map((item) => (
                          <div
                            key={item.id}
                            className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-bold text-[#0f2438]">
                                {item.sosCode}
                              </span>
                              <span className="font-bold text-[#475569]">
                                {getSosLifecycleLabel(item.status, language)}
                              </span>
                            </div>
                            <p className="text-[#334155]">
                              {getSosHelpTypeLabel(item.helpType, language)} ·{' '}
                              {item.createdDateLabel} · {item.createdAtLabel}
                            </p>
                            <p className="text-[#0d7a5f] font-semibold">
                              Location sharing stopped · Exact coordinates cleared
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            ) : (
              /* ACTIVE SOS STATUS SCREEN */
              <div
                data-testid="active-sos-status-screen"
                className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
              >
                {/* Left Column: Active Status Header, Help On The Way banner, Optional Help Type & Note, Cancel/Resolve */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Primary SOS Status Card */}
                  <section className="bg-white rounded-2xl border border-[#d5dde7] overflow-hidden shadow-xs">
                    <div
                      className={`px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3 ${
                        activeSos.helpIsOnTheWay ? 'bg-[#0d7a5f]' : 'bg-[#991b1b]'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white/85 font-mono">
                          {activeSos.sosCode} · {activeSos.createdAtLabel}
                        </p>
                        <h2
                          data-testid="active-sos-lifecycle-heading"
                          className="text-lg sm:text-xl font-extrabold"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {activeSos.helpIsOnTheWay
                            ? isKn
                              ? 'ಸಹಾಯ ಬರುತ್ತಿದೆ (ಪ್ರದರ್ಶನ ದೃಢೀಕರಣ)'
                              : 'Help is on the way'
                            : getSosLifecycleLabel(activeSos.status, language)}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={onOpenCall112}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-white text-[#991b1b] hover:bg-[#fef2f2] text-sm font-extrabold flex items-center gap-1.5 shrink-0"
                      >
                        <PhoneCall className="w-4 h-4" aria-hidden="true" />
                        <span>{isKn ? '112 ಕರೆ' : 'Call 112'}</span>
                      </button>
                    </div>

                    <div className="p-5 space-y-4">
                      {/* Responder Confirmation Status (strictly shows "Help is on the way" ONLY when helpIsOnTheWay === true) */}
                      <div
                        data-testid="sos-responder-status-box"
                        className={`rounded-xl border p-3.5 text-xs sm:text-sm flex items-start gap-2.5 ${
                          activeSos.helpIsOnTheWay
                            ? 'bg-[#ecfdf3] border-[#86efac] text-[#14532d]'
                            : 'bg-[#f8fafc] border-[#cbd5e1] text-[#334155]'
                        }`}
                      >
                        {activeSos.helpIsOnTheWay ? (
                          <CheckCircle2
                            className="w-5 h-5 text-[#0d7a5f] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <Clock
                            className="w-5 h-5 text-[#b45309] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <div className="space-y-1">
                          {activeSos.helpIsOnTheWay ? (
                            <>
                              <p className="font-bold">
                                Help is on the way — confirmed by{' '}
                                {activeSos.assignedResponderName} (
                                {activeSos.assignedResponderRole})
                              </p>
                              <p className="text-xs opacity-90">
                                Demo responder confirmation recorded locally. No live
                                dispatch system or government ERSS was contacted.
                              </p>
                            </>
                          ) : activeSos.status === 'acknowledged' ? (
                            <>
                              <p className="font-bold text-[#0f2438]">
                                Acknowledged by {activeSos.assignedResponderName} — waiting
                                for dispatch confirmation
                              </p>
                              <p className="text-xs">
                                &ldquo;Help is on the way&rdquo; will appear only after a
                                responder or accepted volunteer confirms they are coming.
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="font-bold text-[#0f2438]">
                                Waiting for responder confirmation (Demo)
                              </p>
                              <p className="text-xs">
                                Saved locally on this device. Switch to{' '}
                                <button
                                  type="button"
                                  onClick={() => onSelectSubTab('responder')}
                                  className="underline font-bold text-[#0d7a5f]"
                                >
                                  Responder SOS Desk (Demo)
                                </button>{' '}
                                to test acknowledging or accepting this request.
                              </p>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Default SOS Message */}
                      <div className="rounded-xl bg-[#f4f6f9] border border-[#d5dde7] p-3.5">
                        <p className="text-xs font-semibold text-[#64748b]">
                          {isKn ? 'SOS ಸಂದೇಶ' : 'SOS message'}
                        </p>
                        <p
                          data-testid="active-sos-message"
                          className="text-base font-bold text-[#0f2438] mt-0.5"
                        >
                          {isKn ? DEFAULT_SOS_MESSAGE_KN : activeSos.message}
                        </p>
                      </div>

                      {/* Optional Help Type Selector */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#0f2438]">
                            {isKn
                              ? 'ಸಹಾಯದ ಪ್ರಕಾರ (ಐಚ್ಛಿಕ)'
                              : 'Help type (Optional)'}
                          </h3>
                          {activeSos.helpType && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateActiveSosDetails({ helpType: null })
                              }
                              className="text-xs font-semibold text-[#475569] hover:text-[#0f2438]"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {SOS_HELP_TYPES.map((option) => {
                            const selected = activeSos.helpType === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                data-testid={`sos-help-type-${option.id}`}
                                aria-pressed={selected}
                                onClick={() =>
                                  onUpdateActiveSosDetails({
                                    helpType: selected ? null : option.id,
                                  })
                                }
                                className={`min-h-[54px] p-3 rounded-xl border text-left flex items-start gap-2.5 transition-colors ${
                                  selected
                                    ? 'bg-[#fef2f2] border-[#c81e1e] text-[#881313]'
                                    : 'bg-white border-[#d5dde7] hover:bg-[#f4f6f9] text-[#0f2438]'
                                }`}
                              >
                                <HelpTypeIcon id={option.id} active={selected} />
                                <div className="min-w-0">
                                  <p className="text-sm font-bold leading-snug">
                                    {isKn ? option.labelKn : option.labelEn}
                                  </p>
                                  <p className="text-xs text-[#475569] leading-snug mt-0.5">
                                    {isKn ? option.helperKn : option.helperEn}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Optional Note */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="sos-optional-note-input"
                            className="text-sm font-bold text-[#0f2438]"
                          >
                            {isKn ? 'ಸಣ್ಣ ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ)' : 'Short note (Optional)'}
                          </label>
                          <span className="text-xs text-[#64748b] tabular-nums">
                            {activeSos.note.length}/{MAX_SOS_NOTE_LENGTH}
                          </span>
                        </div>
                        <textarea
                          id="sos-optional-note-input"
                          data-testid="sos-optional-note-input"
                          rows={2}
                          maxLength={MAX_SOS_NOTE_LENGTH}
                          value={activeSos.note}
                          onChange={(e) =>
                            onUpdateActiveSosDetails({ note: e.target.value })
                          }
                          placeholder={
                            isKn
                              ? 'ಉದಾ: 2ನೇ ಮಹಡಿಯಲ್ಲಿ 3 ಜನರಿದ್ದಾರೆ, ನೀರು ಏರುತ್ತಿದೆ...'
                              : 'Optional: e.g., 3 people on 2nd floor, water rising, need wheelchair help...'
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] focus:bg-white focus:outline-none focus:border-2 focus:border-[#0f2438] text-sm text-[#14212e]"
                        />
                      </div>

                      {/* Cancel or Mark Resolved (Stops Location Sharing) */}
                      <div className="pt-3 border-t border-[#e2e8f0] space-y-2.5">
                        {!confirmFinishAction ? (
                          <div className="flex flex-wrap gap-2.5">
                            <button
                              type="button"
                              data-testid="sos-mark-resolved-btn"
                              onClick={() => setConfirmFinishAction('resolve')}
                              className="flex-1 min-w-[160px] min-h-[48px] px-4 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                            >
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {isKn ? 'ಸುರಕ್ಷಿತ — ಪರಿಹರಿಸಲಾಗಿದೆ' : 'Mark SOS Resolved'}
                              </span>
                            </button>
                            <button
                              type="button"
                              data-testid="sos-cancel-btn"
                              onClick={() => setConfirmFinishAction('cancel')}
                              className="flex-1 min-w-[160px] min-h-[48px] px-4 py-2.5 rounded-xl border border-[#cbd5e1] bg-white hover:bg-[#fef2f2] hover:border-[#fca5a5] text-[#881313] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
                            >
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                              <span>
                                {isKn ? 'SOS ರದ್ದುಗೊಳಿಸಿ' : 'Cancel SOS'}
                              </span>
                            </button>
                          </div>
                        ) : (
                          <div
                            data-testid="sos-finish-confirm-box"
                            className="rounded-xl bg-[#f4f6f9] border border-[#0f2438]/30 p-3.5 space-y-2.5"
                          >
                            <p className="text-sm font-bold text-[#0f2438]">
                              {confirmFinishAction === 'resolve'
                                ? 'Mark this SOS as Resolved and stop sharing your location?'
                                : 'Cancel this active SOS and stop sharing your location?'}
                            </p>
                            <p className="text-xs text-[#475569]">
                              Location sharing stops immediately and exact coordinates are
                              removed from this device.
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                data-testid="sos-confirm-finish-btn"
                                onClick={() => {
                                  if (confirmFinishAction === 'resolve') {
                                    onResolveActiveSos();
                                  } else {
                                    onCancelActiveSos();
                                  }
                                  setConfirmFinishAction(null);
                                }}
                                className={`min-h-[44px] px-4 py-2 rounded-xl text-white text-xs sm:text-sm font-bold ${
                                  confirmFinishAction === 'resolve'
                                    ? 'bg-[#0d7a5f] hover:bg-[#09614b]'
                                    : 'bg-[#c81e1e] hover:bg-[#991b1b]'
                                }`}
                              >
                                {confirmFinishAction === 'resolve'
                                  ? 'Yes, mark resolved & stop sharing'
                                  : 'Yes, cancel SOS & stop sharing'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmFinishAction(null)}
                                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#cbd5e1] bg-white text-xs sm:text-sm font-bold text-[#334155]"
                              >
                                Keep SOS active
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </section>
                </div>

                {/* Right Column: Captured Location (GPS / Manual Pin), Shared Profile, Trusted Contacts Delivery */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Location Capture Card */}
                  <section
                    data-testid="sos-location-card"
                    className="bg-white rounded-2xl border border-[#d5dde7] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-[#0f2438]">
                        {isKn ? 'SOS ಸ್ಥಳದ ಮಾಹಿತಿ' : 'SOS Location (Active Sharing)'}
                      </h3>
                      <span className="text-xs font-bold text-[#0d7a5f]">
                        {activeSos.isSharingLocation ? 'Active for SOS only' : 'Stopped'}
                      </span>
                    </div>

                    {activeSos.exactLocation ? (
                      <div className="rounded-xl bg-[#f8fafc] border border-[#cbd5e1] p-3.5 space-y-1.5 text-xs sm:text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-[#0f2438] flex items-center gap-1.5">
                            <MapPin
                              className="w-4 h-4 text-[#c81e1e] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{activeSos.exactLocation.areaLabel}</span>
                          </p>
                          <span
                            data-testid="sos-location-source-label"
                            className={`text-xs font-bold shrink-0 ${
                              activeSos.exactLocation.source === 'manual_pin'
                                ? 'text-[#b45309]'
                                : 'text-[#0d7a5f]'
                            }`}
                          >
                            {activeSos.exactLocation.source === 'manual_pin'
                              ? 'Manually selected'
                              : 'GPS location'}
                          </span>
                        </div>
                        <p
                          data-testid="sos-coordinates-readout"
                          className="font-mono text-xs text-[#334155] tabular-nums"
                        >
                          {activeSos.exactLocation.point.lat.toFixed(5)},{' '}
                          {activeSos.exactLocation.point.lng.toFixed(5)}
                        </p>
                        <p className="text-xs text-[#475569] tabular-nums">
                          {activeSos.exactLocation.source === 'gps' &&
                          activeSos.exactLocation.accuracyMeters !== null
                            ? `Accuracy: ±${activeSos.exactLocation.accuracyMeters} m · Captured at ${activeSos.exactLocation.capturedAtLabel}`
                            : `Manually placed pin · Captured at ${activeSos.exactLocation.capturedAtLabel}`}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-[#fffbeb] border border-[#f59e0b]/50 p-3.5 text-xs sm:text-sm text-[#78350f]">
                        No location captured yet. Request GPS location or place a pin
                        manually on the Emergency Map below.
                      </div>
                    )}

                    {sosGpsMessage && (
                      <p
                        role="status"
                        data-testid="sos-gps-feedback"
                        className="text-xs text-[#78350f] bg-[#fffbeb] border border-[#f59e0b]/40 rounded-xl px-3 py-2"
                      >
                        {sosGpsMessage}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        data-testid="sos-use-gps-btn"
                        disabled={sosGpsRequesting}
                        onClick={onRequestSosGps}
                        className="flex-1 min-w-[140px] min-h-[44px] px-3 py-2 rounded-xl bg-[#eff6ff] hover:bg-[#dbeafe] border border-[#93c5fd] text-[#1e3a8a] text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
                      >
                        <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>
                          {sosGpsRequesting
                            ? 'Getting GPS…'
                            : locationPermission === 'denied'
                              ? 'Retry GPS'
                              : 'Capture GPS location'}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-testid="sos-place-manual-pin-btn"
                        onClick={onStartManualSosPinPicker}
                        className="flex-1 min-w-[140px] min-h-[44px] px-3 py-2 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Crosshair className="w-4 h-4 text-[#fde68a] shrink-0" aria-hidden="true" />
                        <span>Place pin on map</span>
                      </button>
                    </div>

                    {/* Quick manual landmark fallback if GPS is denied/unavailable */}
                    <div className="pt-1 space-y-1.5">
                      <p className="text-xs font-semibold text-[#64748b]">
                        Or select a nearby landmark manually:
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {manualLandmarks.slice(0, 4).map((node) => (
                          <button
                            key={node.id}
                            type="button"
                            data-testid={`sos-manual-landmark-${node.id}`}
                            onClick={() => onSelectManualLandmarkForSos(node)}
                            className="min-h-[36px] px-2.5 py-1 rounded-lg border border-[#cbd5e1] bg-[#f8fafc] hover:bg-[#edf1f6] text-xs font-semibold text-[#0f2438]"
                          >
                            {node.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  {/* Shared Profile Snapshot */}
                  <section
                    data-testid="sos-shared-profile-card"
                    className="bg-white rounded-2xl border border-[#d5dde7] p-5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-[#0f2438]">
                        Details included in this SOS
                      </h3>
                      <button
                        type="button"
                        onClick={() => onSelectSubTab('contacts')}
                        className="text-xs font-bold text-[#0d7a5f] hover:underline"
                      >
                        Change
                      </button>
                    </div>
                    <dl className="text-xs sm:text-sm space-y-1.5 text-[#334155]">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748b]">Name</dt>
                        <dd className="font-semibold text-right">
                          {activeSos.sharedProfile.name ?? 'Hidden (not shared)'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#64748b]">Callback number</dt>
                        <dd className="font-semibold text-right tabular-nums">
                          {activeSos.sharedProfile.callbackNumber ??
                            'Hidden (not shared)'}
                        </dd>
                      </div>
                      {activeSos.sharedProfile.medicalOrAccessibilityNote && (
                        <div className="pt-1 border-t border-[#edf1f6]">
                          <dt className="text-xs text-[#64748b]">
                            Shared medical / accessibility note
                          </dt>
                          <dd className="font-semibold mt-0.5">
                            {activeSos.sharedProfile.medicalOrAccessibilityNote}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </section>

                  {/* Trusted Contacts Honest Delivery Status */}
                  <section
                    data-testid="sos-trusted-contacts-delivery"
                    className="bg-white rounded-2xl border border-[#d5dde7] p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-[#0f2438]">
                        Trusted Contacts Delivery Status
                      </h3>
                      <button
                        type="button"
                        onClick={() => onSelectSubTab('contacts')}
                        className="text-xs font-bold text-[#0d7a5f] hover:underline"
                      >
                        Manage
                      </button>
                    </div>

                    {activeSos.contactDeliveries.length === 0 ? (
                      <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3.5 text-xs text-[#475569] space-y-2">
                        <p>
                          No trusted contacts are selected to receive SOS alerts yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => onSelectSubTab('contacts')}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg bg-[#0f2438] text-white text-xs font-bold"
                        >
                          Add trusted family or friends
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {activeSos.contactDeliveries.map((item) => (
                          <div
                            key={item.contactId}
                            data-testid={`sos-delivery-row-${item.contactId}`}
                            className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3 text-xs space-y-1"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-[#0f2438]">
                                  {item.contactLabel}
                                </p>
                                <p className="text-[#64748b] tabular-nums">
                                  {item.relationship} · {item.phoneNumber}
                                </p>
                              </div>
                              <span
                                data-testid={`sos-delivery-status-${item.contactId}`}
                                className={`font-bold shrink-0 ${
                                  item.deliveryStatus === 'unable_to_send'
                                    ? 'text-[#c81e1e]'
                                    : 'text-[#b45309]'
                                }`}
                              >
                                {getSosDeliveryStatusLabel(
                                  item.deliveryStatus,
                                  activeSos.backendConfigured,
                                  language
                                )}
                              </span>
                            </div>
                            <p className="text-[#475569]">
                              {item.receivesExactLocation
                                ? 'Exact location sharing enabled for this contact'
                                : 'Exact location OFF — receives SOS message only'}
                            </p>
                            <p className="text-[11px] text-[#64748b]">
                              {item.statusDetail}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            )}
          </div>
        )}

        {/* SUB-TAB 2: Trusted Contacts & Resident SOS Profile */}
        {subTab === 'contacts' && (
          <div
            data-testid="sos-trusted-contacts-view"
            className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            {/* Resident Saved Profile & Opt-in Consent */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-[#d5dde7] p-5 space-y-4">
              <div>
                <h2
                  className="text-lg font-bold text-[#0f2438]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {isKn ? 'ನಿಮ್ಮ SOS ಪ್ರೊಫೈಲ್' : 'Your Saved SOS Profile'}
                </h2>
                <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
                  Reused automatically during SOS. Only details you switch ON below
                  are included.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="sos-profile-name"
                    className="block text-xs font-bold text-[#334155] mb-1"
                  >
                    Your name
                  </label>
                  <input
                    id="sos-profile-name"
                    data-testid="sos-profile-name-input"
                    type="text"
                    value={profile.fullName}
                    onChange={(e) => {
                      setProfileSavedNotice(false);
                      onSaveProfile({ ...profile, fullName: e.target.value });
                    }}
                    placeholder="e.g., Ramesh Gowda"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] focus:bg-white text-sm text-[#14212e]"
                  />
                  <label className="mt-1.5 flex items-center gap-2 text-xs text-[#334155] cursor-pointer min-h-[36px]">
                    <input
                      type="checkbox"
                      data-testid="sos-share-name-toggle"
                      checked={profile.shareNameInSos}
                      onChange={(e) => {
                        setProfileSavedNotice(false);
                        onSaveProfile({
                          ...profile,
                          shareNameInSos: e.target.checked,
                        });
                      }}
                      className="w-4 h-4 accent-[#0d7a5f]"
                    />
                    <span className="font-semibold">
                      Share my name when I tap SOS
                    </span>
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="sos-profile-phone"
                    className="block text-xs font-bold text-[#334155] mb-1"
                  >
                    Callback phone number
                  </label>
                  <input
                    id="sos-profile-phone"
                    data-testid="sos-profile-phone-input"
                    type="tel"
                    value={profile.callbackNumber}
                    onChange={(e) => {
                      setProfileSavedNotice(false);
                      onSaveProfile({
                        ...profile,
                        callbackNumber: e.target.value,
                      });
                    }}
                    placeholder="e.g., +91 98450 00112"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] focus:bg-white text-sm text-[#14212e]"
                  />
                  <label className="mt-1.5 flex items-center gap-2 text-xs text-[#334155] cursor-pointer min-h-[36px]">
                    <input
                      type="checkbox"
                      data-testid="sos-share-phone-toggle"
                      checked={profile.shareCallbackNumberInSos}
                      onChange={(e) => {
                        setProfileSavedNotice(false);
                        onSaveProfile({
                          ...profile,
                          shareCallbackNumberInSos: e.target.checked,
                        });
                      }}
                      className="w-4 h-4 accent-[#0d7a5f]"
                    />
                    <span className="font-semibold">
                      Share my callback number when I tap SOS
                    </span>
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="sos-profile-medical"
                    className="block text-xs font-bold text-[#334155] mb-1"
                  >
                    Medical or accessibility note (Optional)
                  </label>
                  <input
                    id="sos-profile-medical"
                    type="text"
                    value={profile.medicalOrAccessibilityNote}
                    onChange={(e) => {
                      setProfileSavedNotice(false);
                      onSaveProfile({
                        ...profile,
                        medicalOrAccessibilityNote: e.target.value,
                      });
                    }}
                    placeholder="e.g., Wheelchair user, insulin dependent"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] focus:bg-white text-sm text-[#14212e]"
                  />
                  <label className="mt-1.5 flex items-center gap-2 text-xs text-[#334155] cursor-pointer min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={profile.shareMedicalNoteInSos}
                      onChange={(e) => {
                        setProfileSavedNotice(false);
                        onSaveProfile({
                          ...profile,
                          shareMedicalNoteInSos: e.target.checked,
                        });
                      }}
                      className="w-4 h-4 accent-[#0d7a5f]"
                    />
                    <span className="font-semibold">
                      Share medical / accessibility note during SOS
                    </span>
                  </label>
                </div>

                <div className="pt-1 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    data-testid="sos-profile-confirm-save-btn"
                    onClick={() => {
                      onSaveProfile({ ...profile });
                      setProfileSavedNotice(true);
                    }}
                    className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5"
                  >
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Save profile preferences</span>
                  </button>
                  {profileSavedNotice && (
                    <span className="text-xs font-bold text-[#0d7a5f]">
                      Saved on this device
                    </span>
                  )}
                </div>
              </div>
            </section>

            {/* Trusted Contacts Directory (Reuses existing EmergencyContact list) */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-[#d5dde7] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2
                    className="text-lg font-bold text-[#0f2438]"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {isKn
                      ? 'ನಂಬಿಕಸ್ತ ಸಂಪರ್ಕಗಳು (ಕುಟುಂಬ ಮತ್ತು ಸ್ನೇಹಿತರು)'
                      : 'Trusted Contacts (Family & Friends)'}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#475569] mt-0.5">
                    Reuses your saved ResQ contacts. Choose who receives your SOS and
                    whether they receive your exact location.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="add-trusted-contact-btn"
                  onClick={startAddTrusted}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shrink-0"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add trusted contact</span>
                </button>
              </div>

              <div className="rounded-xl bg-[#fef3c7] border border-[#f59e0b]/45 px-3.5 py-2.5 text-xs text-[#78350f]">
                <strong>Demo notice:</strong> No SMS or notification backend is
                configured yet. Trusted contacts are saved locally on this device
                and are not actually messaged during an SOS.
              </div>

              {(addingTrustedContact || editingContactId) && (
                <div
                  data-testid="trusted-contact-form"
                  className="rounded-xl bg-[#f4f6f9] border border-[#0d7a5f]/40 p-4 space-y-3"
                >
                  <p className="text-sm font-bold text-[#0f2438]">
                    {addingTrustedContact
                      ? 'Add trusted family member or friend'
                      : 'Edit contact & SOS sharing'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label
                        htmlFor="trusted-contact-name"
                        className="block text-xs font-bold text-[#334155] mb-1"
                      >
                        Name *
                      </label>
                      <input
                        id="trusted-contact-name"
                        data-testid="trusted-contact-name-input"
                        type="text"
                        value={contactLabel}
                        onChange={(e) => setContactLabel(e.target.value)}
                        placeholder="e.g., Kavita Gowda"
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="trusted-contact-relation"
                        className="block text-xs font-bold text-[#334155] mb-1"
                      >
                        Relationship
                      </label>
                      <input
                        id="trusted-contact-relation"
                        type="text"
                        value={contactRelationship}
                        onChange={(e) => setContactRelationship(e.target.value)}
                        placeholder="Family, Neighbor, Friend"
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="trusted-contact-phone"
                        className="block text-xs font-bold text-[#334155] mb-1"
                      >
                        Phone number *
                      </label>
                      <input
                        id="trusted-contact-phone"
                        data-testid="trusted-contact-phone-input"
                        type="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+91 98450 11223"
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#0f2438] cursor-pointer min-h-[36px]">
                      <input
                        type="checkbox"
                        checked={contactNotifyOnSos}
                        onChange={(e) => {
                          setContactNotifyOnSos(e.target.checked);
                          if (!e.target.checked) {
                            setContactShareExactLocation(false);
                          }
                        }}
                        className="w-4 h-4 accent-[#0d7a5f]"
                      />
                      <span>Receive my SOS requests</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-[#0f2438] cursor-pointer min-h-[36px]">
                      <input
                        type="checkbox"
                        checked={contactNotifyOnSos && contactShareExactLocation}
                        disabled={!contactNotifyOnSos}
                        onChange={(e) =>
                          setContactShareExactLocation(e.target.checked)
                        }
                        className="w-4 h-4 accent-[#0d7a5f]"
                      />
                      <span>Share exact location during active SOS</span>
                    </label>
                  </div>

                  {contactFormError && (
                    <p className="text-xs font-semibold text-[#c81e1e]">
                      {contactFormError}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingTrustedContact(false);
                        setEditingContactId(null);
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold text-[#475569] hover:bg-[#e2e8f0]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      data-testid="save-trusted-contact-btn"
                      onClick={handleSaveTrustedContact}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Save contact</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                {contacts.map((contact) => {
                  const isPlaceholder =
                    contact.isPlaceholder ||
                    isPlaceholderPhoneNumber(contact.phoneNumber);
                  const isTrusted = Boolean(contact.isTrustedSosContact);
                  const sharesExact = Boolean(contact.shareExactLocationOnSos);

                  return (
                    <div
                      key={contact.id}
                      data-testid={`contact-manage-row-${contact.id}`}
                      className="rounded-xl border border-[#d5dde7] bg-white p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#0f2438]">
                            {contact.label}
                          </p>
                          <p className="text-xs text-[#475569] tabular-nums mt-0.5">
                            {contact.relationship || 'Saved directory contact'} ·{' '}
                            {contact.phoneNumber}
                            {isPlaceholder ? ' · Placeholder' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEditContact(contact)}
                            aria-label={`Edit ${contact.label}`}
                            className="min-h-[40px] px-2.5 py-1.5 rounded-lg border border-[#cbd5e1] hover:bg-[#f4f6f9] text-xs font-bold text-[#0f2438] flex items-center gap-1"
                          >
                            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          {contact.id.startsWith('trusted-') && (
                            <button
                              type="button"
                              onClick={() => handleDeleteTrustedContact(contact.id)}
                              aria-label={`Remove ${contact.label}`}
                              className="min-h-[40px] w-10 rounded-lg border border-[#fca5a5] hover:bg-[#fef2f2] text-[#c81e1e] flex items-center justify-center"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#f1f5f9]">
                        <button
                          type="button"
                          aria-pressed={isTrusted}
                          onClick={() => toggleContactTrusted(contact.id)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                            isTrusted
                              ? 'bg-[#e6f6f1] border-[#0d7a5f] text-[#064e3b]'
                              : 'bg-[#f8fafc] border-[#cbd5e1] text-[#475569]'
                          }`}
                        >
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {isTrusted ? 'Receives SOS: ON' : 'Receive SOS: OFF'}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-pressed={isTrusted && sharesExact}
                          disabled={!isTrusted}
                          onClick={() => toggleContactExactLocation(contact.id)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-45 ${
                            isTrusted && sharesExact
                              ? 'bg-[#eff6ff] border-[#1d4ed8] text-[#1e3a8a]'
                              : 'bg-[#f8fafc] border-[#cbd5e1] text-[#475569]'
                          }`}
                        >
                          <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {isTrusted && sharesExact
                              ? 'Exact location: ON'
                              : 'Exact location: OFF'}
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {isOffline && (
                <p className="text-xs text-[#881313] font-semibold">
                  Offline right now — contact preferences stay saved on this device.
                </p>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
