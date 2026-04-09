import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import type { AuthSession, UserRole } from '@/types'

const SECRET = new TextEncoder().encode(
  process.env.AUTH_SECRET || 'fallback-dev-secret-min-32-chars-long'
)
const COOKIE_NAME = 'kirby-geohub-session'
const TOKEN_EXPIRY = '8h'

// ============================================
// TOKEN MANAGEMENT
// ============================================

export async function createToken(payload: AuthSession['user']): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(SECRET)
}

export async function verifyToken(token: string): Promise<AuthSession['user'] | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET)
    return payload as AuthSession['user']
  } catch {
    return null
  }
}

// ============================================
// SESSION MANAGEMENT (Server-side)
// ============================================

export async function getSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(COOKIE_NAME)?.value
  if (!token) return null

  const user = await verifyToken(token)
  if (!user) return null

  return {
    user,
    expires: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
  }
}

export async function setSession(user: AuthSession['user']): Promise<void> {
  const token = await createToken(user)
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 8 * 60 * 60, // 8 hours
    path: '/',
  })
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}

// ============================================
// AUTHORIZATION HELPERS
// ============================================

export async function requireAuth(): Promise<AuthSession['user']> {
  const session = await getSession()
  if (!session) {
    throw new Error('Unauthorized')
  }
  return session.user
}

export async function requireAdmin(): Promise<AuthSession['user']> {
  const user = await requireAuth()
  if (user.role !== 'admin') {
    throw new Error('Forbidden: Admin access required')
  }
  return user
}

export function isAdmin(role: UserRole): boolean {
  return role === 'admin'
}

// ============================================
// RESPONSE HELPERS
// ============================================

export function unauthorizedResponse(message = 'Unauthorized') {
  return Response.json({ error: message }, { status: 401 })
}

export function forbiddenResponse(message = 'Forbidden') {
  return Response.json({ error: message }, { status: 403 })
}
