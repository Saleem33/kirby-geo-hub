import { z } from 'zod'

// ============================================
// REGION ENUM
// ============================================
export const RegionEnum = z.enum(['ASIA', 'MIDDLE_EAST', 'AFRICA', 'OTHER'])
export const PlantStatusEnum = z.enum(['active', 'inactive', 'under_construction', 'decommissioned'])
export const OfficeStatusEnum = z.enum(['active', 'inactive', 'relocating'])
export const UserRoleEnum = z.enum(['viewer', 'admin'])

// ============================================
// PLANT SCHEMAS
// ============================================
export const PlantInputSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  country: z.string().min(1, 'Country is required').max(100),
  city: z.string().min(1, 'City is required').max(100),
  location_label: z.string().max(200).optional().nullable(),
  facility_area: z.number().positive().optional().nullable(),
  region: RegionEnum,
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  production_capacity_mt_per_year: z.number().positive().optional().nullable(),
  status: PlantStatusEnum,
  status_notes: z.string().max(500).optional().nullable(),
  opened_year: z.number().int().min(1900).max(2100).optional().nullable(),
})

export const PlantUpdateSchema = PlantInputSchema.partial()

export const PlantQuerySchema = z.object({
  search: z.string().optional(),
  country: z.string().optional(),
  region: RegionEnum.optional(),
  status: PlantStatusEnum.optional(),
  is_archived: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(1000).default(100),
})

// ============================================
// OFFICE SCHEMAS
// ============================================
export const OfficeInputSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  country: z.string().min(1, 'Country is required').max(100),
  city: z.string().min(1, 'City is required').max(100),
  address: z.string().max(500).optional().nullable(),
  region: RegionEnum,
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  phone: z.string().max(50).optional().nullable(),
  email: z.string().email().max(200).optional().nullable(),
  contact_person: z.string().max(200).optional().nullable(),
  responsibility_notes: z.string().max(1000).optional().nullable(),
  status: OfficeStatusEnum,
})

export const OfficeUpdateSchema = OfficeInputSchema.partial()

export const OfficeQuerySchema = z.object({
  search: z.string().optional(),
  country: z.string().optional(),
  region: RegionEnum.optional(),
  status: OfficeStatusEnum.optional(),
  is_archived: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(1000).default(100),
})

// ============================================
// AUTH SCHEMAS
// ============================================
export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

// ============================================
// IMPORT SCHEMAS
// ============================================
export const ImportRequestSchema = z.object({
  entityType: z.enum(['plant', 'office']),
  rows: z.array(
    z.object({
      index: z.number(),
      raw: z.record(z.string()),
      parsed: z.any(),
      errors: z.array(z.string()),
      isValid: z.boolean(),
      action: z.enum(['insert', 'update', 'skip']),
    })
  ),
})

// ============================================
// GEOCODE SCHEMAS
// ============================================
export const GeocodeRequestSchema = z.object({
  query: z.string().min(1, 'Query is required'),
  city: z.string().optional(),
  country: z.string().optional(),
})

// ============================================
// REGION SCHEMAS
// ============================================
export const RegionEntitySchema = z.object({
  name: z.string().min(1).max(100),
  code: z.string().min(1).max(20),
})
