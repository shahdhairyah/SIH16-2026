import { openDB, type IDBPDatabase } from 'idb';

export interface OfflineFieldDraft {
  idempotencyKey: string;
  projectId: number;
  parcelId?: number;
  gpsLat: number;
  gpsLng: number;
  accuracyMeters: number;
  boundaryVerified: boolean;
  encroachmentObserved: boolean;
  cropStructureNotes: string;
  evidenceCount: number;
  inspectedAt: string;
  syncStatus: 'pending' | 'synced' | 'failed';
  lastError?: string;
  createdAt: string;
}

const DB_NAME = 'bhu-nexa-field-offline';
const STORE_NAME = 'inspection_queue';

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'idempotencyKey' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveOfflineInspection(draft: OfflineFieldDraft): Promise<void> {
  const db = await getDb();
  await db.put(STORE_NAME, draft);
}

export async function listOfflineInspections(): Promise<OfflineFieldDraft[]> {
  const db = await getDb();
  const items = (await db.getAll(STORE_NAME)) as OfflineFieldDraft[];
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateOfflineInspectionStatus(
  idempotencyKey: string,
  syncStatus: 'pending' | 'synced' | 'failed',
  lastError?: string
): Promise<void> {
  const db = await getDb();
  const existing = (await db.get(STORE_NAME, idempotencyKey)) as OfflineFieldDraft | undefined;
  if (!existing) return;
  await db.put(STORE_NAME, { ...existing, syncStatus, lastError });
}

export async function removeOfflineInspection(idempotencyKey: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE_NAME, idempotencyKey);
}
