import { NextRequest } from 'next/server'
import { query, execute } from '@/lib/tursoClient'
import { getSession } from '@/lib/auth'
import { OfficeUpdateSchema } from '@/lib/schemas'
import type { Office } from '@/types'
import { generateId } from '@/lib/utils'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const office = await query<Office>('SELECT * FROM offices WHERE id = ?', [id])
    if (!office.length) {
      return Response.json({ error: 'Office not found' }, { status: 404 })
    }

    const linkedPlants = await query(
      `SELECT p.* FROM plants p
       JOIN office_plant_links opl ON opl.plant_id = p.id
       WHERE opl.office_id = ? AND p.is_archived = 0`,
      [id]
    )

    return Response.json({ data: { ...office[0], linked_plants: linkedPlants } })
  } catch (error) {
    console.error('[GET /api/offices/:id]', error)
    return Response.json({ error: 'Failed to fetch office' }, { status: 500 })
  }
}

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
    const existing = await query<Office>('SELECT * FROM offices WHERE id = ?', [id])
    if (!existing.length) {
      return Response.json({ error: 'Office not found' }, { status: 404 })
    }

    const body = await request.json()
    const data = OfficeUpdateSchema.parse(body)
    const now = new Date().toISOString()

    const fields: string[] = []
    const args: (string | number | boolean | null)[] = []

    if (data.name !== undefined) { fields.push('name = ?'); args.push(data.name) }
    if (data.country !== undefined) { fields.push('country = ?'); args.push(data.country) }
    if (data.city !== undefined) { fields.push('city = ?'); args.push(data.city) }
    if (data.address !== undefined) { fields.push('address = ?'); args.push(data.address ?? null) }
    if (data.region !== undefined) { fields.push('region = ?'); args.push(data.region) }
    if (data.latitude !== undefined) { fields.push('latitude = ?'); args.push(data.latitude ?? 0) }
    if (data.longitude !== undefined) { fields.push('longitude = ?'); args.push(data.longitude ?? 0) }
    if (data.phone !== undefined) { fields.push('phone = ?'); args.push(data.phone ?? null) }
    if (data.email !== undefined) { fields.push('email = ?'); args.push(data.email ?? null) }
    if (data.contact_person !== undefined) { fields.push('contact_person = ?'); args.push(data.contact_person ?? null) }
    if (data.responsibility_notes !== undefined) { fields.push('responsibility_notes = ?'); args.push(data.responsibility_notes ?? null) }
    if (data.status !== undefined) { fields.push('status = ?'); args.push(data.status) }

    if (!fields.length) {
      return Response.json({ error: 'No fields to update' }, { status: 400 })
    }

    fields.push('updated_at = ?')
    args.push(now, id)

    await execute(`UPDATE offices SET ${fields.join(', ')} WHERE id = ?`, args)

    await execute(
      `INSERT INTO audit_logs (id, entity_type, entity_id, action, changed_by, before_json, after_json, created_at)
       VALUES (?, 'office', ?, 'update', ?, ?, ?, ?)`,
      [generateId(), id, session.user.id, JSON.stringify(existing[0]), JSON.stringify(data), now]
    )

    const updated = await query<Office>('SELECT * FROM offices WHERE id = ?', [id])
    return Response.json({ data: updated[0] })
  } catch (error) {
    console.error('[PUT /api/offices/:id]', error)
    return Response.json({ error: 'Failed to update office' }, { status: 500 })
  }
}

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
    const existing = await query<Office>('SELECT * FROM offices WHERE id = ?', [id])
    if (!existing.length) {
      return Response.json({ error: 'Office not found' }, { status: 404 })
    }

    const now = new Date().toISOString()
    await execute('UPDATE offices SET is_archived = 1, updated_at = ? WHERE id = ?', [now, id])

    await execute(
      `INSERT INTO audit_logs (id, entity_type, entity_id, action, changed_by, before_json, created_at)
       VALUES (?, 'office', ?, 'archive', ?, ?, ?)`,
      [generateId(), id, session.user.id, JSON.stringify(existing[0]), now]
    )

    return Response.json({ message: 'Office archived successfully' })
  } catch (error) {
    console.error('[DELETE /api/offices/:id]', error)
    return Response.json({ error: 'Failed to archive office' }, { status: 500 })
  }
}
