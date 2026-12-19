import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BedDouble,
  Check,
  Clock,
  Edit3,
  HardDrive,
  Info,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  CachedContactsDirectory,
  CachedShelterDirectory,
  CacheFreshness,
  EmergencyContact,
  FailureStateNotice,
} from '../types/emergencyMap';
import {
  isPlaceholderPhoneNumber,
  OFFLINE_BASEMAP_DISCLAIMER,
} from '../utils/offlineCache';

interface OfflineDirectoryModalProps {
  isOpen: boolean;
  isOffline: boolean;
  cachedShelters: CachedShelterDirectory;
  cachedContacts: CachedContactsDirectory;
  shelterFreshness: CacheFreshness;
  contactsFreshness: CacheFreshness;
  activeNotices: FailureStateNotice[];
  simulateOffline: boolean;
  simulateStaleCache: boolean;
  simulateAllSheltersFull: boolean;
  simulateMissingMapKey: boolean;
  onRefreshCache: () => void;
  onSaveContacts: (nextContacts: EmergencyContact[]) => void;
  onResetContacts: () => void;
  onToggleSimulateOffline: () => void;
  onToggleSimulateStale: () => void;
  onToggleSimulateAllFull: () => void;
  onToggleSimulateMissingKey: () => void;
  onResetAllSimulations: () => void;
  onOpenManualStart: () => void;
  onOpenResidentProfile?: () => void;
  onClose: () => void;
}

