import { NextRequest } from 'next/server'
import { query, execute } from '@/lib/tursoClient'
import { getSession } from '@/lib/auth'
import { OfficeInputSchema, OfficeQuerySchema } from '@/lib/schemas'
import type { Office } from '@/types'
import { generateId } from '@/lib/utils'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params = OfficeQuerySchema.parse(Object.fromEntries(searchParams))

    let sql = 'SELECT * FROM offices WHERE 1=1'
    const args: (string | number | boolean | null)[] = []

    if (!params.is_archived) {
      sql += ' AND is_archived = 0'
    }

    if (params.search) {
      sql += ' AND (name LIKE ? OR country LIKE ? OR city LIKE ? OR contact_person LIKE ?)'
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

    const countResult = await query<{ count: number }>(
      `SELECT COUNT(*) as count FROM (${sql})`,
      args
    )
    const total = countResult[0]?.count ?? 0

    const offset = (params.page - 1) * params.pageSize
    sql += ` ORDER BY name ASC LIMIT ? OFFSET ?`
    args.push(params.pageSize, offset)

    const offices = await query<Office>(sql, args)
    return Response.json({ data: offices, total })
  } catch (error) {
    console.error('[GET /api/offices]', error)
    return Response.json({ error: 'Failed to fetch offices' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const data = OfficeInputSchema.parse(body)
    const id = generateId()
    const now = new Date().toISOString()

    await execute(
      `INSERT INTO offices (id, name, country, city, address, region, latitude, longitude,
        phone, email, contact_person, responsibility_notes, status, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        id, data.name, data.country, data.city, data.address ?? null,
        data.region, data.latitude ?? 0, data.longitude ?? 0,
        data.phone ?? null, data.email ?? null, data.contact_person ?? null,
        data.responsibility_notes ?? null, data.status, now, now,
      ]
    )

    await execute(
      `INSERT INTO audit_logs (id, entity_type, entity_id, action, changed_by, after_json, created_at)
       VALUES (?, 'office', ?, 'create', ?, ?, ?)`,
      [generateId(), id, session.user.id, JSON.stringify(data), now]
    )

    const office = await query<Office>('SELECT * FROM offices WHERE id = ?', [id])
    return Response.json({ data: office[0] }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/offices]', error)
    return Response.json({ error: 'Failed to create office' }, { status: 500 })
  }
}
