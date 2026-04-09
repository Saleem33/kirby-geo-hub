import { createClient, type Client, type ResultSet } from '@libsql/client'

let client: Client | null = null

export function getTursoClient(): Client {
  if (!client) {
    const url = process.env.TURSO_DATABASE_URL
    const authToken = process.env.TURSO_AUTH_TOKEN

    if (!url) {
      throw new Error('TURSO_DATABASE_URL environment variable is not set')
    }

    client = createClient({
      url,
      authToken,
    })
  }
  return client
}

// ============================================
// QUERY HELPERS
// ============================================

export async function query<T = Record<string, unknown>>(
  sql: string,
  args?: (string | number | boolean | null)[]
): Promise<T[]> {
  const db = getTursoClient()
  const result: ResultSet = await db.execute({ sql, args: args || [] })
  return result.rows as T[]
}

export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  args?: (string | number | boolean | null)[]
): Promise<T | null> {
  const rows = await query<T>(sql, args)
  return rows[0] ?? null
}

export async function execute(
  sql: string,
  args?: (string | number | boolean | null)[]
): Promise<ResultSet> {
  const db = getTursoClient()
  return db.execute({ sql, args: args || [] })
}

export async function batch(
  statements: { sql: string; args?: (string | number | boolean | null)[] }[]
): Promise<ResultSet[]> {
  const db = getTursoClient()
  return db.batch(
    statements.map((s) => ({ sql: s.sql, args: s.args || [] })),
    'write'
  )
}

// ============================================
// DATABASE INITIALIZATION
// ============================================

export async function initializeDatabase(): Promise<void> {
  const db = getTursoClient()

  const statements = [
    // Regions
    `CREATE TABLE IF NOT EXISTS regions (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT (datetime('now'))
    )`,

    // Plants
    `CREATE TABLE IF NOT EXISTS plants (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      name TEXT NOT NULL,
      country TEXT NOT NULL,
      city TEXT NOT NULL,
      location_label TEXT,
      facility_area REAL,
      region TEXT NOT NULL DEFAULT 'OTHER',
      latitude REAL NOT NULL DEFAULT 0,
      longitude REAL NOT NULL DEFAULT 0,
      production_capacity_mt_per_year REAL,
      status TEXT NOT NULL DEFAULT 'active',
      status_notes TEXT,
      opened_year INTEGER,
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )`,

    // Offices
    `CREATE TABLE IF NOT EXISTS offices (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      name TEXT NOT NULL,
      country TEXT NOT NULL,
      city TEXT NOT NULL,
      address TEXT,
      region TEXT NOT NULL DEFAULT 'OTHER',
      latitude REAL NOT NULL DEFAULT 0,
      longitude REAL NOT NULL DEFAULT 0,
      phone TEXT,
      email TEXT,
      contact_person TEXT,
      responsibility_notes TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )`,

    // Office-Plant Links
    `CREATE TABLE IF NOT EXISTS office_plant_links (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      office_id TEXT NOT NULL REFERENCES offices(id) ON DELETE CASCADE,
      plant_id TEXT NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
      UNIQUE(office_id, plant_id)
    )`,

    // Users
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'viewer',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`,

    // Audit Logs
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      changed_by TEXT NOT NULL,
      before_json TEXT,
      after_json TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`,

    // Indexes
    `CREATE INDEX IF NOT EXISTS idx_plants_country ON plants(country)`,
    `CREATE INDEX IF NOT EXISTS idx_plants_region ON plants(region)`,
    `CREATE INDEX IF NOT EXISTS idx_plants_status ON plants(status)`,
    `CREATE INDEX IF NOT EXISTS idx_plants_archived ON plants(is_archived)`,
    `CREATE INDEX IF NOT EXISTS idx_offices_country ON offices(country)`,
    `CREATE INDEX IF NOT EXISTS idx_offices_region ON offices(region)`,
    `CREATE INDEX IF NOT EXISTS idx_offices_status ON offices(status)`,
    `CREATE INDEX IF NOT EXISTS idx_offices_archived ON offices(is_archived)`,
    `CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id)`,
  ]

  await db.batch(
    statements.map((sql) => ({ sql, args: [] })),
    'write'
  )
}

// ============================================
// SEED DATA (for development)
// ============================================

