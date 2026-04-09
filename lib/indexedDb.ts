'use client'

import { openDB, type IDBPDatabase } from 'idb'
import type { Plant, Office, FilterState, UIState, MapState, ImportRow } from '@/types'

// ============================================
// DB CONSTANTS
// ============================================

const DB_NAME = 'KirbyGeoHubDB'
const DB_VERSION = 1

const STORES = {
  PLANTS_CACHE: 'plants_cache',
  OFFICES_CACHE: 'offices_cache',
  FILTERS: 'filters',
  UI_STATE: 'ui_state',
  IMPORT_STAGING: 'import_staging',
} as const

type StoreName = (typeof STORES)[keyof typeof STORES]

// ============================================
// DATABASE INITIALIZATION
// ============================================

let dbPromise: Promise<IDBPDatabase> | null = null

function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        // Plants cache
        if (!db.objectStoreNames.contains(STORES.PLANTS_CACHE)) {
          const plantsStore = db.createObjectStore(STORES.PLANTS_CACHE, { keyPath: 'id' })
          plantsStore.createIndex('country', 'country')
          plantsStore.createIndex('region', 'region')
          plantsStore.createIndex('status', 'status')
        }

        // Offices cache
        if (!db.objectStoreNames.contains(STORES.OFFICES_CACHE)) {
          const officesStore = db.createObjectStore(STORES.OFFICES_CACHE, { keyPath: 'id' })
          officesStore.createIndex('country', 'country')
          officesStore.createIndex('region', 'region')
          officesStore.createIndex('status', 'status')
        }

        // Filters store
        if (!db.objectStoreNames.contains(STORES.FILTERS)) {
          db.createObjectStore(STORES.FILTERS, { keyPath: 'id' })
        }

        // UI state store
        if (!db.objectStoreNames.contains(STORES.UI_STATE)) {
          db.createObjectStore(STORES.UI_STATE, { keyPath: 'id' })
        }

        // Import staging store
        if (!db.objectStoreNames.contains(STORES.IMPORT_STAGING)) {
          const importStore = db.createObjectStore(STORES.IMPORT_STAGING, {
            keyPath: 'id',
            autoIncrement: true,
          })
          importStore.createIndex('isValid', 'isValid')
          importStore.createIndex('action', 'action')
        }
      },
    })
  }
  return dbPromise
}

// ============================================
// GENERIC CRUD HELPERS
// ============================================

async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await getDB()
  return db.getAll(storeName) as Promise<T[]>
}

async function getOne<T>(storeName: StoreName, key: string | number): Promise<T | undefined> {
  const db = await getDB()
  return db.get(storeName, key) as Promise<T | undefined>
}

async function put<T>(storeName: StoreName, value: T): Promise<void> {
  const db = await getDB()
  await db.put(storeName, value)
}

async function del(storeName: StoreName, key: string | number): Promise<void> {
  const db = await getDB()
  await db.delete(storeName, key)
}

async function clear(storeName: StoreName): Promise<void> {
  const db = await getDB()
  await db.clear(storeName)
}

async function bulkInsert<T>(storeName: StoreName, items: T[]): Promise<void> {
  const db = await getDB()
  const tx = db.transaction(storeName, 'readwrite')
  await Promise.all([...items.map((item) => tx.store.put(item)), tx.done])
}

async function count(storeName: StoreName): Promise<number> {
  const db = await getDB()
  return db.count(storeName)
}

// ============================================
// PLANTS CACHE
// ============================================

export const PlantsCache = {
  getAll: (): Promise<Plant[]> => getAll<Plant>(STORES.PLANTS_CACHE),
  getOne: (id: string): Promise<Plant | undefined> => getOne<Plant>(STORES.PLANTS_CACHE, id),
  put: (plant: Plant): Promise<void> => put<Plant>(STORES.PLANTS_CACHE, plant),
  delete: (id: string): Promise<void> => del(STORES.PLANTS_CACHE, id),
  clear: (): Promise<void> => clear(STORES.PLANTS_CACHE),
  bulkInsert: (plants: Plant[]): Promise<void> => bulkInsert<Plant>(STORES.PLANTS_CACHE, plants),
  count: (): Promise<number> => count(STORES.PLANTS_CACHE),

  async getByCountry(country: string): Promise<Plant[]> {
    const db = await getDB()
    return db.getAllFromIndex(STORES.PLANTS_CACHE, 'country', country)
  },

  async getByRegion(region: string): Promise<Plant[]> {
    const db = await getDB()
    return db.getAllFromIndex(STORES.PLANTS_CACHE, 'region', region)
  },
}

