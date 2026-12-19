import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Edit3,
  Globe,
  Lock,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { AppLanguage, EmergencyContact } from '../types/emergencyMap';
import type {
  AlertAreaSelection,
  VillagePanchayatArea,
} from '../types/emergencyAlerts';
import type { ResidentSosProfile } from '../types/sos';
import { isPlaceholderPhoneNumber } from '../utils/offlineCache';

interface ResidentProfileModalProps {
  isOpen: boolean;
  language: AppLanguage;
  profile: ResidentSosProfile;
  contacts: EmergencyContact[];
  areas: VillagePanchayatArea[];
  areaSelection: AlertAreaSelection;
  onChangeLanguage: (next: AppLanguage) => void;
  onSelectDefaultVillage: (areaId: string) => void;
  onSaveProfile: (nextProfile: ResidentSosProfile) => void;
  onSaveContacts: (nextContacts: EmergencyContact[]) => void;
  onClose: () => void;
}

export function ResidentProfileModal({
  isOpen,
  language,
  profile,
  contacts,
  areas,
  areaSelection,
  onChangeLanguage,
  onSelectDefaultVillage,
  onSaveProfile,
  onSaveContacts,
  onClose,
}: ResidentProfileModalProps) {
  const isKn = language === 'kn';

  const [fullName, setFullName] = useState(profile.fullName);
  const [callbackNumber, setCallbackNumber] = useState(profile.callbackNumber);
  const [medicalNote, setMedicalNote] = useState(
    profile.medicalOrAccessibilityNote
  );
  const [shareName, setShareName] = useState(profile.shareNameInSos);
  const [sharePhone, setSharePhone] = useState(profile.shareCallbackNumberInSos);
  const [shareMedical, setShareMedical] = useState(profile.shareMedicalNoteInSos);
  const [savedBanner, setSavedBanner] = useState(false);

  // Trusted contact inline add/edit state
  const [addingContact, setAddingContact] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactRelation, setContactRelation] = useState('Family');
  const [contactPhone, setContactPhone] = useState('');
  const [contactNotifySos, setContactNotifySos] = useState(true);
  const [contactShareExact, setContactShareExact] = useState(true);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setFullName(profile.fullName);
    setCallbackNumber(profile.callbackNumber);
    setMedicalNote(profile.medicalOrAccessibilityNote);
    setShareName(profile.shareNameInSos);
    setSharePhone(profile.shareCallbackNumberInSos);
    setShareMedical(profile.shareMedicalNoteInSos);
    setSavedBanner(false);
    setAddingContact(false);
    setEditingId(null);
    setContactError(null);
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const trustedContacts = contacts.filter((c) => Boolean(c.isTrustedSosContact));

  const handleSaveProfileDetails = () => {
    onSaveProfile({
      fullName: fullName.trim(),
      callbackNumber: callbackNumber.trim(),
      medicalOrAccessibilityNote: medicalNote.trim(),
      shareNameInSos: shareName,
      shareCallbackNumberInSos: sharePhone,
      shareMedicalNoteInSos: shareMedical,
    });
    setSavedBanner(true);
  };

  const beginAddTrusted = () => {
    setEditingId(null);
    setAddingContact(true);
    setContactName('');
    setContactRelation('Family');
    setContactPhone('');
    setContactNotifySos(true);
    setContactShareExact(true);
    setContactError(null);
  };

  const beginEditContact = (contact: EmergencyContact) => {
    setAddingContact(false);
    setEditingId(contact.id);
    setContactName(contact.label);
    setContactRelation(contact.relationship || 'Family');
    setContactPhone(contact.isPlaceholder ? '' : contact.phoneNumber);
    setContactNotifySos(Boolean(contact.isTrustedSosContact));
    setContactShareExact(Boolean(contact.shareExactLocationOnSos));
    setContactError(null);
  };

  const handleSaveContactForm = () => {
    const cleanName = contactName.trim();
    const cleanPhone = contactPhone.trim();
    if (!cleanName) {
      setContactError(
        isKn
          ? 'ನಂಬಿಕಸ್ತ ವ್ಯಕ್ತಿಯ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.'
          : 'Enter a name for your trusted contact.'
      );
      return;
    }
    if (cleanPhone.length < 3) {
      setContactError(
        isKn
          ? 'ಮಾನ್ಯವಾದ ಫೋನ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.'
          : 'Enter a valid phone number.'
      );
      return;
    }

    const cleanRelation = contactRelation.trim() || 'Family';
    const isPlaceholder = isPlaceholderPhoneNumber(cleanPhone);

    if (addingContact) {
      const next: EmergencyContact = {
        id: `trusted-${Date.now()}`,
        label: cleanName,
        phoneNumber: cleanPhone,
        notes: `${cleanRelation} — saved locally on this device`,
        isPlaceholder,
        isTrustedSosContact: contactNotifySos,
        shareExactLocationOnSos: contactNotifySos && contactShareExact,
        relationship: cleanRelation,
      };
      onSaveContacts([next, ...contacts]);
      setAddingContact(false);
    } else if (editingId) {
      const nextList = contacts.map((c) =>
        c.id === editingId
          ? {
              ...c,
              label: cleanName,
              phoneNumber: cleanPhone,
              isPlaceholder,
              isTrustedSosContact: contactNotifySos,
              shareExactLocationOnSos: contactNotifySos && contactShareExact,
              relationship: cleanRelation,
            }
          : c
      );
      onSaveContacts(nextList);
      setEditingId(null);
    }
    setContactError(null);
  };

  const toggleTrusted = (contactId: string) => {
    onSaveContacts(
      contacts.map((c) => {
        if (c.id !== contactId) return c;
        const nextTrusted = !c.isTrustedSosContact;
        return {
          ...c,
          isTrustedSosContact: nextTrusted,
          shareExactLocationOnSos: nextTrusted
            ? (c.shareExactLocationOnSos ?? true)
            : false,
        };
      })
    );
  };

  const toggleExactLocation = (contactId: string) => {
    onSaveContacts(
      contacts.map((c) => {
        if (c.id !== contactId) return c;
        const nextShare = !c.shareExactLocationOnSos;
        return {
          ...c,
          isTrustedSosContact: nextShare ? true : c.isTrustedSosContact,
          shareExactLocationOnSos: nextShare,
        };
      })
    );
  };

  const handleDeleteContact = (contactId: string) => {
    onSaveContacts(contacts.filter((c) => c.id !== contactId));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="resident-profile-title"
      data-testid="resident-profile-modal"
      className="fixed inset-0 z-50 bg-[#0f2438]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-[#d5dde7] shadow-2xl max-h-[92vh] flex flex-col overflow-hidden text-[#14212e]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0f2438] text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#a7f3d0]">
              <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {isKn
                  ? 'ಈ ಫೋನ್‌ನಲ್ಲಿ ಮಾತ್ರ ಉಳಿಸಲಾಗಿದೆ · ಆಫ್‌ಲೈನ್ ಲಭ್ಯ'
                  : 'Saved on this phone · Always available offline'}
              </span>
            </div>
            <h2
              id="resident-profile-title"
              className="text-lg sm:text-xl font-bold mt-0.5 leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {isKn
                ? 'ನನ್ನ ವಿವರಗಳು ಮತ್ತು ಆದ್ಯತೆಗಳು'
                : 'Resident Profile & Preferences'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close resident profile"
            className="w-11 h-11 rounded-xl bg-white/12 hover:bg-white/22 flex items-center justify-center text-white shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-6">
          {/* 1. Preferred Language & Default Village / Panchayat */}
          <section
            aria-label="Language and default village"
            className="rounded-2xl border border-[#d5dde7] bg-[#f8fafc] p-4 space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Globe
                  className="w-4 h-4 text-[#0d7a5f] shrink-0"
                  aria-hidden="true"
                />
                <h3 className="text-sm sm:text-base font-bold text-[#0f2438]">
                  {isKn ? 'ಆದ್ಯತೆಯ ಭಾಷೆ' : 'Preferred language'}
                </h3>
              </div>
              <p className="text-xs text-[#475569]">
                {isKn
                  ? 'ಎಚ್ಚರಿಕೆಗಳು, ಧ್ವನಿ ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ಮೆನುಗಳಿಗೆ ಬಳಸುವ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
                  : 'Used for alerts, spoken voice guidance, and simple instructions across ResQ.'}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  data-testid="profile-lang-en"
                  aria-pressed={language === 'en'}
                  onClick={() => onChangeLanguage('en')}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border-2 text-sm font-bold transition-colors ${
                    language === 'en'
                      ? 'bg-[#0f2438] text-white border-[#0f2438]'
                      : 'bg-white text-[#0f2438] border-[#cbd5e1] hover:bg-[#edf1f6]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  data-testid="profile-lang-kn"
                  aria-pressed={language === 'kn'}
                  onClick={() => onChangeLanguage('kn')}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border-2 text-sm font-bold transition-colors ${
                    language === 'kn'
                      ? 'bg-[#0f2438] text-white border-[#0f2438]'
                      : 'bg-white text-[#0f2438] border-[#cbd5e1] hover:bg-[#edf1f6]'
                  }`}
                >
                  ಕನ್ನಡ (Kannada)
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-[#e2e8f0] space-y-2">
              <div className="flex items-center gap-2">
                <MapPin
                  className="w-4 h-4 text-[#0d7a5f] shrink-0"
                  aria-hidden="true"
                />
                <label
                  htmlFor="profile-default-village-select"
                  className="text-sm sm:text-base font-bold text-[#0f2438]"
                >
                  {isKn
                    ? 'ಮುಖ್ಯ ಗ್ರಾಮ / ಗ್ರಾಮ ಪಂಚಾಯತ್'
                    : 'Default Village / Gram Panchayat'}
                </label>
              </div>
              <p className="text-xs text-[#475569]">
                {isKn
                  ? 'ತುರ್ತು ಎಚ್ಚರಿಕೆಗಳ ಇನ್‌ಬಾಕ್ಸ್ ಪೂರ್ವನಿಯೋಜಿತವಾಗಿ ಈ ಗ್ರಾಮದ ಎಚ್ಚರಿಕೆಗಳನ್ನು ತೋರಿಸುತ್ತದೆ. ಸ್ಥಳ ಅನುಮತಿ ಇಲ್ಲದಿದ್ದರೂ ಇದು ಕೆಲಸ ಮಾಡುತ್ತದೆ.'
                  : 'Your Emergency Alerts inbox shows alerts for this village/Panchayat by default — works even if location permission is off.'}
              </p>
              <select
                id="profile-default-village-select"
                data-testid="profile-default-village-select"
                value={areaSelection.primaryAreaId}
                onChange={(e) => onSelectDefaultVillage(e.target.value)}
                className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border border-[#cbd5e1] bg-white text-sm font-semibold text-[#0f2438] focus:outline-none focus:border-2 focus:border-[#0f2438]"
              >
                {areas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {isKn
                      ? `${area.nameKn} (${area.panchayatKn})`
                      : `${area.nameEn} — ${area.panchayatEn}`}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* 2. Resident Name, Callback Number & Opt-In SOS Sharing */}
          <section
            aria-label="Resident name and callback details"
            className="rounded-2xl border border-[#d5dde7] bg-white p-4 space-y-3.5"
          >
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[#0f2438]">
                {isKn
                  ? 'ನಿಮ್ಮ ಹೆಸರು ಮತ್ತು ಕರೆ ಸಂಖ್ಯೆ'
                  : 'Your Name & Callback Number'}
              </h3>
              <p className="text-xs text-[#475569] mt-0.5 leading-relaxed">
                {isKn
                  ? 'ನೀವು ಆಯ್ಕೆ ಮಾಡಿದ ವಿವರಗಳನ್ನು ಮಾತ್ರ SOS ವಿನಂತಿಯಲ್ಲಿ ಸೇರಿಸಲಾಗುತ್ತದೆ.'
                  : 'Only the details you switch ON below are included when you tap SOS.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="profile-resident-name"
                  className="block text-xs font-bold text-[#334155] mb-1"
                >
                  {isKn ? 'ಪೂರ್ಣ ಹೆಸರು' : 'Your name'}
                </label>
                <input
                  id="profile-resident-name"
                  data-testid="profile-resident-name-input"
                  type="text"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setSavedBanner(false);
                  }}
                  placeholder={isKn ? 'ಉದಾ: ಕವಿತಾ ಪಾಟೀಲ್' : 'e.g., Kavita Patil'}
                  className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] focus:bg-white text-sm text-[#14212e]"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-resident-phone"
                  className="block text-xs font-bold text-[#334155] mb-1"
                >
                  {isKn ? 'ಮರಳಿ ಕರೆ ಮಾಡುವ ಸಂಖ್ಯೆ' : 'Callback phone number'}
                </label>
                <input
                  id="profile-resident-phone"
                  data-testid="profile-resident-phone-input"
                  type="tel"
                  value={callbackNumber}
                  onChange={(e) => {
                    setCallbackNumber(e.target.value);
                    setSavedBanner(false);
                  }}
                  placeholder="e.g., +91 98450 00000"
                  className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] focus:bg-white text-sm text-[#14212e]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="profile-medical-note"
                className="block text-xs font-bold text-[#334155] mb-1"
              >
                {isKn
                  ? 'ವೈದ್ಯಕೀಯ ಅಥವಾ ಸಹಾಯ ಟಿಪ್ಪಣಿ (ಐಚ್ಛಿಕ)'
                  : 'Medical or accessibility note (Optional)'}
              </label>
              <input
                id="profile-medical-note"
                type="text"
                value={medicalNote}
                onChange={(e) => {
                  setMedicalNote(e.target.value);
                  setSavedBanner(false);
                }}
                placeholder={
                  isKn
                    ? 'ಉದಾ: ಹಿರಿಯ ನಾಗರಿಕರು, ವೀಲ್‌ಚೇರ್ ಅಗತ್ಯ'
                    : 'e.g., Elderly parent, uses wheelchair, needs insulin'
                }
                className="w-full min-h-[48px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] bg-[#f8fafc] focus:bg-white text-sm text-[#14212e]"
              />
            </div>

            <div className="rounded-xl bg-[#f4f6f9] border border-[#e2e8f0] p-3 space-y-2">
              <p className="text-xs font-bold text-[#0f2438]">
                {isKn
                  ? 'SOS ಸಮಯದಲ್ಲಿ ಏನು ಹಂಚಿಕೊಳ್ಳಬೇಕು:'
                  : 'Choose what to share during an SOS:'}
              </p>
              <label className="flex items-center gap-3 min-h-[40px] cursor-pointer text-xs sm:text-sm text-[#14212e]">
                <input
                  type="checkbox"
                  checked={shareName}
                  onChange={(e) => {
                    setShareName(e.target.checked);
                    setSavedBanner(false);
                  }}
                  className="w-5 h-5 accent-[#0d7a5f] rounded"
                />
                <span>{isKn ? 'ನನ್ನ ಹೆಸರು ಹಂಚಿಕೊಳ್ಳಿ' : 'Share my name'}</span>
              </label>
              <label className="flex items-center gap-3 min-h-[40px] cursor-pointer text-xs sm:text-sm text-[#14212e]">
                <input
                  type="checkbox"
                  checked={sharePhone}
                  onChange={(e) => {
                    setSharePhone(e.target.checked);
                    setSavedBanner(false);
                  }}
                  className="w-5 h-5 accent-[#0d7a5f] rounded"
                />
                <span>
                  {isKn
                    ? 'ನನ್ನ ಕರೆ ಸಂಖ್ಯೆ ಹಂಚಿಕೊಳ್ಳಿ'
                    : 'Share my callback phone number'}
                </span>
              </label>
              <label className="flex items-center gap-3 min-h-[40px] cursor-pointer text-xs sm:text-sm text-[#14212e]">
                <input
                  type="checkbox"
                  checked={shareMedical}
                  onChange={(e) => {
                    setShareMedical(e.target.checked);
                    setSavedBanner(false);
                  }}
                  className="w-5 h-5 accent-[#0d7a5f] rounded"
                />
                <span>
                  {isKn
                    ? 'ವೈದ್ಯಕೀಯ / ಸಹಾಯ ಟಿಪ್ಪಣಿ ಹಂಚಿಕೊಳ್ಳಿ'
                    : 'Share my medical / accessibility note'}
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                data-testid="profile-save-btn"
                onClick={handleSaveProfileDetails}
                className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-sm font-bold flex items-center gap-2 shadow-xs"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>{isKn ? 'ವಿವರಗಳನ್ನು ಉಳಿಸಿ' : 'Save my details'}</span>
              </button>
              {savedBanner && (
                <span
                  role="status"
                  data-testid="profile-saved-confirmation"
                  className="text-xs sm:text-sm font-bold text-[#0d7a5f]"
                >
                  {isKn
                    ? 'ಈ ಸಾಧನದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.'
                    : 'Saved on this device.'}
                </span>
              )}
            </div>
          </section>

          {/* 3. Trusted SOS Contacts */}
          <section
            aria-label="Trusted SOS contacts"
            className="rounded-2xl border border-[#d5dde7] bg-white p-4 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#0f2438] flex items-center gap-2">
                  <Users
                    className="w-4 h-4 text-[#0d7a5f] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {isKn
                      ? `ನಂಬಿಕಸ್ತ SOS ಸಂಪರ್ಕಗಳು (${trustedContacts.length})`
                      : `Trusted SOS Contacts (${trustedContacts.length})`}
                  </span>
                </h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  {isKn
                    ? 'ಯಾರಿಗೆ SOS ಮತ್ತು ನಿಖರ ಸ್ಥಳ ಕಳುಹಿಸಬೇಕು ಎಂಬುದನ್ನು ಆಯ್ಕೆಮಾಡಿ.'
                    : 'Choose which family members or friends should receive your SOS and exact location.'}
                </p>
              </div>
              <button
                type="button"
                data-testid="profile-add-trusted-contact-btn"
                onClick={beginAddTrusted}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>{isKn ? 'ಸಂಪರ್ಕ ಸೇರಿಸಿ' : 'Add trusted contact'}</span>
              </button>
            </div>

            {trustedContacts.length === 0 && (
              <div
                data-testid="profile-no-trusted-contacts-notice"
                className="rounded-xl bg-[#fef3c7] border border-[#f59e0b]/50 p-3 text-xs sm:text-sm text-[#78350f]"
              >
                <p className="font-bold">
                  {isKn
                    ? 'ಇನ್ನೂ ಯಾವುದೇ ನಂಬಿಕಸ್ತ SOS ಸಂಪರ್ಕ ಆಯ್ಕೆಯಾಗಿಲ್ಲ'
                    : 'No trusted SOS contacts selected yet'}
                </p>
                <p className="mt-0.5">
                  {isKn
                    ? 'ನೀವು ಈಗಲೂ SOS ಮತ್ತು 112 ಕರೆ ಬಳಸಬಹುದು, ಆದರೆ ಕುಟುಂಬದವರನ್ನು ಸೇರಿಸುವುದು ಒಳ್ಳೆಯದು.'
                    : 'You can still use SOS and Call 112 without contacts, or add a family member or neighbor below.'}
                </p>
              </div>
            )}

            {(addingContact || editingId) && (
              <div
                data-testid="profile-contact-form"
                className="rounded-xl bg-[#f4f6f9] border border-[#0d7a5f]/40 p-3.5 space-y-3"
              >
                <p className="text-sm font-bold text-[#0f2438]">
                  {addingContact
                    ? isKn
                      ? 'ಹೊಸ ನಂಬಿಕಸ್ತ ಸಂಪರ್ಕ'
                      : 'Add trusted contact'
                    : isKn
                      ? 'ಸಂಪರ್ಕ ತಿದ್ದುಪಡಿ'
                      : 'Edit contact'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Name (e.g., Ramesh)"
                    aria-label="Trusted contact name"
                    className="min-h-[46px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm"
                  />
                  <input
                    type="text"
                    value={contactRelation}
                    onChange={(e) => setContactRelation(e.target.value)}
                    placeholder="Relation (e.g., Brother)"
                    aria-label="Trusted contact relationship"
                    className="min-h-[46px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm"
                  />
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="Phone number"
                    aria-label="Trusted contact phone"
                    className="min-h-[46px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-4 text-xs sm:text-sm">
                  <label className="flex items-center gap-2 min-h-[38px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contactNotifySos}
                      onChange={(e) => setContactNotifySos(e.target.checked)}
                      className="w-5 h-5 accent-[#0d7a5f]"
                    />
                    <span className="font-semibold">Receive SOS alerts</span>
                  </label>
                  <label className="flex items-center gap-2 min-h-[38px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contactNotifySos && contactShareExact}
                      disabled={!contactNotifySos}
                      onChange={(e) => setContactShareExact(e.target.checked)}
                      className="w-5 h-5 accent-[#0d7a5f]"
                    />
                    <span className="font-semibold">Share exact SOS pin</span>
                  </label>
                </div>
                {contactError && (
                  <p className="text-xs font-bold text-[#c81e1e]">
                    {contactError}
                  </p>
                )}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAddingContact(false);
                      setEditingId(null);
                      setContactError(null);
                    }}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold text-[#475569] hover:bg-[#e2e8f0]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    data-testid="profile-save-contact-btn"
                    onClick={handleSaveContactForm}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Save contact</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {contacts.map((contact) => {
                const isTrusted = Boolean(contact.isTrustedSosContact);
                const sharesPin = Boolean(contact.shareExactLocationOnSos);
                return (
                  <div
                    key={contact.id}
                    className={`rounded-xl border p-3 space-y-2 ${
                      isTrusted
                        ? 'border-[#86efac] bg-[#f0fdf4]/70'
                        : 'border-[#e2e8f0] bg-[#f8fafc]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#0f2438] truncate">
                          {contact.label}
                          {contact.relationship ? (
                            <span className="font-medium text-[#475569]">
                              {' '}
                              · {contact.relationship}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-[#475569] flex items-center gap-1.5 mt-0.5 tabular-nums">
                          <Phone
                            className="w-3.5 h-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{contact.phoneNumber}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => beginEditContact(contact)}
                          aria-label={`Edit ${contact.label}`}
                          className="w-10 h-10 rounded-lg border border-[#cbd5e1] bg-white hover:bg-[#f4f6f9] flex items-center justify-center text-[#0f2438]"
                        >
                          <Edit3 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        {!contact.id.startsWith('contact-') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteContact(contact.id)}
                            aria-label={`Remove ${contact.label}`}
                            className="w-10 h-10 rounded-lg border border-[#fca5a5] bg-white hover:bg-[#fef2f2] flex items-center justify-center text-[#c81e1e]"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        aria-pressed={isTrusted}
                        onClick={() => toggleTrusted(contact.id)}
                        className={`min-h-[38px] px-3 py-1 rounded-lg border text-xs font-bold transition-colors ${
                          isTrusted
                            ? 'bg-[#0d7a5f] text-white border-[#0d7a5f]'
                            : 'bg-white text-[#334155] border-[#cbd5e1]'
                        }`}
                      >
                        {isTrusted ? 'Receives SOS: On' : 'Receives SOS: Off'}
                      </button>
                      {isTrusted && (
                        <button
                          type="button"
                          aria-pressed={sharesPin}
                          onClick={() => toggleExactLocation(contact.id)}
                          className={`min-h-[38px] px-3 py-1 rounded-lg border text-xs font-bold transition-colors ${
                            sharesPin
                              ? 'bg-[#0f2438] text-white border-[#0f2438]'
                              : 'bg-white text-[#334155] border-[#cbd5e1]'
                          }`}
                        >
                          {sharesPin
                            ? 'Exact SOS location: On'
                            : 'Exact SOS location: Off'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4. Clear Plain-Language Permissions & Privacy Explanation */}
          <section
            aria-label="How ResQ uses permissions"
            data-testid="profile-permissions-guide"
            className="rounded-2xl border border-[#bfdbfe] bg-[#eff6ff] p-4 space-y-3"
          >
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="w-5 h-5 text-[#1d4ed8] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#1e3a8a]">
                  {isKn
                    ? 'ResQ ಯಾವಾಗ ಅನುಮತಿಗಳನ್ನು ಕೇಳುತ್ತದೆ?'
                    : 'When ResQ asks for permissions'}
                </h3>
                <p className="text-xs sm:text-sm text-[#1e3a8a]/90 mt-0.5 leading-relaxed">
                  {isKn
                    ? 'ಆ್ಯಪ್ ತೆರೆದ ತಕ್ಷಣ ಯಾವುದೇ ಅನುಮತಿ ಕೇಳಲಾಗುವುದಿಲ್ಲ. ನೀವು ಸಂಬಂಧಿಸಿದ ಸೌಲಭ್ಯವನ್ನು ಬಳಸಿದಾಗ ಮಾತ್ರ ಅನುಮತಿ ಕೇಳಲಾಗುತ್ತದೆ.'
                    : 'ResQ never asks for permissions at startup. It asks only at the moment you tap a feature that needs it, and always gives a manual fallback.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
              <div className="rounded-xl bg-white/90 border border-[#bfdbfe] p-3 space-y-1">
                <p className="font-bold text-[#0f2438] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#0d7a5f]" aria-hidden="true" />
                  <span>{isKn ? 'ಸ್ಥಳ (Location)' : 'Location'}</span>
                </p>
                <p className="text-xs text-[#334155] leading-relaxed">
                  {isKn
                    ? 'ನಕ್ಷೆ ಮಾರ್ಗ, ಅಪಾಯ ವರದಿ ಅಥವಾ SOS ಒತ್ತಿದಾಗ ಮಾತ್ರ. ನಿರಾಕರಿಸಿದರೂ ಕೈಯಾರೆ ಪಿನ್ ಅಥವಾ ಗ್ರಾಮ ಆಯ್ಕೆ ಮಾಡಬಹುದು. SOS ಮುಗಿದ ತಕ್ಷಣ ನಿಖರ ಸ್ಥಳ ಅಳಿಸಲಾಗುತ್ತದೆ.'
                    : 'Asked only when you tap "My location", "Start Navigation", "Use my location" in a hazard report, or SOS. If denied, you can always pick your village or place a pin manually. Exact SOS location stops when resolved or cancelled.'}
                </p>
              </div>

              <div className="rounded-xl bg-white/90 border border-[#bfdbfe] p-3 space-y-1">
                <p className="font-bold text-[#0f2438] flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#0d7a5f]" aria-hidden="true" />
                  <span>{isKn ? 'ಸಂಪರ್ಕಗಳು (Contacts)' : 'Contacts'}</span>
                </p>
                <p className="text-xs text-[#334155] leading-relaxed">
                  {isKn
                    ? 'ResQ ನಿಮ್ಮ ಫೋನ್‌ಬುಕ್ ಅನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಓದುವುದಿಲ್ಲ. ನೀವು ಸೇರಿಸಿದ ನಂಬಿಕಸ್ತ ಸಂಪರ್ಕಗಳನ್ನು ಮಾತ್ರ ಸ್ಥಳೀಯವಾಗಿ ಉಳಿಸಲಾಗುತ್ತದೆ.'
                    : 'ResQ never reads your full phonebook in the background. You enter or edit trusted contacts yourself and choose individually who receives an SOS and exact pin.'}
                </p>
              </div>

              <div className="rounded-xl bg-white/90 border border-[#bfdbfe] p-3 space-y-1">
                <p className="font-bold text-[#0f2438] flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-[#0d7a5f]" aria-hidden="true" />
                  <span>{isKn ? 'ಫೋಟೋಗಳು (Photos)' : 'Photos'}</span>
                </p>
                <p className="text-xs text-[#334155] leading-relaxed">
                  {isKn
                    ? 'ಅಪಾಯ ವರದಿಯಲ್ಲಿ ನೀವು ಫೋಟೋ ಆಯ್ಕೆ ಮಾಡಿದಾಗ ಮಾತ್ರ. ಪರಿಶೀಲಕರು ಅನುಮೋದಿಸುವವರೆಗೆ ಫೋಟೋ ಸಾರ್ವಜನಿಕ ನಕ್ಷೆಯಲ್ಲಿ ಕಾಣಿಸುವುದಿಲ್ಲ.'
                    : 'Asked only if you attach an optional photo inside "Report a hazard". Photos stay private to your report and are never shown publicly on the map.'}
                </p>
              </div>

              <div className="rounded-xl bg-white/90 border border-[#bfdbfe] p-3 space-y-1">
                <p className="font-bold text-[#0f2438] flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-[#0d7a5f]" aria-hidden="true" />
                  <span>
                    {isKn ? 'ವೀಡಿಯೊ ಕ್ಲಿಪ್‌ಗಳು (Videos)' : 'Recorded video clips'}
                  </span>
                </p>
                <p className="text-xs text-[#334155] leading-relaxed">
                  {isKn
                    ? 'ಅಪಾಯ ವರದಿಯಲ್ಲಿ ಸಣ್ಣ ರೆಕಾರ್ಡ್ ಕ್ಲಿಪ್ ಸೇರಿಸಿದಾಗ ಮಾತ್ರ (ಲೈವ್ ಸ್ಟ್ರೀಮಿಂಗ್ ಅಲ್ಲ). ನಿಮ್ಮ ವರದಿಗೆ ಮಾತ್ರ ಖಾಸಗಿಯಾಗಿ ಉಳಿಯುತ್ತದೆ.'
                    : 'Asked only if you record or attach a short optional video clip inside "Report a hazard" (never live streaming). Kept private to your report until approved by an authorized reviewer.'}
                </p>
              </div>
            </div>

            <p className="text-xs font-semibold text-[#1e3a8a] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {isKn
                  ? 'ಪ್ರಸ್ತುತ ಸ್ಥಳೀಯ ಪ್ರದರ್ಶನ ಮೋಡ್ — ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಈ ಫೋನ್‌ನಲ್ಲಿ ಮಾತ್ರ ಉಳಿಯುತ್ತದೆ.'
                  : 'Local demo mode active — your profile and contacts stay on this device only (no server connected).'}
              </span>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