export function OfflineDirectoryModal({
  isOpen,
  isOffline,
  cachedShelters,
  cachedContacts,
  shelterFreshness,
  contactsFreshness,
  activeNotices,
  simulateOffline,
  simulateStaleCache,
  simulateAllSheltersFull,
  simulateMissingMapKey,
  onRefreshCache,
  onSaveContacts,
  onResetContacts,
  onToggleSimulateOffline,
  onToggleSimulateStale,
  onToggleSimulateAllFull,
  onToggleSimulateMissingKey,
  onResetAllSimulations,
  onOpenManualStart,
  onOpenResidentProfile,
  onClose,
}: OfflineDirectoryModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [addingContact, setAddingContact] = useState(false);

  if (!isOpen) return null;

  const beginEdit = (contact: EmergencyContact) => {
    setAddingContact(false);
    setEditingId(contact.id);
    setEditLabel(contact.label);
    setEditPhone(contact.isPlaceholder ? '' : contact.phoneNumber);
    setEditNotes(contact.notes);
  };

  const beginAdd = () => {
    setEditingId(null);
    setAddingContact(true);
    setEditLabel('');
    setEditPhone('');
    setEditNotes('');
  };

  const handleSaveEdit = () => {
    const cleanLabel = editLabel.trim();
    const cleanPhone = editPhone.trim();
    if (!cleanLabel) return;

    const finalPhone = cleanPhone || '[Add verified local phone number]';
    const isPlaceholder = isPlaceholderPhoneNumber(finalPhone);

    if (addingContact) {
      const next: EmergencyContact = {
        id: `contact-${Date.now()}`,
        label: cleanLabel,
        phoneNumber: finalPhone,
        notes: editNotes.trim() || 'Added locally on this device.',
        isPlaceholder,
      };
      onSaveContacts([...cachedContacts.contacts, next]);
      setAddingContact(false);
    } else if (editingId) {
      const nextList = cachedContacts.contacts.map((c) =>
        c.id === editingId
          ? {
              ...c,
              label: cleanLabel,
              phoneNumber: finalPhone,
              notes: editNotes.trim() || c.notes,
              isPlaceholder,
            }
          : c
      );
      onSaveContacts(nextList);
      setEditingId(null);
    }
  };

  const anySimActive =
    simulateOffline ||
    simulateStaleCache ||
    simulateAllSheltersFull ||
    simulateMissingMapKey;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-directory-title"
      data-testid="offline-directory-modal"
      className="fixed inset-0 z-50 bg-[#0f2438]/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-[#d5dde7] shadow-2xl max-h-[90vh] flex flex-col overflow-hidden text-[#14212e]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0f2438] text-white flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#a7f3d0]">
              <HardDrive className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Saved on this phone · Works without internet</span>
            </div>
            <h2
              id="offline-directory-title"
              className="text-lg sm:text-xl font-bold mt-0.5 leading-snug"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Saved Shelters & Emergency Numbers
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close offline directory"
            className="w-11 h-11 rounded-xl bg-white/12 hover:bg-white/22 flex items-center justify-center text-white shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          {/* Mandatory Offline Basemap Disclaimer */}
          <div className="rounded-xl bg-[#eff6ff] border border-[#bfdbfe] p-3.5 flex items-start gap-3">
            <Info
              className="w-5 h-5 text-[#1d4ed8] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-xs sm:text-sm text-[#1e3a8a] space-y-1">
              <p className="font-bold">What works without internet</p>
              <p className="leading-relaxed">{OFFLINE_BASEMAP_DISCLAIMER}</p>
            </div>
          </div>

          {/* Active Plain-Language Failure / Status Notices */}
          {activeNotices.length > 0 && (
            <section aria-label="Active status and failure notices" className="space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569]">
                Important alerts right now
              </h3>
              <div className="space-y-2">
                {activeNotices.map((notice) => {
                  const style =
                    notice.severity === 'danger'
                      ? 'bg-[#fef2f2] border-[#fca5a5] text-[#881313]'
                      : notice.severity === 'warning'
                        ? 'bg-[#fef3c7] border-[#f59e0b]/50 text-[#78350f]'
                        : 'bg-[#f4f6f9] border-[#cbd5e1] text-[#0f2438]';

                  return (
                    <div
                      key={notice.kind}
                      data-testid={`failure-notice-${notice.kind}`}
                      className={`rounded-xl border p-3.5 text-xs sm:text-sm flex items-start gap-2.5 ${style}`}
                    >
                      {notice.kind === 'no_internet' ? (
                        <WifiOff className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : notice.severity === 'danger' ? (
                        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-bold leading-snug">{notice.title}</p>
                        <p className="mt-0.5 leading-relaxed opacity-95">{notice.message}</p>
                        {notice.kind === 'denied_location' && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenManualStart();
                            }}
                            className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-current/30 text-xs font-bold"
                          >
                            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pick starting place manually</span>
                          </button>
                        )}
                        {notice.kind === 'no_trusted_contacts' &&
                          onOpenResidentProfile && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenResidentProfile();
                              }}
                              className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-current/30 text-xs font-bold"
                            >
                              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Set up trusted contacts</span>
                            </button>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Section 1: Locally Cached Shelter Directory */}
          <section aria-label="Saved shelter directory" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3
                  className="text-base font-bold text-[#0f2438]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Saved Shelters ({cachedShelters.shelters.length})
                </h3>
                <p className="text-xs text-[#475569] flex items-center gap-1.5 mt-0.5">
                  <Clock className="w-3.5 h-3.5 text-[#0d7a5f] shrink-0" aria-hidden="true" />
                  <span>
                    Saved at {shelterFreshness.formattedTime} ({shelterFreshness.ageLabel})
                  </span>
                </p>
              </div>

              <button
                type="button"
                onClick={onRefreshCache}
                disabled={isOffline}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] disabled:bg-[#cbd5e1] disabled:text-[#475569] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isOffline ? 'Need internet to update' : 'Refresh saved copy'}</span>
              </button>
            </div>

            {shelterFreshness.isStale && shelterFreshness.warningMessage && (
              <div
                role="status"
                data-testid="stale-shelter-warning"
                className="rounded-xl bg-[#fef3c7] border border-[#f59e0b]/50 px-3.5 py-2.5 text-xs sm:text-sm text-[#78350f] flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
                <p className="font-semibold leading-snug">{shelterFreshness.warningMessage}</p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {cachedShelters.shelters.map((shelter) => {
                const isOpenShelter =
                  shelter.status === 'open' && shelter.availableBeds > 0;
                return (
                  <div
                    key={shelter.id}
                    className="rounded-xl border border-[#d5dde7] bg-[#f4f6f9] p-3.5 text-xs sm:text-sm space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-sm text-[#0f2438] leading-snug">
                        {shelter.name}
                      </p>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          isOpenShelter ? 'text-[#0d7a5f]' : 'text-[#64748b]'
                        }`}
                      >
                        {isOpenShelter ? 'OPEN' : 'FULL'}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569]">{shelter.address}</p>
                    <p className="font-bold text-[#0f2438] flex items-center gap-1.5 tabular-nums text-xs sm:text-sm">
                      <BedDouble className="w-4 h-4 text-[#0d7a5f]" aria-hidden="true" />
                      <span>
                        {shelter.availableBeds} of {shelter.totalBeds} beds ready
                      </span>
                    </p>
                    <p className="text-xs text-[#475569] leading-snug">
                      {shelter.supplies.join(' · ')}
                    </p>
                    <p className="text-[11px] text-[#78350f] font-semibold">
                      {shelter.lastUpdated} · Demo data
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 2: Editable Local Emergency Contacts */}
          <section aria-label="Editable local emergency contacts" className="space-y-3 pt-3 border-t border-[#e2e8f0]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3
                  className="text-base font-bold text-[#0f2438]"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Emergency Phone Numbers
                </h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Editable placeholders — add your verified local numbers · {contactsFreshness.ageLabel}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={beginAdd}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0f2438] hover:bg-[#1b3652] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add number</span>
                </button>
                <button
                  type="button"
                  onClick={onResetContacts}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-[#cbd5e1] hover:bg-[#f4f6f9] text-[#475569] text-xs font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Add / Edit Contact Form */}
            {(addingContact || editingId) && (
              <div
                data-testid="contact-editor-form"
                className="rounded-xl bg-[#f4f6f9] border border-[#0d7a5f]/40 p-4 space-y-3"
              >
                <p className="text-sm font-bold text-[#0f2438]">
                  {addingContact ? 'Add verified local number' : 'Edit emergency contact'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="contact-label-input"
                      className="block text-xs font-bold text-[#475569] mb-1"
                    >
                      Name
                    </label>
                    <input
                      id="contact-label-input"
                      type="text"
                      value={editLabel}
                      onChange={(e) => setEditLabel(e.target.value)}
                      placeholder="e.g. City Flood Helpline"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm text-[#14212e]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-phone-input"
                      className="block text-xs font-bold text-[#475569] mb-1"
                    >
                      Verified phone number
                    </label>
                    <input
                      id="contact-phone-input"
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Enter verified local number"
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm text-[#14212e]"
                    />
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="contact-notes-input"
                    className="block text-xs font-bold text-[#475569] mb-1"
                  >
                    Note
                  </label>
                  <input
                    id="contact-notes-input"
                    type="text"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Hours, language, or help type"
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#cbd5e1] bg-white text-sm text-[#14212e]"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setAddingContact(false);
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#475569] hover:bg-[#e2e8f0]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0d7a5f] hover:bg-[#09614b] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Save contact</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {cachedContacts.contacts.map((contact) => {
                const isPlaceholder =
                  contact.isPlaceholder ||
                  isPlaceholderPhoneNumber(contact.phoneNumber);
                return (
                  <div
                    key={contact.id}
                    className="rounded-xl border border-[#d5dde7] bg-white p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm sm:text-base font-bold text-[#0f2438]">
                          {contact.label}
                        </p>
                        {isPlaceholder && (
                          <span className="text-[11px] font-bold text-[#b45309]">
                            · Editable placeholder
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-sm font-bold mt-1 tabular-nums flex items-center gap-1.5 ${
                          isPlaceholder ? 'text-[#78350f]' : 'text-[#0d7a5f]'
                        }`}
                      >
                        <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                        {isPlaceholder ? (
                          <span>{contact.phoneNumber}</span>
                        ) : (
                          <a
                            href={`tel:${contact.phoneNumber.replace(/[^+\d]/g, '')}`}
                            className="underline hover:text-[#0f2438]"
                          >
                            {contact.phoneNumber}
                          </a>
                        )}
                      </p>
                      <p className="text-xs text-[#475569] mt-1 leading-snug">
                        {contact.notes}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => beginEdit(contact)}
                      aria-label={`Edit ${contact.label}`}
                      className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#cbd5e1] hover:bg-[#f4f6f9] text-xs font-bold text-[#0f2438] flex items-center gap-1.5 shrink-0"
                    >
                      <Edit3 className="w-4 h-4" aria-hidden="true" />
                      <span>Edit</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Section 3: Quietly Separated Student Demo Failure-State Tests */}
          <section
            aria-label="Test offline and failure states"
            className="pt-3 border-t border-[#e2e8f0] space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                  Student demo test switches
                </h3>
                <p className="text-xs text-[#475569] mt-0.5">
                  Test how ResQ reacts when internet drops, saved data gets old, or all shelters fill up.
                </p>
              </div>
              {anySimActive && (
                <button
                  type="button"
                  onClick={onResetAllSimulations}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#0d7a5f] text-[#0d7a5f] text-xs font-bold shrink-0"
                >
                  Reset tests
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onToggleSimulateOffline}
                aria-pressed={simulateOffline}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  simulateOffline
                    ? 'bg-[#c81e1e] border-[#c81e1e] text-white'
                    : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
                }`}
              >
                {simulateOffline ? 'Offline simulated (On)' : 'Simulate no internet'}
              </button>

              <button
                type="button"
                onClick={onToggleSimulateStale}
                aria-pressed={simulateStaleCache}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  simulateStaleCache
                    ? 'bg-[#b45309] border-[#b45309] text-white'
                    : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
                }`}
              >
                {simulateStaleCache ? 'Stale data simulated (On)' : 'Simulate stale saved data'}
              </button>

              <button
                type="button"
                onClick={onToggleSimulateAllFull}
                aria-pressed={simulateAllSheltersFull}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  simulateAllSheltersFull
                    ? 'bg-[#c81e1e] border-[#c81e1e] text-white'
                    : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
                }`}
              >
                {simulateAllSheltersFull
                  ? 'All shelters full (On)'
                  : 'Simulate all shelters full'}
              </button>

              <button
                type="button"
                onClick={onToggleSimulateMissingKey}
                aria-pressed={simulateMissingMapKey}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  simulateMissingMapKey
                    ? 'bg-[#0f2438] border-[#0f2438] text-white'
                    : 'bg-white border-[#cbd5e1] text-[#0f2438] hover:bg-[#f4f6f9]'
                }`}
              >
                {simulateMissingMapKey
                  ? 'Missing map key (On)'
                  : 'Simulate missing map key'}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
