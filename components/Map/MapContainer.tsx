'use client'

import dynamic from 'next/dynamic'
import type { Plant, Office, MapState, LocationType } from '@/types'
import { PageLoader } from '@/components/UI/LoadingSpinner'

// Dynamic import to avoid SSR issues with Leaflet
const LeafletMap = dynamic(() => import('./LeafletMap'), {
  ssr: false,
  loading: () => <PageLoader label="Loading map..." />,
})

interface MapContainerProps {
  plants: Plant[]
  offices: Office[]
  mapState: MapState
  onLocationSelect: (id: string, type: LocationType) => void
  onMapMoved?: (center: [number, number], zoom: number) => void
}

export function MapContainer({
  plants,
  offices,
  mapState,
  onLocationSelect,
  onMapMoved,
}: MapContainerProps) {
  return (
    <div className="relative h-full w-full">
      <LeafletMap
        plants={plants}
        offices={offices}
        mapState={mapState}
        onLocationSelect={onLocationSelect}
        onMapMoved={onMapMoved}
      />
    </div>
  )
}
