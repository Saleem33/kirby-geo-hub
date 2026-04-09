import { NextRequest } from 'next/server'
import { query, execute } from '@/lib/tursoClient'
import { getSession } from '@/lib/auth'
import { PlantInputSchema, PlantQuerySchema } from '@/lib/schemas'
import type { Plant } from '@/types'
import { generateId } from '@/lib/utils'

// ============================================
// GET /api/plants
// ============================================

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params = PlantQuerySchema.parse(Object.fromEntries(searchParams))

    let sql = 'SELECT * FROM plants WHERE 1=1'
    const args: (string | number | boolean | null)[] = []

    if (!params.is_archived) {
      sql += ' AND is_archived = 0'
    }

    if (params.search) {
      sql += ' AND (name LIKE ? OR country LIKE ? OR city LIKE ? OR location_label LIKE ?)'
      const q = `%${params.search}%`
      args.push(q, q, q, q)
    }

    if (params.country) {
      sql += ' AND country = ?'
      args.push(params.country)
    }

    if (params.region) {
      sql += ' AND region = ?'
      args.push(params.region)
    }

    if (params.status) {
      sql += ' AND status = ?'
      args.push(params.status)
    }

    // Count query
    const countResult = await query<{ count: number }>(
      `SELECT COUNT(*) as count FROM (${sql})`,
      args
    )
    const total = countResult[0]?.count ?? 0

    // Paginated results
    const offset = (params.page - 1) * params.pageSize
    sql += ` ORDER BY name ASC LIMIT ? OFFSET ?`
    args.push(params.pageSize, offset)

    const plants = await query<Plant>(sql, args)

    return Response.json({ data: plants, total })
  } catch (error) {
    console.error('[GET /api/plants]', error)
    return Response.json({ error: 'Failed to fetch plants' }, { status: 500 })
  }
}

// ============================================
// POST /api/plants
// ============================================

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const data = PlantInputSchema.parse(body)
    const id = generateId()
    const now = new Date().toISOString()

    await execute(
      `INSERT INTO plants (id, name, country, city, location_label, facility_area, region, latitude, longitude,
        production_capacity_mt_per_year, status, status_notes, opened_year, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        id,
        data.name,
        data.country,
        data.city,
        data.location_label ?? null,
        data.facility_area ?? null,
        data.region,
        data.latitude ?? 0,
        data.longitude ?? 0,
        data.production_capacity_mt_per_year ?? null,
        data.status,
        data.status_notes ?? null,
        data.opened_year ?? null,
        now,
        now,
      ]
    )

    // Audit log
    await execute(
      `INSERT INTO audit_logs (id, entity_type, entity_id, action, changed_by, after_json, created_at)
       VALUES (?, 'plant', ?, 'create', ?, ?, ?)`,
      [generateId(), id, session.user.id, JSON.stringify(data), now]
    )

    const plant = await query<Plant>('SELECT * FROM plants WHERE id = ?', [id])

    return Response.json({ data: plant[0] }, { status: 201 })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === 'Forbidden') {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }
    console.error('[POST /api/plants]', error)
    return Response.json({ error: 'Failed to create plant' }, { status: 500 })
  }
}
