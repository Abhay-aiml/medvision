
import { ScanHistory } from "./types";
import { supabase } from "./supabaseService";

const DB_NAME = "MedVisionVault";
const STORE_NAME = "scans";
const DB_VERSION = 1;

/**
 * Initializes local IndexedDB for offline fallback.
 */
export const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

/**
 * Saves a scan to both Cloud (Supabase) and Local (IndexedDB).
 */
export const saveScan = async (scan: ScanHistory): Promise<void> => {
  // 1. Save to Local IndexedDB
  const localDb = await initDB();
  const transaction = localDb.transaction(STORE_NAME, "readwrite");
  transaction.objectStore(STORE_NAME).put(scan);

  // 2. Save to Supabase Cloud if session exists
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    try {
      const { error } = await supabase
        .from('scans')
        .upsert({
          id: scan.id,
          user_id: session.user.id,
          image_url: scan.imageUrl,
          result: scan.result,
          file_name: scan.fileName
        });
      if (error) console.warn("Cloud Sync Failed (Database):", error.message);
    } catch (err) {
      console.error("Critical Cloud Persistence Error:", err);
    }
  }
};

/**
 * Fetches scans from Cloud (Supabase) and falls back to Local if needed.
 */
export const getAllScans = async (): Promise<ScanHistory[]> => {
  const { data: { session } } = await supabase.auth.getSession();
  
  if (session) {
    const { data, error } = await supabase
      .from('scans')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      return data.map(row => ({
        id: row.id,
        imageUrl: row.image_url,
        result: row.result,
        fileName: row.file_name
      }));
    }
  }

  // Fallback to local
  const localDb = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = localDb.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

export const deleteScan = async (id: string): Promise<void> => {
  // Local delete
  const localDb = await initDB();
  const transaction = localDb.transaction(STORE_NAME, "readwrite");
  transaction.objectStore(STORE_NAME).delete(id);

  // Cloud delete
  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    await supabase.from('scans').delete().eq('id', id);
  }
};

export const clearAllScans = async (): Promise<void> => {
  const localDb = await initDB();
  const transaction = localDb.transaction(STORE_NAME, "readwrite");
  transaction.objectStore(STORE_NAME).clear();

  const { data: { session } } = await supabase.auth.getSession();
  if (session) {
    await supabase.from('scans').delete().not('id', 'is', null);
  }
};
