import { NextRequest } from 'next/server'
import { execute, query } from '@/lib/tursoClient'
import { getSession } from '@/lib/auth'
import { ImportRequestSchema } from '@/lib/schemas'
import { generateId } from '@/lib/utils'
import type { ImportResult } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const session = await getSession()
    if (!session || session.user.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { entityType, rows } = ImportRequestSchema.parse(body)

    const validRows = rows.filter((r) => r.isValid && r.action !== 'skip')

    const result: ImportResult = {
      total: validRows.length,
      inserted: 0,
      updated: 0,
      skipped: 0,
      errors: [],
    }

    const now = new Date().toISOString()

    for (const row of validRows) {
      try {
        if (entityType === 'plant') {
          const data = row.parsed as Record<string, unknown>
          if (row.action === 'insert') {
            const id = generateId()
            await execute(
              `INSERT INTO plants (id, name, country, city, location_label, facility_area, region, latitude, longitude,
                production_capacity_mt_per_year, status, status_notes, opened_year, is_archived, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
              [
                id, String(data.name || ''), String(data.country || ''), String(data.city || ''),
                String(data.location_label || '') || null,
                data.facility_area ? Number(data.facility_area) : null,
                String(data.region || 'OTHER'),
                Number(data.latitude || 0), Number(data.longitude || 0),
                data.production_capacity_mt_per_year ? Number(data.production_capacity_mt_per_year) : null,
                String(data.status || 'active'),
                String(data.status_notes || '') || null,
                data.opened_year ? Number(data.opened_year) : null,
                now, now,
              ]
            )
            result.inserted++
          } else if (row.action === 'update') {
            // Find existing by name + country
            const existing = await query<{ id: string }>(
              'SELECT id FROM plants WHERE name = ? AND country = ? AND is_archived = 0',
              [String(data.name), String(data.country)]
            )
            if (existing.length) {
              await execute(
                `UPDATE plants SET city = ?, latitude = ?, longitude = ?,
                 production_capacity_mt_per_year = ?, status = ?, updated_at = ?
                 WHERE id = ?`,
                [
                  String(data.city || ''),
                  Number(data.latitude || 0), Number(data.longitude || 0),
                  data.production_capacity_mt_per_year ? Number(data.production_capacity_mt_per_year) : null,
                  String(data.status || 'active'),
                  now, existing[0].id,
                ]
              )
              result.updated++
            } else {
              result.skipped++
            }
          }
        } else if (entityType === 'office') {
          const data = row.parsed as Record<string, unknown>
          if (row.action === 'insert') {
            const id = generateId()
            await execute(
              `INSERT INTO offices (id, name, country, city, address, region, latitude, longitude,
                phone, email, contact_person, responsibility_notes, status, is_archived, created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
              [
                id, String(data.name || ''), String(data.country || ''), String(data.city || ''),
                String(data.address || '') || null,
                String(data.region || 'OTHER'),
                Number(data.latitude || 0), Number(data.longitude || 0),
                String(data.phone || '') || null, String(data.email || '') || null,
                String(data.contact_person || '') || null,
                String(data.responsibility_notes || '') || null,
                String(data.status || 'active'),
                now, now,
              ]
            )
            result.inserted++
          } else if (row.action === 'update') {
            const existing = await query<{ id: string }>(
              'SELECT id FROM offices WHERE name = ? AND country = ? AND is_archived = 0',
              [String(data.name), String(data.country)]
            )
            if (existing.length) {
              await execute(
                `UPDATE offices SET city = ?, latitude = ?, longitude = ?,
                 status = ?, updated_at = ? WHERE id = ?`,
                [
                  String(data.city || ''),
                  Number(data.latitude || 0), Number(data.longitude || 0),
                  String(data.status || 'active'), now, existing[0].id,
                ]
              )
              result.updated++
            } else {
              result.skipped++
            }
          }
        }
      } catch (rowError) {
        result.errors.push(`Row ${row.index}: ${(rowError as Error).message}`)
        result.skipped++
      }
    }

    return Response.json({ data: result })
  } catch (error) {
    console.error('[POST /api/import]', error)
    return Response.json({ error: 'Import failed' }, { status: 500 })
  }
}
