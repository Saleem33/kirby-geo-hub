'use client'

import { plantsApi } from '@/lib/apiClient'
import { PlantsCache, CacheManager } from '@/lib/indexedDb'
import type { Plant, PlantInput, FilterState } from '@/types'
import { searchMatches } from '@/lib/utils'

// ============================================
// PLANT SERVICE
// Handles data fetching, caching, and filtering
// ============================================

export const plantService = {
  // Fetch all plants (with IndexedDB caching)
  async getAll(forceRefresh = false): Promise<Plant[]> {
    const isStale = await CacheManager.isCacheStale()
    const cacheCount = await PlantsCache.count()

    if (!forceRefresh && !isStale && cacheCount > 0) {
      return PlantsCache.getAll()
    }

    try {
      const response = await plantsApi.getAll({ pageSize: '500' })
      const plants = response.data

      await PlantsCache.clear()
      await PlantsCache.bulkInsert(plants)
      await CacheManager.setLastSync()

      return plants
    } catch (error) {
      // Fallback to cache on network error
      const cached = await PlantsCache.getAll()
      if (cached.length > 0) return cached
      throw error
    }
  },

  // Get single plant (try cache first)
  async getOne(id: string): Promise<Plant | null> {
    const cached = await PlantsCache.getOne(id)
    if (cached) return cached

    try {
      const response = await plantsApi.getOne(id)
      return response.data
    } catch {
      return null
    }
  },

  // Create plant and update cache
  async create(data: PlantInput): Promise<Plant> {
    const response = await plantsApi.create(data)
    const plant = response.data
    await PlantsCache.put(plant)
    return plant
  },

  // Update plant and refresh cache
  async update(id: string, data: Partial<PlantInput>): Promise<Plant> {
    const response = await plantsApi.update(id, data)
    const plant = response.data
    await PlantsCache.put(plant)
    return plant
  },

  // Archive plant and remove from cache
  async archive(id: string): Promise<void> {
    await plantsApi.archive(id)
    await PlantsCache.delete(id)
  },

  // Filter plants in memory
  filterPlants(plants: Plant[], filters: FilterState): Plant[] {
    return plants.filter((plant) => {
      if (plant.is_archived) return false

      if (filters.search && !searchMatches(plant, filters.search)) return false

      if (filters.countries.length > 0 && !filters.countries.includes(plant.country)) return false

      if (filters.regions.length > 0 && !filters.regions.includes(plant.region)) return false

      if (filters.statuses.length > 0 && !filters.statuses.includes(plant.status)) return false

      if (filters.capacityMin !== null && plant.production_capacity_mt_per_year !== null) {
        if (plant.production_capacity_mt_per_year < filters.capacityMin) return false
      }

      if (filters.capacityMax !== null && plant.production_capacity_mt_per_year !== null) {
        if (plant.production_capacity_mt_per_year > filters.capacityMax) return false
      }

      return true
    })
  },

  // Get unique countries from plants
  getCountries(plants: Plant[]): string[] {
    const countries = Array.from(new Set(plants.map((p) => p.country)))
    return countries.sort()
  },
}
