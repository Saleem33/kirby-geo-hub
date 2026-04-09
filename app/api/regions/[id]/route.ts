import { NextRequest } from 'next/server'
import { execute, query } from '@/lib/tursoClient'
import { getSession } from '@/lib/auth'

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
    const existing = await query('SELECT * FROM regions WHERE id = ?', [id])
    if (!existing.length) {
      return Response.json({ error: 'Region not found' }, { status: 404 })
    }

    await execute('DELETE FROM regions WHERE id = ?', [id])
    return Response.json({ message: 'Region deleted' })
  } catch (error) {
    console.error('[DELETE /api/regions/:id]', error)
    return Response.json({ error: 'Failed to delete region' }, { status: 500 })
  }
}
