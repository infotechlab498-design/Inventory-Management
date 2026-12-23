import { createSeedState, SEED_DATA_VERSION } from '../data/seedData';
import type { ActiveProjectScope, InventoryState } from '../types/inventory';

const STORAGE_KEY = 'storecore_erp_state_v1';
const UI_PREFS_KEY = 'storecore_ui_prefs_v1';

interface UiPreferences {
  sidebarCollapsed: boolean;
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  return window.localStorage;
}

function isValidState(candidate: unknown): candidate is InventoryState {
  if (!candidate || typeof candidate !== 'object') {
    return false;
  }
  const obj = candidate as Partial<InventoryState>;
  return (
    obj.version === SEED_DATA_VERSION &&
    typeof obj.activeProjectId === 'string' &&
    Array.isArray(obj.projects) &&
    Array.isArray(obj.categories) &&
    Array.isArray(obj.unitsOfMeasure) &&
    Array.isArray(obj.items) &&
    Array.isArray(obj.suppliers) &&
    Array.isArray(obj.stores) &&
    Array.isArray(obj.batches) &&
    Array.isArray(obj.movements)
  );
}

/**
 * Loads inventory state from LocalStorage.
 * Seeds initial data strictly when storage is empty or corrupted.
 * Never overwrites valid existing user data on refresh.
 */
export function loadInventoryState(): InventoryState {
  const storage = getStorage();
  if (!storage) {
    return createSeedState();
  }

  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      saveInventoryState(seed);
      return seed;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isValidState(parsed)) {
      const seed = createSeedState();
      saveInventoryState(seed);
      return seed;
    }

    return parsed;
  } catch {
    // Handle corrupted JSON or restricted storage safely
    const seed = createSeedState();
    saveInventoryState(seed);
    return seed;
  }
}

export function saveInventoryState(state: InventoryState): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    const payload: InventoryState = {
      ...state,
      version: SEED_DATA_VERSION,
      lastUpdatedAt: new Date().toISOString(),
    };
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors gracefully in prototype mode
  }
}

export function persistActiveProject(projectId: ActiveProjectScope): InventoryState {
  const current = loadInventoryState();
  const updated: InventoryState = {
    ...current,
    activeProjectId: projectId,
  };
  saveInventoryState(updated);
  return updated;
}

export function resetInventoryStorage(): InventoryState {
  const seed = createSeedState();
  saveInventoryState(seed);
  return seed;
}

export function loadUiPreferences(): UiPreferences {
  const storage = getStorage();
  if (!storage) {
    return { sidebarCollapsed: false };
  }
  try {
    const raw = storage.getItem(UI_PREFS_KEY);
    if (!raw) return { sidebarCollapsed: false };
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    return {
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
    };
  } catch {
    return { sidebarCollapsed: false };
  }
}

export function saveUiPreferences(prefs: UiPreferences): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(UI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function getStorageMetadata(): {
  storageKey: string;
  schemaVersion: number;
  sizeBytes: number;
} {
  const storage = getStorage();
  if (!storage) {
    return { storageKey: STORAGE_KEY, schemaVersion: SEED_DATA_VERSION, sizeBytes: 0 };
  }
  const raw = storage.getItem(STORAGE_KEY) ?? '';
  return {
    storageKey: STORAGE_KEY,
    schemaVersion: SEED_DATA_VERSION,
    sizeBytes: new TextEncoder().encode(raw).length,
  };
}
