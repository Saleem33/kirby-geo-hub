import { NextRequest } from 'next/server'
import { query, execute } from '@/lib/tursoClient'
import { getSession } from '@/lib/auth'
import { RegionEntitySchema } from '@/lib/schemas'
import { generateId } from '@/lib/utils'
import type { RegionEntity } from '@/types'

export async function GET() {
  try {
    const regions = await query<RegionEntity>('SELECT * FROM regions ORDER BY name ASC')
    return Response.json({ data: regions })
  } catch (error) {
    console.error('[GET /api/regions]', error)
    return Response.json({ error: 'Failed to fetch regions' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const data = RegionEntitySchema.parse(body)
    const id = generateId()

    await execute('INSERT INTO regions (id, name, code) VALUES (?, ?, ?)', [
      id, data.name, data.code.toUpperCase(),
    ])

    const region = await query<RegionEntity>('SELECT * FROM regions WHERE id = ?', [id])
    return Response.json({ data: region[0] }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/regions]', error)
    return Response.json({ error: 'Failed to create region' }, { status: 500 })
  }
}
