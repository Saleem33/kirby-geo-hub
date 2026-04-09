'use client'

import { officesApi } from '@/lib/apiClient'
import { OfficesCache, CacheManager } from '@/lib/indexedDb'
import type { Office, OfficeInput, FilterState } from '@/types'
import { searchMatches } from '@/lib/utils'

export const officeService = {
  async getAll(forceRefresh = false): Promise<Office[]> {
    const isStale = await CacheManager.isCacheStale()
    const cacheCount = await OfficesCache.count()

    if (!forceRefresh && !isStale && cacheCount > 0) {
      return OfficesCache.getAll()
    }

    try {
      const response = await officesApi.getAll({ pageSize: '500' })
      const offices = response.data

      await OfficesCache.clear()
      await OfficesCache.bulkInsert(offices)

      return offices
    } catch (error) {
      const cached = await OfficesCache.getAll()
      if (cached.length > 0) return cached
      throw error
    }
  },

  async getOne(id: string): Promise<Office | null> {
    const cached = await OfficesCache.getOne(id)
    if (cached) return cached

    try {
      const response = await officesApi.getOne(id)
      return response.data
    } catch {
      return null
    }
  },

  async create(data: OfficeInput): Promise<Office> {
    const response = await officesApi.create(data)
    const office = response.data
    await OfficesCache.put(office)
    return office
  },

  async update(id: string, data: Partial<OfficeInput>): Promise<Office> {
    const response = await officesApi.update(id, data)
    const office = response.data
    await OfficesCache.put(office)
    return office
  },

  async archive(id: string): Promise<void> {
    await officesApi.archive(id)
    await OfficesCache.delete(id)
  },

  filterOffices(offices: Office[], filters: FilterState): Office[] {
    return offices.filter((office) => {
      if (office.is_archived) return false
      if (filters.search && !searchMatches(office, filters.search)) return false
      if (filters.countries.length > 0 && !filters.countries.includes(office.country)) return false
      if (filters.regions.length > 0 && !filters.regions.includes(office.region)) return false
      if (filters.statuses.length > 0 && !filters.statuses.includes(office.status)) return false
      return true
    })
  },

  getCountries(offices: Office[]): string[] {
    const countries = Array.from(new Set(offices.map((o) => o.country)))
    return countries.sort()
  },
}
