import { NextRequest } from 'next/server'
import { geocodeAddress } from '@/lib/geocode'
import { GeocodeRequestSchema } from '@/lib/schemas'
import { getSession } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { query, city, country } = GeocodeRequestSchema.parse(body)

    const result = await geocodeAddress(query, city, country)

    return Response.json({ data: result })
  } catch (error) {
    console.error('[POST /api/geocode]', error)
    return Response.json({ error: 'Geocoding failed' }, { status: 500 })
  }
}
