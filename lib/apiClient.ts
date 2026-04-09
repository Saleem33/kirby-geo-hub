'use client'

import type {
  Plant,
  PlantInput,
  Office,
  OfficeInput,
  StatsResponse,
  ImportResult,
  ImportRow,
  GeocodeResult,
  RegionEntity,
} from '@/types'

// ============================================
// BASE FETCH HELPER
// ============================================

class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(endpoint, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new ApiError(errorData.error || response.statusText, response.status)
  }

  return response.json()
}

// ============================================
// PLANTS API
// ============================================

export const plantsApi = {
  getAll: (params?: Record<string, string>): Promise<{ data: Plant[]; total: number }> => {
    const searchParams = new URLSearchParams(params || {})
    return apiFetch(`/api/plants?${searchParams}`)
  },

  getOne: (id: string): Promise<{ data: Plant }> =>
    apiFetch(`/api/plants/${id}`),

  create: (data: PlantInput): Promise<{ data: Plant }> =>
    apiFetch('/api/plants', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<PlantInput>): Promise<{ data: Plant }> =>
    apiFetch(`/api/plants/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  archive: (id: string): Promise<{ message: string }> =>
    apiFetch(`/api/plants/${id}`, {
      method: 'DELETE',
    }),

  linkOffice: (plantId: string, officeId: string): Promise<{ message: string }> =>
    apiFetch(`/api/plants/${plantId}/offices`, {
      method: 'POST',
      body: JSON.stringify({ officeId }),
    }),

  unlinkOffice: (plantId: string, officeId: string): Promise<{ message: string }> =>
    apiFetch(`/api/plants/${plantId}/offices/${officeId}`, {
      method: 'DELETE',
    }),
}

// ============================================
// OFFICES API
// ============================================

export const officesApi = {
  getAll: (params?: Record<string, string>): Promise<{ data: Office[]; total: number }> => {
    const searchParams = new URLSearchParams(params || {})
    return apiFetch(`/api/offices?${searchParams}`)
  },

  getOne: (id: string): Promise<{ data: Office }> =>
    apiFetch(`/api/offices/${id}`),

  create: (data: OfficeInput): Promise<{ data: Office }> =>
    apiFetch('/api/offices', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<OfficeInput>): Promise<{ data: Office }> =>
    apiFetch(`/api/offices/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  archive: (id: string): Promise<{ message: string }> =>
    apiFetch(`/api/offices/${id}`, {
      method: 'DELETE',
    }),
}

// ============================================
// AUTH API
// ============================================

export const authApi = {
  login: (email: string, password: string): Promise<{ user: { id: string; name: string; email: string; role: string } }> =>
    apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: (): Promise<{ message: string }> =>
    apiFetch('/api/auth/logout', { method: 'POST' }),

  me: (): Promise<{ user: { id: string; name: string; email: string; role: string } | null }> =>
    apiFetch('/api/auth/me'),
}

// ============================================
// IMPORT API
// ============================================

export const importApi = {
  submit: (
    entityType: 'plant' | 'office',
    rows: ImportRow[]
  ): Promise<{ data: ImportResult }> =>
    apiFetch('/api/import', {
      method: 'POST',
      body: JSON.stringify({ entityType, rows }),
    }),
}

// ============================================
// GEOCODE API
// ============================================

export const geocodeApi = {
  geocode: (query: string, city?: string, country?: string): Promise<{ data: GeocodeResult | null }> =>
    apiFetch('/api/geocode', {
      method: 'POST',
      body: JSON.stringify({ query, city, country }),
    }),
}

// ============================================
// STATS API
// ============================================

export const statsApi = {
  get: (): Promise<{ data: StatsResponse }> => apiFetch('/api/stats'),
}

// ============================================
// REGIONS API
// ============================================

export const regionsApi = {
  getAll: (): Promise<{ data: RegionEntity[] }> => apiFetch('/api/regions'),
  create: (data: { name: string; code: string }): Promise<{ data: RegionEntity }> =>
    apiFetch('/api/regions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  delete: (id: string): Promise<{ message: string }> =>
    apiFetch(`/api/regions/${id}`, { method: 'DELETE' }),
}

export { ApiError }
