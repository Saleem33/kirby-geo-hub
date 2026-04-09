'use client'

import { useState, useEffect, useCallback } from 'react'
import { PlantsCache, OfficesCache, CacheManager } from '@/lib/indexedDb'
import { plantService } from '@/services/plantService'
import { officeService } from '@/services/officeService'
import type { Plant, Office } from '@/types'

export function useLocationData() {
  const [plants, setPlants] = useState<Plant[]>([])
  const [offices, setOffices] = useState<Office[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastSync, setLastSync] = useState<Date | null>(null)

  const loadData = useCallback(async (forceRefresh = false) => {
    setIsLoading(true)
    setError(null)
    try {
      const [plantsData, officesData] = await Promise.all([
        plantService.getAll(forceRefresh),
        officeService.getAll(forceRefresh),
      ])
      setPlants(plantsData)
      setOffices(officesData)
      const sync = await CacheManager.getLastSync()
      setLastSync(sync)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const refresh = useCallback(() => loadData(true), [loadData])

  const updatePlant = useCallback((plant: Plant) => {
    setPlants((prev) => prev.map((p) => (p.id === plant.id ? plant : p)))
    PlantsCache.put(plant)
  }, [])

  const removePlant = useCallback((id: string) => {
    setPlants((prev) => prev.filter((p) => p.id !== id))
    PlantsCache.delete(id)
  }, [])

  const addPlant = useCallback((plant: Plant) => {
    setPlants((prev) => [...prev, plant])
    PlantsCache.put(plant)
  }, [])

  const updateOffice = useCallback((office: Office) => {
    setOffices((prev) => prev.map((o) => (o.id === office.id ? office : o)))
    OfficesCache.put(office)
  }, [])

  const removeOffice = useCallback((id: string) => {
    setOffices((prev) => prev.filter((o) => o.id !== id))
    OfficesCache.delete(id)
  }, [])

  const addOffice = useCallback((office: Office) => {
    setOffices((prev) => [...prev, office])
    OfficesCache.put(office)
  }, [])

  return {
    plants,
    offices,
    isLoading,
    error,
    lastSync,
    refresh,
    updatePlant,
    removePlant,
    addPlant,
    updateOffice,
    removeOffice,
    addOffice,
  }
}