export async function seedDatabase(): Promise<void> {
  const db = getTursoClient()

  // Always upsert users so credentials are always correct
  await db.batch(
    [
      { sql: `INSERT OR REPLACE INTO users (id, name, email, password_hash, role) VALUES ('u1', 'Admin User', 'admin@kirby.com', '$2a$12$aUgy.N4ZKItkg10/KdB5Fu6F.yV9TW7rC1669iEooRbbIKDAjWub.', 'admin')`, args: [] },
      { sql: `INSERT OR REPLACE INTO users (id, name, email, password_hash, role) VALUES ('u2', 'Viewer User', 'viewer@kirby.com', '$2a$12$yKA1YbJGYVpTPf3p8OEdSOgSKCczWyYGrg7/ThsK7qwUQKe.T7kmu', 'viewer')`, args: [] },
    ],
    'write'
  )

  // Check if already seeded
  const existing = await query('SELECT COUNT(*) as count FROM plants')
  if ((existing[0] as { count: number }).count > 0) return

  await db.batch(
    [
      // Default regions
      { sql: `INSERT OR IGNORE INTO regions (id, name, code) VALUES ('r1', 'Asia', 'ASIA')`, args: [] },
      { sql: `INSERT OR IGNORE INTO regions (id, name, code) VALUES ('r2', 'Middle East', 'MIDDLE_EAST')`, args: [] },
      { sql: `INSERT OR IGNORE INTO regions (id, name, code) VALUES ('r3', 'Africa', 'AFRICA')`, args: [] },
      { sql: `INSERT OR IGNORE INTO regions (id, name, code) VALUES ('r4', 'Other', 'OTHER')`, args: [] },

      // Sample plants
      { sql: `INSERT OR IGNORE INTO plants (id, name, country, city, location_label, region, latitude, longitude, production_capacity_mt_per_year, status, opened_year) VALUES ('p1', 'Kirby Plant - Shanghai', 'China', 'Shanghai', 'Pudong Industrial Zone', 'ASIA', 31.2304, 121.4737, 150000, 'active', 2005)`, args: [] },
      { sql: `INSERT OR IGNORE INTO plants (id, name, country, city, location_label, region, latitude, longitude, production_capacity_mt_per_year, status, opened_year) VALUES ('p2', 'Kirby Plant - Mumbai', 'India', 'Mumbai', 'Navi Mumbai Industrial Area', 'ASIA', 19.076, 72.8777, 80000, 'active', 2008)`, args: [] },
      { sql: `INSERT OR IGNORE INTO plants (id, name, country, city, location_label, region, latitude, longitude, production_capacity_mt_per_year, status, opened_year) VALUES ('p3', 'Kirby Plant - Dubai', 'UAE', 'Dubai', 'Jebel Ali Free Zone', 'MIDDLE_EAST', 25.2048, 55.2708, 120000, 'active', 2003)`, args: [] },
      { sql: `INSERT OR IGNORE INTO plants (id, name, country, city, location_label, region, latitude, longitude, production_capacity_mt_per_year, status, opened_year) VALUES ('p4', 'Kirby Plant - Lagos', 'Nigeria', 'Lagos', 'Apapa Industrial Estate', 'AFRICA', 6.5244, 3.3792, 60000, 'active', 2012)`, args: [] },
      { sql: `INSERT OR IGNORE INTO plants (id, name, country, city, location_label, region, latitude, longitude, production_capacity_mt_per_year, status, opened_year) VALUES ('p5', 'Kirby Plant - Riyadh', 'Saudi Arabia', 'Riyadh', 'King Abdullah Economic City', 'MIDDLE_EAST', 24.6877, 46.7219, 200000, 'active', 2010)`, args: [] },
      { sql: `INSERT OR IGNORE INTO plants (id, name, country, city, location_label, region, latitude, longitude, production_capacity_mt_per_year, status, opened_year) VALUES ('p6', 'Kirby Plant - Johannesburg', 'South Africa', 'Johannesburg', 'Germiston Industrial Zone', 'AFRICA', -26.2041, 28.0473, 45000, 'active', 2015)`, args: [] },
      { sql: `INSERT OR IGNORE INTO plants (id, name, country, city, location_label, region, latitude, longitude, production_capacity_mt_per_year, status, opened_year) VALUES ('p7', 'Kirby Plant - Bangkok', 'Thailand', 'Bangkok', 'Laem Chabang Industrial Estate', 'ASIA', 13.7563, 100.5018, 95000, 'active', 2007)`, args: [] },
      { sql: `INSERT OR IGNORE INTO plants (id, name, country, city, location_label, region, latitude, longitude, production_capacity_mt_per_year, status, opened_year) VALUES ('p8', 'Kirby Plant - Cairo', 'Egypt', 'Cairo', '10th of Ramadan City', 'AFRICA', 30.0444, 31.2357, 70000, 'inactive', 2009)`, args: [] },

      // Sample offices
      { sql: `INSERT OR IGNORE INTO offices (id, name, country, city, address, region, latitude, longitude, phone, email, contact_person, status) VALUES ('o1', 'Kirby Asia HQ', 'Singapore', 'Singapore', '1 Raffles Place, Singapore 048616', 'ASIA', 1.2966, 103.8498, '+65-6222-3333', 'asia@kirby.com', 'David Chen', 'active')`, args: [] },
      { sql: `INSERT OR IGNORE INTO offices (id, name, country, city, address, region, latitude, longitude, phone, email, contact_person, status) VALUES ('o2', 'Kirby Middle East Office', 'UAE', 'Dubai', 'Dubai World Trade Centre', 'MIDDLE_EAST', 25.2285, 55.2898, '+971-4-300-4000', 'me@kirby.com', 'Ahmed Al-Rashid', 'active')`, args: [] },
      { sql: `INSERT OR IGNORE INTO offices (id, name, country, city, address, region, latitude, longitude, phone, email, contact_person, status) VALUES ('o3', 'Kirby Africa Office', 'South Africa', 'Cape Town', '15 Alice Lane, Sandton', 'AFRICA', -33.9249, 18.4241, '+27-11-555-9000', 'africa@kirby.com', 'Thabo Nkosi', 'active')`, args: [] },
      { sql: `INSERT OR IGNORE INTO offices (id, name, country, city, address, region, latitude, longitude, phone, email, contact_person, status) VALUES ('o4', 'Kirby India Office', 'India', 'New Delhi', 'DLF Cyber City, Gurugram', 'ASIA', 28.4595, 77.0266, '+91-124-444-5555', 'india@kirby.com', 'Priya Sharma', 'active')`, args: [] },
      { sql: `INSERT OR IGNORE INTO offices (id, name, country, city, address, region, latitude, longitude, phone, email, contact_person, status) VALUES ('o5', 'Kirby Saudi Arabia Office', 'Saudi Arabia', 'Riyadh', 'Kingdom Tower, Al Urubah Road', 'MIDDLE_EAST', 24.7136, 46.6753, '+966-11-200-3000', 'ksa@kirby.com', 'Khalid Al-Saud', 'active')`, args: [] },

      // Office-plant links
      { sql: `INSERT OR IGNORE INTO office_plant_links (id, office_id, plant_id) VALUES ('l1', 'o1', 'p1')`, args: [] },
      { sql: `INSERT OR IGNORE INTO office_plant_links (id, office_id, plant_id) VALUES ('l2', 'o1', 'p2')`, args: [] },
      { sql: `INSERT OR IGNORE INTO office_plant_links (id, office_id, plant_id) VALUES ('l3', 'o1', 'p7')`, args: [] },
      { sql: `INSERT OR IGNORE INTO office_plant_links (id, office_id, plant_id) VALUES ('l4', 'o2', 'p3')`, args: [] },
      { sql: `INSERT OR IGNORE INTO office_plant_links (id, office_id, plant_id) VALUES ('l5', 'o5', 'p5')`, args: [] },
      { sql: `INSERT OR IGNORE INTO office_plant_links (id, office_id, plant_id) VALUES ('l6', 'o3', 'p4')`, args: [] },
      { sql: `INSERT OR IGNORE INTO office_plant_links (id, office_id, plant_id) VALUES ('l7', 'o3', 'p6')`, args: [] },
      { sql: `INSERT OR IGNORE INTO office_plant_links (id, office_id, plant_id) VALUES ('l8', 'o3', 'p8')`, args: [] },
      { sql: `INSERT OR IGNORE INTO office_plant_links (id, office_id, plant_id) VALUES ('l9', 'o4', 'p2')`, args: [] },

      // Default admin user (password: Admin1234!)
      { sql: `INSERT OR IGNORE INTO users (id, name, email, password_hash, role) VALUES ('u1', 'Admin User', 'admin@kirby.com', '$2a$12$aUgy.N4ZKItkg10/KdB5Fu6F.yV9TW7rC1669iEooRbbIKDAjWub.', 'admin')`, args: [] },
      // Default viewer user (password: Viewer1234!)
      { sql: `INSERT OR IGNORE INTO users (id, name, email, password_hash, role) VALUES ('u2', 'Viewer User', 'viewer@kirby.com', '$2a$12$yKA1YbJGYVpTPf3p8OEdSOgSKCczWyYGrg7/ThsK7qwUQKe.T7kmu', 'viewer')`, args: [] },
    ],
    'write'
  )
}
