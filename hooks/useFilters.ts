'use client'

import { useState, useCallback, useMemo } from 'react'
import type { FilterState, Plant, Office, Region } from '@/types'
import { plantService } from '@/services/plantService'
import { officeService } from '@/services/officeService'

const DEFAULT_FILTERS: FilterState = {
  search: '',
  countries: [],
  regions: [],
  types: ['plant', 'office'],
  statuses: [],
  capacityMin: null,
  capacityMax: null,
  showArchived: false,
}

export function useFilters(plants: Plant[], offices: Office[]) {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)

  const setSearch = useCallback((search: string) => {
    setFilters((prev) => ({ ...prev, search }))
  }, [])

  const toggleCountry = useCallback((country: string) => {
    setFilters((prev) => ({
      ...prev,
      countries: prev.countries.includes(country)
        ? prev.countries.filter((c) => c !== country)
        : [...prev.countries, country],
    }))
  }, [])

  const toggleRegion = useCallback((region: Region) => {
    setFilters((prev) => ({
      ...prev,
      regions: prev.regions.includes(region)
        ? prev.regions.filter((r) => r !== region)
        : [...prev.regions, region],
    }))
  }, [])

  const toggleType = useCallback((type: 'plant' | 'office') => {
    setFilters((prev) => ({
      ...prev,
      types: prev.types.includes(type)
        ? prev.types.filter((t) => t !== type)
        : [...prev.types, type],
    }))
  }, [])

  const toggleStatus = useCallback((status: string) => {
    setFilters((prev) => ({
      ...prev,
      statuses: prev.statuses.includes(status)
        ? prev.statuses.filter((s) => s !== status)
        : [...prev.statuses, status],
    }))
  }, [])

  const setCapacityRange = useCallback((min: number | null, max: number | null) => {
    setFilters((prev) => ({ ...prev, capacityMin: min, capacityMax: max }))
  }, [])

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
  }, [])

  const updateFilters = useCallback((updates: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...updates }))
  }, [])

  // Filtered results
  const filteredPlants = useMemo(() => {
    if (!filters.types.includes('plant')) return []
    return plantService.filterPlants(plants, filters)
  }, [plants, filters])

  const filteredOffices = useMemo(() => {
    if (!filters.types.includes('office')) return []
    return officeService.filterOffices(offices, filters)
  }, [offices, filters])

  // Available filter options
  const availableCountries = useMemo(() => {
    const allCountries = new Set([
      ...plants.map((p) => p.country),
      ...offices.map((o) => o.country),
    ])
    return Array.from(allCountries).sort()
  }, [plants, offices])

  const hasActiveFilters = useMemo(() => {
    return (
      !!filters.search ||
      filters.countries.length > 0 ||
      filters.regions.length > 0 ||
      filters.statuses.length > 0 ||
      filters.capacityMin !== null ||
      filters.capacityMax !== null ||
      filters.types.length < 2
    )
  }, [filters])

  return {
    filters,
    filteredPlants,
    filteredOffices,
    availableCountries,
    hasActiveFilters,
    setSearch,
    toggleCountry,
    toggleRegion,
    toggleType,
    toggleStatus,
    setCapacityRange,
    resetFilters,
    updateFilters,
  }
}
