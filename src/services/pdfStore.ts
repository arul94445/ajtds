/**
 * IndexedDB PDF storage storing independent copied byte arrays (Uint8Array / Blob).
 * Every write explicitly awaits transaction completion (`tx.oncomplete`) so files
 * persist reliably across logout, refresh, and original file deletion.
 */

const DB_NAME = 'tds_portal_pdfs_v1';
const DB_VERSION = 1;
const STORE_NAME = 'pdf_blobs';

interface StoredPdfEntry {
  id: string;
  fileName: string;
  mimeType: 'application/pdf';
  bytes: Uint8Array;
  savedAt: string;
}

function openPdfDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open PDF database.'));
  });
}

export async function savePdfToIndexedDb(
  id: string,
  fileName: string,
  sourceBytes: Uint8Array
): Promise<void> {
  // Always make an independent detached copy of the byte array
  const copiedBytes = new Uint8Array(sourceBytes.byteLength);
  copiedBytes.set(sourceBytes);

  const db = await openPdfDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const entry: StoredPdfEntry = {
        id,
        fileName,
        mimeType: 'application/pdf',
        bytes: copiedBytes,
        savedAt: new Date().toISOString(),
      };
      store.put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to persist PDF in IndexedDB.'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB PDF transaction aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function loadPdfFromIndexedDb(
  id: string
): Promise<{ fileName: string; blob: Blob; bytes: Uint8Array } | null> {
  const db = await openPdfDb();
  try {
    const entry = await new Promise<StoredPdfEntry | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result as StoredPdfEntry | undefined);
      req.onerror = () => reject(req.error || new Error('Failed to read PDF from IndexedDB.'));
      tx.onerror = () => reject(tx.error || new Error('IndexedDB read transaction failed.'));
    });

    if (!entry || !entry.bytes) return null;
    const raw = entry.bytes instanceof Uint8Array ? entry.bytes : new Uint8Array(entry.bytes);
    const copied = new Uint8Array(raw.byteLength);
    copied.set(raw);
    const blob = new Blob([copied.buffer], { type: 'application/pdf' });
    return { fileName: entry.fileName, blob, bytes: copied };
  } finally {
    db.close();
  }
}

export async function deletePdfFromIndexedDb(id: string): Promise<void> {
  const db = await openPdfDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to delete PDF from IndexedDB.'));
      tx.onabort = () => reject(tx.error || new Error('IndexedDB delete transaction aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function listStoredPdfIds(): Promise<string[]> {
  try {
    const db = await openPdfDb();
    try {
      return await new Promise<string[]>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAllKeys();
        req.onsuccess = () => resolve((req.result as string[]) || []);
        req.onerror = () => reject(req.error || new Error('Failed to list stored PDFs.'));
      });
    } finally {
      db.close();
    }
  } catch {
    return [];
  }
}
