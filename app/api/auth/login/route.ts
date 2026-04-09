import { NextRequest } from 'next/server'
import bcrypt from 'bcryptjs'
import { queryOne } from '@/lib/tursoClient'
import { setSession } from '@/lib/auth'
import { LoginSchema } from '@/lib/schemas'
import type { UserWithPassword } from '@/types'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = LoginSchema.parse(body)

    const user = await queryOne<UserWithPassword>(
      'SELECT * FROM users WHERE email = ? AND is_active = 1',
      [email]
    )

    if (!user) {
      return Response.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    const isValid = await bcrypt.compare(password, user.password_hash)
    if (!isValid) {
      return Response.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    await setSession({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    })

    return Response.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    console.error('[POST /api/auth/login]', error)
    return Response.json({ error: 'Login failed' }, { status: 500 })
  }
}
