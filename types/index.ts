// ============================================
// CORE ENTITY TYPES
// ============================================

export type Region = 'ASIA' | 'MIDDLE_EAST' | 'AFRICA' | 'OTHER'
export type PlantStatus = 'active' | 'inactive' | 'under_construction' | 'decommissioned'
export type OfficeStatus = 'active' | 'inactive' | 'relocating'
export type UserRole = 'viewer' | 'admin'
export type EntityType = 'plant' | 'office'
export type AuditAction = 'create' | 'update' | 'delete' | 'archive'
export type LocationType = 'plant' | 'office'

// ============================================
// PLANT
// ============================================

export interface Plant {
  id: string
  name: string
  country: string
  city: string
  location_label: string
  facility_area: number | null
  region: Region
  latitude: number
  longitude: number
  production_capacity_mt_per_year: number | null
  status: PlantStatus
  status_notes: string | null
  opened_year: number | null
  is_archived: boolean
  created_at: string
  updated_at: string
  // computed / joined
  linked_offices?: Office[]
}

export interface PlantInput {
  name: string
  country: string
  city: string
  location_label?: string
  facility_area?: number | null
  region: Region
  latitude?: number | null
  longitude?: number | null
  production_capacity_mt_per_year?: number | null
  status: PlantStatus
  status_notes?: string | null
  opened_year?: number | null
}

// ============================================
// OFFICE
// ============================================

export interface Office {
  id: string
  name: string
  country: string
  city: string
  address: string | null
  region: Region
  latitude: number
  longitude: number
  phone: string | null
  email: string | null
  contact_person: string | null
  responsibility_notes: string | null
  status: OfficeStatus
  is_archived: boolean
  created_at: string
  updated_at: string
  // computed / joined
  linked_plants?: Plant[]
}

export interface OfficeInput {
  name: string
  country: string
  city: string
  address?: string | null
  region: Region
  latitude?: number | null
  longitude?: number | null
  phone?: string | null
  email?: string | null
  contact_person?: string | null
  responsibility_notes?: string | null
  status: OfficeStatus
}

// ============================================
// OFFICE PLANT LINK
// ============================================

export interface OfficePlantLink {
  id: string
  office_id: string
  plant_id: string
}

// ============================================
// REGION ENTITY
// ============================================

export interface RegionEntity {
  id: string
  name: string
  code: string
}

// ============================================
// USER
// ============================================

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  is_active: boolean
  created_at: string
}

export interface UserWithPassword extends User {
  password_hash: string
}

// ============================================
// AUTH
// ============================================

export interface AuthSession {
  user: {
    id: string
    name: string
    email: string
    role: UserRole
  }
  expires: string
}

export interface LoginInput {
  email: string
  password: string
}

// ============================================
// AUDIT LOG
// ============================================

export interface AuditLog {
  id: string
  entity_type: EntityType
  entity_id: string
  action: AuditAction
  changed_by: string
  before_json: string | null
  after_json: string | null
  created_at: string
}

// ============================================
// FILTERS & SEARCH
// ============================================

export interface FilterState {
  search: string
  countries: string[]
  regions: Region[]
  types: LocationType[]
  statuses: string[]
  capacityMin: number | null
  capacityMax: number | null
  showArchived: boolean
}

export type MapView = 'street' | 'satellite'

export interface MapState {
  center: [number, number]
  zoom: number
  selectedId: string | null
  selectedType: LocationType | null
  highlightedIds: string[]
  showPlants: boolean
  showOffices: boolean
  mapView: MapView
}

// ============================================
// API RESPONSES
// ============================================

export interface ApiResponse<T> {
  data: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}

export interface StatsResponse {
  totalPlants: number
  totalOffices: number
  totalCountries: number
  activePlants: number
  activeOffices: number
  regionBreakdown: { region: Region; count: number }[]
  topCountries: { country: string; count: number }[]
  totalCapacity: number
}

// ============================================
// IMPORT SYSTEM
// ============================================

export interface ImportRow {
  index: number
  raw: Record<string, string>
  parsed: PlantInput | OfficeInput | null
  errors: string[]
  isValid: boolean
  action: 'insert' | 'update' | 'skip'
}

export interface ImportResult {
  total: number
  inserted: number
  updated: number
  skipped: number
  errors: string[]
}

export interface ImportPreview {
  rows: ImportRow[]
  entityType: EntityType
  summary: {
    valid: number
    invalid: number
    toInsert: number
    toUpdate: number
  }
}

// ============================================
// GEOCODING
// ============================================

export interface GeocodeResult {
  latitude: number
  longitude: number
  displayName: string
}

// ============================================
// INDEXEDDB STATE
// ============================================

export interface UIState {
  sidebarOpen: boolean
  drawerOpen: boolean
  activeTab: string
  mapState: MapState
  filterState: FilterState
  theme: 'light' | 'dark'
  lastSync: string | null
}

// ============================================
// LOCATION (union type for map rendering)
// ============================================

export type MapLocation = (Plant | Office) & {
  _type: LocationType
}
