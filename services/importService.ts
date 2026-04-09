'use client'

import Papa from 'papaparse'
import type { ImportRow, ImportPreview, Plant, Office, PlantInput, OfficeInput } from '@/types'
import { PlantInputSchema, OfficeInputSchema } from '@/lib/schemas'

// ============================================
// CSV COLUMN MAPPINGS
// ============================================

const PLANT_COLUMN_MAP: Record<string, string> = {
  name: 'name', plant_name: 'name',
  country: 'country',
  city: 'city',
  location_label: 'location_label', location: 'location_label',
  facility_area: 'facility_area', area: 'facility_area',
  region: 'region',
  latitude: 'latitude', lat: 'latitude',
  longitude: 'longitude', lng: 'longitude', lon: 'longitude',
  production_capacity_mt_per_year: 'production_capacity_mt_per_year',
  capacity: 'production_capacity_mt_per_year',
  status: 'status',
  status_notes: 'status_notes', notes: 'status_notes',
  opened_year: 'opened_year', year: 'opened_year',
}

const OFFICE_COLUMN_MAP: Record<string, string> = {
  name: 'name', office_name: 'name',
  country: 'country',
  city: 'city',
  address: 'address',
  region: 'region',
  latitude: 'latitude', lat: 'latitude',
  longitude: 'longitude', lng: 'longitude', lon: 'longitude',
  phone: 'phone',
  email: 'email',
  contact_person: 'contact_person', contact: 'contact_person',
  responsibility_notes: 'responsibility_notes', notes: 'responsibility_notes',
  status: 'status',
}

// ============================================
// CSV PARSING
// ============================================

export function parseCSV(file: File): Promise<Record<string, string>[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, '_'),
      complete: (results) => resolve(results.data as Record<string, string>[]),
      error: (error) => reject(new Error(error.message)),
    })
  })
}

// ============================================
// ROW NORMALIZATION
// ============================================

function normalizeRow(
  raw: Record<string, string>,
  columnMap: Record<string, string>
): Record<string, unknown> {
  const normalized: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(raw)) {
    const mappedKey = columnMap[key.toLowerCase()]
    if (mappedKey) {
      normalized[mappedKey] = value.trim()
    }
  }
  return normalized
}

function coerceNumbers(data: Record<string, unknown>, numericFields: string[]): Record<string, unknown> {
  const result = { ...data }
  for (const field of numericFields) {
    if (result[field] !== undefined && result[field] !== '') {
      const num = parseFloat(String(result[field]))
      result[field] = isNaN(num) ? null : num
    } else {
      result[field] = null
    }
  }
  return result
}

// ============================================
// PLANT IMPORT PROCESSING
// ============================================

export function processPlantRows(
  rawRows: Record<string, string>[],
  existingPlants: Plant[]
): ImportRow[] {
  const existingSet = new Set(
    existingPlants.map((p) => `${p.name.toLowerCase()}|${p.country.toLowerCase()}`)
  )

  return rawRows.map((raw, index) => {
    const normalized = normalizeRow(raw, PLANT_COLUMN_MAP)
    const coerced = coerceNumbers(normalized, [
      'latitude', 'longitude', 'facility_area',
      'production_capacity_mt_per_year', 'opened_year',
    ])

    if (!coerced.status) coerced.status = 'active'
    if (!coerced.region) coerced.region = 'OTHER'

    const errors: string[] = []
    let parsed = null

    try {
      parsed = PlantInputSchema.parse(coerced) as PlantInput
    } catch (zodError: unknown) {
      if (zodError && typeof zodError === 'object' && 'errors' in zodError) {
        const ze = zodError as { errors: { path: string[]; message: string }[] }
        errors.push(...ze.errors.map((e) => `${e.path.join('.')}: ${e.message}`))
      }
    }

    const key = `${String(coerced.name || '').toLowerCase()}|${String(coerced.country || '').toLowerCase()}`
    const action: 'insert' | 'update' | 'skip' = existingSet.has(key) ? 'update' : 'insert'

    return {
      index,
      raw,
      parsed,
      errors,
      isValid: errors.length === 0 && parsed !== null,
      action,
    }
  })
}

// ============================================
// OFFICE IMPORT PROCESSING
// ============================================

export function processOfficeRows(
  rawRows: Record<string, string>[],
  existingOffices: Office[]
): ImportRow[] {
  const existingSet = new Set(
    existingOffices.map((o) => `${o.name.toLowerCase()}|${o.country.toLowerCase()}`)
  )

  return rawRows.map((raw, index) => {
    const normalized = normalizeRow(raw, OFFICE_COLUMN_MAP)
    const coerced = coerceNumbers(normalized, ['latitude', 'longitude'])

    if (!coerced.status) coerced.status = 'active'
    if (!coerced.region) coerced.region = 'OTHER'

    const errors: string[] = []
    let parsed = null

    try {
      parsed = OfficeInputSchema.parse(coerced) as OfficeInput
    } catch (zodError: unknown) {
      if (zodError && typeof zodError === 'object' && 'errors' in zodError) {
        const ze = zodError as { errors: { path: string[]; message: string }[] }
        errors.push(...ze.errors.map((e) => `${e.path.join('.')}: ${e.message}`))
      }
    }

    const key = `${String(coerced.name || '').toLowerCase()}|${String(coerced.country || '').toLowerCase()}`
    const action: 'insert' | 'update' | 'skip' = existingSet.has(key) ? 'update' : 'insert'

    return {
      index,
      raw,
      parsed,
      errors,
      isValid: errors.length === 0 && parsed !== null,
      action,
    }
  })
}

// ============================================
// PREVIEW BUILDER
// ============================================

export function buildImportPreview(
  rows: ImportRow[],
  entityType: 'plant' | 'office'
): ImportPreview {
  const valid = rows.filter((r) => r.isValid)
  const invalid = rows.filter((r) => !r.isValid)
  const toInsert = rows.filter((r) => r.isValid && r.action === 'insert')
  const toUpdate = rows.filter((r) => r.isValid && r.action === 'update')

  return {
    rows,
    entityType,
    summary: {
      valid: valid.length,
      invalid: invalid.length,
      toInsert: toInsert.length,
      toUpdate: toUpdate.length,
    },
  }
}

// ============================================
// CSV TEMPLATES
// ============================================

export function getPlantCSVTemplate(): string {
  const headers = [
    'name', 'country', 'city', 'location_label', 'region', 'status',
    'latitude', 'longitude', 'capacity', 'facility_area', 'opened_year', 'status_notes',
  ]
  const example = [
    'Kirby Plant - Example', 'Saudi Arabia', 'Riyadh', 'Industrial Zone',
    'MIDDLE_EAST', 'active', '24.6877', '46.7219', '100000', '50000', '2020', '',
  ]
  return [headers.join(','), example.join(',')].join('\n')
}

export function getOfficeCSVTemplate(): string {
  const headers = [
    'name', 'country', 'city', 'address', 'region', 'status',
    'latitude', 'longitude', 'phone', 'email', 'contact_person', 'responsibility_notes',
  ]
  const example = [
    'Kirby Office - Example', 'UAE', 'Dubai', 'Business Bay',
    'MIDDLE_EAST', 'active', '25.2048', '55.2708', '+971-4-000-0000',
    'office@kirby.com', 'John Smith', 'GCC operations',
  ]
  return [headers.join(','), example.join(',')].join('\n')
}
