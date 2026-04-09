import { NextRequest } from 'next/server'
import { query, execute } from '@/lib/tursoClient'
import { getSession } from '@/lib/auth'
import { PlantUpdateSchema } from '@/lib/schemas'
import type { Plant } from '@/types'
import { generateId } from '@/lib/utils'

// ============================================
// GET /api/plants/:id
// ============================================

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const plant = await query<Plant>('SELECT * FROM plants WHERE id = ?', [id])
    if (!plant.length) {
      return Response.json({ error: 'Plant not found' }, { status: 404 })
    }

    // Get linked offices
    const linkedOffices = await query(
      `SELECT o.* FROM offices o
       JOIN office_plant_links opl ON opl.office_id = o.id
       WHERE opl.plant_id = ? AND o.is_archived = 0`,
      [id]
    )

    return Response.json({ data: { ...plant[0], linked_offices: linkedOffices } })
  } catch (error) {
    console.error('[GET /api/plants/:id]', error)
    return Response.json({ error: 'Failed to fetch plant' }, { status: 500 })
  }
}

// ============================================
// PUT /api/plants/:id
// ============================================

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const existing = await query<Plant>('SELECT * FROM plants WHERE id = ?', [id])
    if (!existing.length) {
      return Response.json({ error: 'Plant not found' }, { status: 404 })
    }

    const body = await request.json()
    const data = PlantUpdateSchema.parse(body)
    const now = new Date().toISOString()

    const fields: string[] = []
    const args: (string | number | boolean | null)[] = []

    if (data.name !== undefined) { fields.push('name = ?'); args.push(data.name) }
    if (data.country !== undefined) { fields.push('country = ?'); args.push(data.country) }
    if (data.city !== undefined) { fields.push('city = ?'); args.push(data.city) }
    if (data.location_label !== undefined) { fields.push('location_label = ?'); args.push(data.location_label ?? null) }
    if (data.facility_area !== undefined) { fields.push('facility_area = ?'); args.push(data.facility_area ?? null) }
    if (data.region !== undefined) { fields.push('region = ?'); args.push(data.region) }
    if (data.latitude !== undefined) { fields.push('latitude = ?'); args.push(data.latitude ?? 0) }
    if (data.longitude !== undefined) { fields.push('longitude = ?'); args.push(data.longitude ?? 0) }
    if (data.production_capacity_mt_per_year !== undefined) { fields.push('production_capacity_mt_per_year = ?'); args.push(data.production_capacity_mt_per_year ?? null) }
    if (data.status !== undefined) { fields.push('status = ?'); args.push(data.status) }
    if (data.status_notes !== undefined) { fields.push('status_notes = ?'); args.push(data.status_notes ?? null) }
    if (data.opened_year !== undefined) { fields.push('opened_year = ?'); args.push(data.opened_year ?? null) }

    if (!fields.length) {
      return Response.json({ error: 'No fields to update' }, { status: 400 })
    }

    fields.push('updated_at = ?')
    args.push(now, id)

    await execute(`UPDATE plants SET ${fields.join(', ')} WHERE id = ?`, args)

    // Audit log
    await execute(
      `INSERT INTO audit_logs (id, entity_type, entity_id, action, changed_by, before_json, after_json, created_at)
       VALUES (?, 'plant', ?, 'update', ?, ?, ?, ?)`,
      [generateId(), id, session.user.id, JSON.stringify(existing[0]), JSON.stringify(data), now]
    )

    const updated = await query<Plant>('SELECT * FROM plants WHERE id = ?', [id])
    return Response.json({ data: updated[0] })
  } catch (error) {
    console.error('[PUT /api/plants/:id]', error)
    return Response.json({ error: 'Failed to update plant' }, { status: 500 })
  }
}

// ============================================
// DELETE /api/plants/:id  (archive)
// ============================================

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession()
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = await params
    const existing = await query<Plant>('SELECT * FROM plants WHERE id = ?', [id])
    if (!existing.length) {
      return Response.json({ error: 'Plant not found' }, { status: 404 })
    }

    const now = new Date().toISOString()
    await execute('UPDATE plants SET is_archived = 1, updated_at = ? WHERE id = ?', [now, id])

    // Audit log
    await execute(
      `INSERT INTO audit_logs (id, entity_type, entity_id, action, changed_by, before_json, created_at)
       VALUES (?, 'plant', ?, 'archive', ?, ?, ?)`,
      [generateId(), id, session.user.id, JSON.stringify(existing[0]), now]
    )

    return Response.json({ message: 'Plant archived successfully' })
  } catch (error) {
    console.error('[DELETE /api/plants/:id]', error)
    return Response.json({ error: 'Failed to archive plant' }, { status: 500 })
  }
}
