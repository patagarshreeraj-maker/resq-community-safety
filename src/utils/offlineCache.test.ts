import test from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_PLACES } from '../data/sampleMapData';
import type { ShelterPlace } from '../types/emergencyMap';
import {
  buildActiveFailureNotices,
  DEFAULT_PLACEHOLDER_CONTACTS,
  evaluateCacheFreshness,
  isPlaceholderPhoneNumber,
  loadEmergencyContactsFromCache,
  loadShelterDirectoryFromCache,
  OFFLINE_BASEMAP_DISCLAIMER,
  saveEmergencyContactsToCache,
  saveShelterDirectoryToCache,
  STALE_THRESHOLD_MINUTES,
  type KeyValueStorage,
} from './offlineCache';

function createMemoryStorage(): KeyValueStorage {
  const store = new Map<string, string>();
  return {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => {
      store.set(k, v);
    },
  };
}

const sampleShelters = SAMPLE_PLACES.filter(
  (p): p is ShelterPlace => p.category === 'shelters'
);

test('caches and reloads latest shelter directory locally with timestamp', () => {
  const storage = createMemoryStorage();
  const savedAt = new Date('2026-12-16T10:30:00.000Z');

  saveShelterDirectoryToCache(sampleShelters, savedAt, storage);
  const loaded = loadShelterDirectoryFromCache([], storage);

  assert.equal(loaded.shelters.length, sampleShelters.length);
  assert.equal(loaded.savedAtIso, savedAt.toISOString());
});

test('default contacts use editable placeholders with no invented official emergency numbers', () => {
  const storage = createMemoryStorage();
  const loaded = loadEmergencyContactsFromCache(storage);

  assert.equal(loaded.contacts.length, DEFAULT_PLACEHOLDER_CONTACTS.length);
  for (const contact of loaded.contacts) {
    assert.equal(contact.isPlaceholder, true);
    assert.equal(isPlaceholderPhoneNumber(contact.phoneNumber), true);
    assert.ok(!/^\d{3,10}$/.test(contact.phoneNumber.trim()));
  }

  // Editing and persisting a verified contact saves cleanly
  const updated = loaded.contacts.map((c, idx) =>
    idx === 0
      ? {
          ...c,
          label: 'Verified Local Control Room',
          phoneNumber: '+91-836-220-0000',
          isPlaceholder: false,
        }
      : c
  );
  saveEmergencyContactsToCache(updated, new Date('2026-12-16T11:00:00.000Z'), storage);

  const reloaded = loadEmergencyContactsFromCache(storage);
  assert.equal(reloaded.contacts[0].label, 'Verified Local Control Room');
  assert.equal(reloaded.contacts[0].phoneNumber, '+91-836-220-0000');
  assert.equal(reloaded.contacts[0].isPlaceholder, false);
});

test('evaluateCacheFreshness distinguishes fresh cache from stale cache', () => {
  const now = new Date('2026-12-16T12:00:00.000Z');
  const freshIso = new Date(now.getTime() - 12 * 60000).toISOString();
  const staleIso = new Date(
    now.getTime() - (STALE_THRESHOLD_MINUTES + 45) * 60000
  ).toISOString();

  const fresh = evaluateCacheFreshness(freshIso, now);
  assert.equal(fresh.isStale, false);
  assert.equal(fresh.warningMessage, null);
  assert.match(fresh.ageLabel, /12 min ago/);

  const stale = evaluateCacheFreshness(staleIso, now);
  assert.equal(stale.isStale, true);
  assert.ok(stale.warningMessage);
  assert.match(stale.warningMessage!, /may be out of date/i);
});

test('buildActiveFailureNotices covers no internet, missing map key, denied location, stale info, no safe route, and no open shelters', () => {
  const staleFreshness = evaluateCacheFreshness(
    '2026-12-16T08:00:00.000Z',
    new Date('2026-12-16T12:00:00.000Z')
  );

  const noticesAllBlocked = buildActiveFailureNotices({
    isOffline: true,
    hasGoogleMapsKey: false,
    locationPermission: 'denied',
    cacheFreshness: staleFreshness,
    routeStatus: 'no_safe_route',
    openShelterCount: 2,
  });

  const kinds = noticesAllBlocked.map((n) => n.kind);
  assert.ok(kinds.includes('no_internet'));
  assert.ok(kinds.includes('stale_info'));
  assert.ok(kinds.includes('missing_map_key'));
  assert.ok(kinds.includes('denied_location'));
  assert.ok(kinds.includes('no_safe_route'));

  const offlineNotice = noticesAllBlocked.find((n) => n.kind === 'no_internet')!;
  assert.equal(offlineNotice.message, OFFLINE_BASEMAP_DISCLAIMER);
  assert.match(offlineNotice.message, /live Google basemap requires an internet connection/i);

  const noticesNoOpen = buildActiveFailureNotices({
    isOffline: false,
    hasGoogleMapsKey: true,
    locationPermission: 'granted',
    cacheFreshness: evaluateCacheFreshness(
      '2026-12-16T11:55:00.000Z',
      new Date('2026-12-16T12:00:00.000Z')
    ),
    routeStatus: 'no_open_shelters',
    openShelterCount: 0,
  });
  assert.deepEqual(
    noticesNoOpen.map((n) => n.kind),
    ['no_open_shelters']
  );
});