// ============================================
// OFFICES CACHE
// ============================================

export const OfficesCache = {
  getAll: (): Promise<Office[]> => getAll<Office>(STORES.OFFICES_CACHE),
  getOne: (id: string): Promise<Office | undefined> => getOne<Office>(STORES.OFFICES_CACHE, id),
  put: (office: Office): Promise<void> => put<Office>(STORES.OFFICES_CACHE, office),
  delete: (id: string): Promise<void> => del(STORES.OFFICES_CACHE, id),
  clear: (): Promise<void> => clear(STORES.OFFICES_CACHE),
  bulkInsert: (offices: Office[]): Promise<void> => bulkInsert<Office>(STORES.OFFICES_CACHE, offices),
  count: (): Promise<number> => count(STORES.OFFICES_CACHE),
}

// ============================================
// FILTERS
// ============================================

const FILTER_KEY = 'active_filters'

export const FiltersStore = {
  async get(): Promise<FilterState | null> {
    const result = await getOne<{ id: string; value: FilterState }>(STORES.FILTERS, FILTER_KEY)
    return result?.value ?? null
  },
  async save(filters: FilterState): Promise<void> {
    await put(STORES.FILTERS, { id: FILTER_KEY, value: filters })
  },
  async clear(): Promise<void> {
    await del(STORES.FILTERS, FILTER_KEY)
  },
}

// ============================================
// UI STATE
// ============================================

const UI_STATE_KEY = 'ui_state'
const MAP_STATE_KEY = 'map_state'

export const UIStateStore = {
  async get(): Promise<UIState | null> {
    const result = await getOne<{ id: string; value: UIState }>(STORES.UI_STATE, UI_STATE_KEY)
    return result?.value ?? null
  },
  async save(state: Partial<UIState>): Promise<void> {
    const existing = await UIStateStore.get()
    await put(STORES.UI_STATE, { id: UI_STATE_KEY, value: { ...existing, ...state } })
  },
  async getMapState(): Promise<MapState | null> {
    const result = await getOne<{ id: string; value: MapState }>(STORES.UI_STATE, MAP_STATE_KEY)
    return result?.value ?? null
  },
  async saveMapState(state: MapState): Promise<void> {
    await put(STORES.UI_STATE, { id: MAP_STATE_KEY, value: state })
  },
}

// ============================================
// IMPORT STAGING
// ============================================

export const ImportStagingStore = {
  getAll: (): Promise<ImportRow[]> => getAll<ImportRow>(STORES.IMPORT_STAGING),
  put: (row: ImportRow): Promise<void> => put<ImportRow>(STORES.IMPORT_STAGING, row),
  clear: (): Promise<void> => clear(STORES.IMPORT_STAGING),

  async bulkInsert(rows: ImportRow[]): Promise<void> {
    await clear(STORES.IMPORT_STAGING)
    await bulkInsert<ImportRow>(STORES.IMPORT_STAGING, rows)
  },

  async getValid(): Promise<ImportRow[]> {
    const db = await getDB()
    return db.getAllFromIndex(STORES.IMPORT_STAGING, 'isValid', 1)
  },

  count: (): Promise<number> => count(STORES.IMPORT_STAGING),
}

// ============================================
// CACHE MANAGEMENT
// ============================================

const SYNC_KEY = 'last_sync'

export const CacheManager = {
  async getLastSync(): Promise<Date | null> {
    const result = await getOne<{ id: string; value: string }>(STORES.UI_STATE, SYNC_KEY)
    return result ? new Date(result.value) : null
  },

  async setLastSync(date: Date = new Date()): Promise<void> {
    await put(STORES.UI_STATE, { id: SYNC_KEY, value: date.toISOString() })
  },

  async clearAllCaches(): Promise<void> {
    await Promise.all([
      PlantsCache.clear(),
      OfficesCache.clear(),
      FiltersStore.clear(),
    ])
  },

  async isCacheStale(maxAgeMinutes = 10): Promise<boolean> {
    const lastSync = await CacheManager.getLastSync()
    if (!lastSync) return true
    const now = new Date()
    const diffMs = now.getTime() - lastSync.getTime()
    return diffMs > maxAgeMinutes * 60 * 1000
  },
}

export { STORES }
