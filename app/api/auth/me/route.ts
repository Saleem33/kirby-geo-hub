import { getSession } from '@/lib/auth'

export async function GET() {
  try {
    const session = await getSession()
    return Response.json({ user: session?.user ?? null })
  } catch (error) {
    console.error('[GET /api/auth/me]', error)
    return Response.json({ user: null })
  }
}
