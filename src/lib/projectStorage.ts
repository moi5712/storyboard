import { StoryProject, Card, Relationship, Character, WorldTerm, WhiteboardItem, Script } from '../types';
import { migrateCards } from '../utils/cardColors';

export type ProjectBundle = {
  version: 1;
  project: StoryProject;
  cards: Card[];
  relationships: Relationship[];
  characters: Character[];
  worldTerms: WorldTerm[];
  whiteboardItems?: WhiteboardItem[];
  scripts?: Script[];
  activeScriptId?: string;
};
export function exportProjectBundle(data: Omit<ProjectBundle, 'version'>) {
  const bundle: ProjectBundle = { version: 1, ...data };
  const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${data.project.title || 'project'}_backup.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function importProjectBundle(file: File): Promise<ProjectBundle> {
  const text = await file.text();
  const parsed = JSON.parse(text) as ProjectBundle;
  if (!parsed || parsed.version !== 1 || !parsed.project?.id) {
    throw new Error('Invalid bundle');
  }
  return {
    ...parsed,
    cards: migrateCards(parsed.cards || []),
  };
}

const DB_NAME = 'storyboard_app';
const DB_VERSION = 1;
const STORE = 'projects';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'projectId' });
      }
    };
  });
}

export async function loadProjectFromIndexedDB(
  projectId: string
): Promise<Omit<ProjectBundle, 'version'> | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(projectId);
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const row = req.result as
          | ({ projectId: string; savedAt?: number } & Omit<ProjectBundle, 'version'>)
          | undefined;
        if (!row?.project) {
          resolve(null);
          return;
        }
        const { projectId: _, savedAt: __, ...data } = row;
        resolve(data);
      };
    });
  } catch {
    return null;
  }
}

export async function saveProjectToIndexedDB(
  projectId: string,
  data: Omit<ProjectBundle, 'version'>
) {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put({ projectId, ...data, savedAt: Date.now() });
  } catch {
    // IndexedDB optional fallback
  }
}

export async function deleteProjectFromIndexedDB(projectId: string) {
  try {
    const db = await openDb();
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(projectId);
  } catch {
    // IndexedDB optional fallback
  }
}

export async function clearAllProjectsFromIndexedDB() {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const req = tx.objectStore(STORE).clear();
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve();
    });
  } catch {
    // IndexedDB optional fallback
  }
}
