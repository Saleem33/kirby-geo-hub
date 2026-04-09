import { query } from '@/lib/tursoClient'
import type { StatsResponse, Region } from '@/types'

export async function GET() {
  try {
    const [
      plantCount,
      officeCount,
      plantCountries,
      officeCountries,
      activePlants,
      activeOffices,
      plantRegions,
      officeRegions,
      topPlantCountries,
      capacityResult,
    ] = await Promise.all([
      query<{ count: number }>('SELECT COUNT(*) as count FROM plants WHERE is_archived = 0'),
      query<{ count: number }>('SELECT COUNT(*) as count FROM offices WHERE is_archived = 0'),
      query<{ country: string }>('SELECT DISTINCT country FROM plants WHERE is_archived = 0'),
      query<{ country: string }>('SELECT DISTINCT country FROM offices WHERE is_archived = 0'),
      query<{ count: number }>("SELECT COUNT(*) as count FROM plants WHERE status = 'active' AND is_archived = 0"),
      query<{ count: number }>("SELECT COUNT(*) as count FROM offices WHERE status = 'active' AND is_archived = 0"),
      query<{ region: string; count: number }>('SELECT region, COUNT(*) as count FROM plants WHERE is_archived = 0 GROUP BY region'),
      query<{ region: string; count: number }>('SELECT region, COUNT(*) as count FROM offices WHERE is_archived = 0 GROUP BY region'),
      query<{ country: string; count: number }>(
        'SELECT country, COUNT(*) as count FROM plants WHERE is_archived = 0 GROUP BY country ORDER BY count DESC LIMIT 5'
      ),
      query<{ total: number }>('SELECT COALESCE(SUM(production_capacity_mt_per_year), 0) as total FROM plants WHERE is_archived = 0'),
    ])

    // Merge countries
    const allCountries = new Set([
      ...plantCountries.map((r) => r.country),
      ...officeCountries.map((r) => r.country),
    ])

    // Merge region counts
    const regionMap = new Map<string, number>()
    for (const r of [...plantRegions, ...officeRegions]) {
      regionMap.set(r.region, (regionMap.get(r.region) || 0) + r.count)
    }

    const regionBreakdown = Array.from(regionMap.entries()).map(([region, count]: [string, number]) => ({
      region: region as Region,
      count,
    }))

    const stats: StatsResponse = {
      totalPlants: plantCount[0]?.count ?? 0,
      totalOffices: officeCount[0]?.count ?? 0,
      totalCountries: allCountries.size,
      activePlants: activePlants[0]?.count ?? 0,
      activeOffices: activeOffices[0]?.count ?? 0,
      regionBreakdown,
      topCountries: topPlantCountries,
      totalCapacity: capacityResult[0]?.total ?? 0,
    }

    return Response.json({ data: stats })
  } catch (error) {
    console.error('[GET /api/stats]', error)
    return Response.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}
