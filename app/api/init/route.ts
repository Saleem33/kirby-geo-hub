import { initializeDatabase, seedDatabase } from '@/lib/tursoClient'

// One-time initialization endpoint
// Call POST /api/init to set up the database

export async function POST() {
  try {
    await initializeDatabase()
    await seedDatabase()
    return Response.json({ message: 'Database initialized and seeded successfully' })
  } catch (error) {
    console.error('[POST /api/init]', error)
    return Response.json({ error: 'Initialization failed', details: String(error) }, { status: 500 })
  }
}

export async function GET() {
  return Response.json({
    message: 'Send a POST request to this endpoint to initialize and seed the database',
  })
}
