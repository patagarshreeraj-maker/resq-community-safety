/**
 * Offline-first on-device media store for Resident Hazard Reports.
 * Stores optional report photos and short recorded video clips locally in IndexedDB
 * so residents can reopen their own report details and view their photo/video
 * even without internet and after reloading the app.
 *
 * Media is kept strictly local to this device and private to the resident's report.
 */

const DB_NAME = 'resq_resident_report_media_v1';
const STORE_NAME = 'media_blobs';
const DB_VERSION = 1;

// In-memory fallback for environments where IndexedDB is unavailable (e.g., private mode or Node tests)
const memoryBlobCache = new Map<string, Blob>();

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function createLocalMediaKey(kind: 'photo' | 'video'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `resq-media-${kind}-${Date.now()}-${rand}`;
}

export async function saveLocalReportMediaBlob(
  mediaKey: string,
  blob: Blob
): Promise<boolean> {
  memoryBlobCache.set(mediaKey, blob);
  const db = await openMediaDb();
  if (!db) return true;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(blob, mediaKey);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function loadLocalReportMediaBlob(
  mediaKey: string
): Promise<Blob | null> {
  const cached = memoryBlobCache.get(mediaKey);
  if (cached) return cached;

  const db = await openMediaDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(mediaKey);
      req.onsuccess = () => {
        db.close();
        const result = req.result instanceof Blob ? req.result : null;
        if (result) {
          memoryBlobCache.set(mediaKey, result);
        }
        resolve(result);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function deleteLocalReportMediaBlob(mediaKey: string): Promise<void> {
  memoryBlobCache.delete(mediaKey);
  const db = await openMediaDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(mediaKey);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
