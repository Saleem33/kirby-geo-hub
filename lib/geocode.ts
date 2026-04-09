import type { GeocodeResult } from '@/types'

// ============================================
// GEOCODING SERVICE
// Uses Nominatim (free, no API key required) by default
// ============================================

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org'
const USER_AGENT = 'KirbyGeoHub/1.0 (internal-platform)'

export async function geocodeAddress(
  query: string,
  city?: string,
  country?: string
): Promise<GeocodeResult | null> {
  const searchQuery = [query, city, country].filter(Boolean).join(', ')

  const params = new URLSearchParams({
    q: searchQuery,
    format: 'json',
    limit: '1',
    addressdetails: '1',
  })

  const url = `${NOMINATIM_BASE}/search?${params.toString()}`

  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
    },
    // Nominatim requires a delay between requests
    cache: 'no-store',
  })

  if (!response.ok) {
    throw new Error(`Geocoding request failed: ${response.statusText}`)
  }

  const results = await response.json()

  if (!results || results.length === 0) {
    return null
  }

  const first = results[0]
  return {
    latitude: parseFloat(first.lat),
    longitude: parseFloat(first.lon),
    displayName: first.display_name,
  }
}

// ============================================
// REVERSE GEOCODING
// ============================================

export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<string | null> {
  const params = new URLSearchParams({
    lat: latitude.toString(),
    lon: longitude.toString(),
    format: 'json',
  })

  const url = `${NOMINATIM_BASE}/reverse?${params.toString()}`

  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
    },
    cache: 'no-store',
  })

  if (!response.ok) return null

  const result = await response.json()
  return result.display_name || null
}

// ============================================
// COORDINATE VALIDATION
// ============================================

export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    !isNaN(lat) &&
    !isNaN(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0) // Exclude null island
  )
}

// ============================================
// COORDINATE PARSING
// ============================================

export function parseCoordinates(
  value: string
): { latitude: number; longitude: number } | null {
  // Handle "lat, lng" format
  const parts = value.split(',').map((p) => p.trim())
  if (parts.length === 2) {
    const lat = parseFloat(parts[0])
    const lng = parseFloat(parts[1])
    if (!isNaN(lat) && !isNaN(lng)) {
      return { latitude: lat, longitude: lng }
    }
  }
  return null
}
