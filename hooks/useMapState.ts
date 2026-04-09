'use client'

import { useState, useCallback } from 'react'
import type { MapState, LocationType, MapView } from '@/types'
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '@/lib/utils'

const DEFAULT_MAP_STATE: MapState = {
  center: DEFAULT_MAP_CENTER,
  zoom: DEFAULT_MAP_ZOOM,
  selectedId: null,
  selectedType: null,
  highlightedIds: [],
  showPlants: true,
  showOffices: true,
  mapView: 'street',
}

export function useMapState() {
  const [mapState, setMapState] = useState<MapState>(DEFAULT_MAP_STATE)

  const selectLocation = useCallback((id: string, type: LocationType) => {
    setMapState((prev) => ({ ...prev, selectedId: id, selectedType: type }))
  }, [])

  const clearSelection = useCallback(() => {
    setMapState((prev) => ({
      ...prev,
      selectedId: null,
      selectedType: null,
    }))
  }, [])

  const flyTo = useCallback((lat: number, lng: number, zoom = 12) => {
    setMapState((prev) => ({ ...prev, center: [lat, lng], zoom }))
  }, [])

  const togglePlants = useCallback(() => {
    setMapState((prev) => ({ ...prev, showPlants: !prev.showPlants }))
  }, [])

  const toggleOffices = useCallback(() => {
    setMapState((prev) => ({ ...prev, showOffices: !prev.showOffices }))
  }, [])

  const setHighlighted = useCallback((ids: string[]) => {
    setMapState((prev) => ({ ...prev, highlightedIds: ids }))
  }, [])

  const resetView = useCallback(() => {
    setMapState((prev) => ({
      ...prev,
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
    }))
  }, [])

  const toggleMapView = useCallback(() => {
    setMapState((prev) => ({
      ...prev,
      mapView: prev.mapView === 'street' ? 'satellite' : 'street',
    }))
  }, [])

  return {
    mapState,
    selectLocation,
    clearSelection,
    flyTo,
    togglePlants,
    toggleOffices,
    toggleMapView,
    setHighlighted,
    resetView,
  }
}
