import { clearSession } from '@/lib/auth'

export async function POST() {
  try {
    await clearSession()
    return Response.json({ message: 'Logged out successfully' })
  } catch (error) {
    console.error('[POST /api/auth/logout]', error)
    return Response.json({ error: 'Logout failed' }, { status: 500 })
  }
}
