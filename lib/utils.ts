import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { Region, Plant, Office } from '@/types'

// ============================================
// CLASSNAME UTILITY
// ============================================

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

// ============================================
// ID GENERATION
// ============================================

export function generateId(): string {
  return crypto.randomUUID()
}

// ============================================
// DATE FORMATTING
// ============================================

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A'
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return 'Invalid date'
  }
}

export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A'
  try {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return 'Invalid date'
  }
}

// ============================================
// NUMBER FORMATTING
// ============================================

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'N/A'
  return value.toLocaleString('en-US')
}

export function formatCapacity(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'N/A'
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M MT/yr`
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K MT/yr`
  return `${value} MT/yr`
}

export function formatArea(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'N/A'
  return `${formatNumber(value)} m²`
}

// ============================================
// REGION LABELS
// ============================================

export const REGION_LABELS: Record<Region, string> = {
  ASIA: 'Asia',
  MIDDLE_EAST: 'Middle East',
  AFRICA: 'Africa',
  OTHER: 'Other',
}

export const REGION_COLORS: Record<Region, string> = {
  ASIA: '#3b82f6',
  MIDDLE_EAST: '#f59e0b',
  AFRICA: '#10b981',
  OTHER: '#6b7280',
}

export function getRegionLabel(region: Region): string {
  return REGION_LABELS[region] || region
}

export function getRegionColor(region: Region): string {
  return REGION_COLORS[region] || '#6b7280'
}

// ============================================
// STATUS COLORS
// ============================================

export const PLANT_STATUS_COLORS = {
  active: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800',
  inactive: 'text-slate-600 bg-slate-50 border-slate-200 dark:text-slate-400 dark:bg-slate-800 dark:border-slate-700',
  under_construction: 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/20 dark:border-amber-800',
  decommissioned: 'text-red-700 bg-red-50 border-red-200 dark:text-red-400 dark:bg-red-900/20 dark:border-red-800',
}

export const OFFICE_STATUS_COLORS = {
  active: 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-900/20 dark:border-emerald-800',
  inactive: 'text-slate-600 bg-slate-50 border-slate-200 dark:text-slate-400 dark:bg-slate-800 dark:border-slate-700',
  relocating: 'text-blue-700 bg-blue-50 border-blue-200 dark:text-blue-400 dark:bg-blue-900/20 dark:border-blue-800',
}

export const PLANT_STATUS_LABELS = {
  active: 'Active',
  inactive: 'Inactive',
  under_construction: 'Under Construction',
  decommissioned: 'Decommissioned',
}

export const OFFICE_STATUS_LABELS = {
  active: 'Active',
  inactive: 'Inactive',
  relocating: 'Relocating',
}

// ============================================
// CSV EXPORT
// ============================================

export function exportToCSV(data: Record<string, unknown>[], filename: string): void {
  if (!data.length) return

  const headers = Object.keys(data[0])
  const csvContent = [
    headers.join(','),
    ...data.map((row) =>
      headers
        .map((h) => {
          const val = row[h]
          if (val === null || val === undefined) return ''
          const str = String(val)
          return str.includes(',') || str.includes('"') || str.includes('\n')
            ? `"${str.replace(/"/g, '""')}"`
            : str
        })
        .join(',')
    ),
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function plantsToExportData(plants: Plant[]): Record<string, unknown>[] {
  return plants.map((p) => ({
    ID: p.id,
    Name: p.name,
    Country: p.country,
    City: p.city,
    Region: getRegionLabel(p.region),
    Status: PLANT_STATUS_LABELS[p.status] || p.status,
    Latitude: p.latitude,
    Longitude: p.longitude,
    'Capacity (MT/yr)': p.production_capacity_mt_per_year || '',
    'Facility Area (m²)': p.facility_area || '',
    'Opened Year': p.opened_year || '',
    'Location Label': p.location_label || '',
    'Status Notes': p.status_notes || '',
  }))
}

export function officesToExportData(offices: Office[]): Record<string, unknown>[] {
  return offices.map((o) => ({
    ID: o.id,
    Name: o.name,
    Country: o.country,
    City: o.city,
    Region: getRegionLabel(o.region),
    Status: OFFICE_STATUS_LABELS[o.status] || o.status,
    Latitude: o.latitude,
    Longitude: o.longitude,
    Address: o.address || '',
    Phone: o.phone || '',
    Email: o.email || '',
    'Contact Person': o.contact_person || '',
    'Responsibility Notes': o.responsibility_notes || '',
  }))
}

// ============================================
// SEARCH/FILTER HELPERS
// ============================================

export function searchMatches(item: Plant | Office, query: string): boolean {
  if (!query.trim()) return true
  const q = query.toLowerCase()
  const fields = [
    item.name,
    item.country,
    item.city,
    item.region,
    (item as Plant).location_label,
    (item as Office).address,
    (item as Office).contact_person,
  ]
  return fields.some((f) => f && f.toLowerCase().includes(q))
}

// ============================================
// COORDINATE BOUNDS (Asia/ME/Africa roughly)
// ============================================

export const DEFAULT_MAP_CENTER: [number, number] = [20, 50]
export const DEFAULT_MAP_ZOOM = 4

// ============================================
// MARKER SIZE BY CAPACITY
// ============================================

export function getMarkerSize(capacity: number | null | undefined): number {
  if (!capacity) return 24
  if (capacity >= 200000) return 44
  if (capacity >= 100000) return 36
  if (capacity >= 50000) return 30
  return 24
}
