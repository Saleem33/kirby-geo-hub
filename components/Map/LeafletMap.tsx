'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Plant, Office, MapState, LocationType } from '@/types'
import {
  getMarkerSize,
  PLANT_STATUS_LABELS,
  OFFICE_STATUS_LABELS,
  DEFAULT_MAP_CENTER,
  DEFAULT_MAP_ZOOM,
} from '@/lib/utils'

// ============================================
// ICON FACTORIES
// ============================================

function createPlantIcon(plant: Plant, isSelected: boolean): L.DivIcon {
  const size = getMarkerSize(plant.production_capacity_mt_per_year)
  const color = isSelected ? '#1d4ed8' : '#2563eb'
  const border = isSelected ? '3px solid #93c5fd' : '2px solid #bfdbfe'
  const opacity = plant.status === 'inactive' || plant.status === 'decommissioned' ? '0.6' : '1'
  const shadow = isSelected
    ? '0 0 0 4px rgba(147,197,253,0.5), 0 2px 8px rgba(37,99,235,0.4)'
    : '0 2px 8px rgba(37,99,235,0.4)'

  return L.divIcon({
    html: `<div style="
      width:${size}px;height:${size}px;
      background:${color};border:${border};
      border-radius:50% 50% 50% 0;transform:rotate(-45deg);
      opacity:${opacity};box-shadow:${shadow};
    "></div>`,
    className: 'leaflet-kirby-marker',
    iconSize: [size, size],
    iconAnchor: [size / 4, size],
    popupAnchor: [0, -size],
  })
}

function createOfficeIcon(office: Office, isSelected: boolean): L.DivIcon {
  const size = 26
  const color = isSelected ? '#065f46' : '#059669'
  const border = isSelected ? '3px solid #6ee7b7' : '2px solid #a7f3d0'
  const opacity = office.status === 'inactive' ? '0.6' : '1'
  const shadow = isSelected
    ? '0 0 0 4px rgba(110,231,183,0.4), 0 2px 6px rgba(5,150,105,0.4)'
    : '0 2px 6px rgba(5,150,105,0.4)'

  return L.divIcon({
    html: `<div style="
      width:${size}px;height:${size}px;
      background:${color};border:${border};
      border-radius:4px;opacity:${opacity};box-shadow:${shadow};
      display:flex;align-items:center;justify-content:center;
    "><svg width="14" height="14" viewBox="0 0 24 24" fill="white">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg></div>`,
    className: 'leaflet-kirby-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  })
}

// ============================================
// POPUP HTML
// ============================================

function plantPopupHtml(plant: Plant): string {
  return `
    <div style="font-family:Inter,sans-serif;min-width:180px">
      <div style="font-weight:600;font-size:13px;color:#1e293b;margin-bottom:4px">${plant.name}</div>
      <div style="font-size:11px;color:#64748b;margin-bottom:6px">${plant.city}, ${plant.country}</div>
      <div style="display:flex;flex-direction:column;gap:2px">
        <div style="display:flex;justify-content:space-between;font-size:11px">
          <span style="color:#94a3b8">Status</span>
          <span style="font-weight:500;color:#2563eb">${PLANT_STATUS_LABELS[plant.status] || plant.status}</span>
        </div>
        ${plant.production_capacity_mt_per_year ? `
        <div style="display:flex;justify-content:space-between;font-size:11px">
          <span style="color:#94a3b8">Capacity</span>
          <span style="font-weight:500">${plant.production_capacity_mt_per_year.toLocaleString()} MT/yr</span>
        </div>` : ''}
        ${plant.opened_year ? `
        <div style="display:flex;justify-content:space-between;font-size:11px">
          <span style="color:#94a3b8">Est.</span>
          <span>${plant.opened_year}</span>
        </div>` : ''}
      </div>
    </div>`
}

function officePopupHtml(office: Office): string {
  return `
    <div style="font-family:Inter,sans-serif;min-width:180px">
      <div style="font-weight:600;font-size:13px;color:#1e293b;margin-bottom:4px">${office.name}</div>
      <div style="font-size:11px;color:#64748b;margin-bottom:6px">${office.city}, ${office.country}</div>
      <div style="display:flex;flex-direction:column;gap:2px">
        <div style="display:flex;justify-content:space-between;font-size:11px">
          <span style="color:#94a3b8">Status</span>
          <span style="font-weight:500;color:#059669">${OFFICE_STATUS_LABELS[office.status] || office.status}</span>
        </div>
        ${office.contact_person ? `
        <div style="display:flex;justify-content:space-between;font-size:11px">
          <span style="color:#94a3b8">Contact</span>
          <span>${office.contact_person}</span>
        </div>` : ''}
      </div>
    </div>`
}

// ============================================
// COMPONENT
// ============================================

interface LeafletMapProps {
  plants: Plant[]
  offices: Office[]
  mapState: MapState
  onLocationSelect: (id: string, type: LocationType) => void
  onMapMoved?: (center: [number, number], zoom: number) => void
}

export default function LeafletMap({
  plants,
  offices,
  mapState,
  onLocationSelect,
}: LeafletMapProps) {
  const mapDivRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const plantsLayerRef = useRef<L.LayerGroup | null>(null)
  const officesLayerRef = useRef<L.LayerGroup | null>(null)
  const plantMarkersRef = useRef<Map<string, L.Marker>>(new Map())
  const officeMarkersRef = useRef<Map<string, L.Marker>>(new Map())
  const tileLayerRef = useRef<L.TileLayer | null>(null)

  // ── Initialize map ──────────────────────────────────────────────
  useEffect(() => {
    const container = mapDivRef.current
    if (!container) return

    // Guard: if a map is already stored in our ref, skip re-init
    if (mapRef.current) return

    // Safety: clear any stale Leaflet ID left by HMR or Strict Mode
    const leafletContainer = container as HTMLElement & { _leaflet_id?: number }
    if (leafletContainer._leaflet_id !== undefined) {
      delete leafletContainer._leaflet_id
    }

    const map = L.map(container, {
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      zoomControl: false,
    })

    const tile = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map)
    tileLayerRef.current = tile

    L.control.zoom({ position: 'bottomright' }).addTo(map)

    plantsLayerRef.current = L.layerGroup().addTo(map)
    officesLayerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    // Force Leaflet to recalculate the map size after the container
    // has fully settled in the DOM (fixes markers disappearing after zoom)
    const sizeTimer = setTimeout(() => map.invalidateSize(), 100)

    // Also invalidate after each zoom ends to ensure markers reposition correctly
    map.on('zoomend', () => map.invalidateSize())

    // Watch for container resize (sidebar open/close, window resize)
    const resizeObserver = new ResizeObserver(() => map.invalidateSize())
    resizeObserver.observe(container)

    return () => {
      clearTimeout(sizeTimer)
      resizeObserver.disconnect()
      // Reset all refs so the guard above re-allows initialization on remount
      plantsLayerRef.current = null
      officesLayerRef.current = null
      plantMarkersRef.current = new Map()
      officeMarkersRef.current = new Map()
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Plant markers ───────────────────────────────────────────────
  useEffect(() => {
    if (!plantsLayerRef.current) return
    const layer = plantsLayerRef.current
    const markers = plantMarkersRef.current
    const currentIds = new Set(plants.map((p) => p.id))

    // Remove stale markers
    for (const [id, marker] of Array.from(markers.entries())) {
      if (!currentIds.has(id)) {
        layer.removeLayer(marker)
        markers.delete(id)
      }
    }

    // Add / update markers
    for (const plant of plants) {
      if (!plant.latitude || !plant.longitude) continue
      if (plant.latitude === 0 && plant.longitude === 0) continue

      const isSelected = mapState.selectedId === plant.id
      const icon = createPlantIcon(plant, isSelected)
      const existing = markers.get(plant.id)

      if (existing) {
        existing.setIcon(icon)
      } else {
        const marker = L.marker([plant.latitude, plant.longitude], { icon })
        marker.bindPopup(plantPopupHtml(plant), { maxWidth: 240 })
        marker.on('click', () => {
          onLocationSelect(plant.id, 'plant')
          marker.openPopup()
        })
        layer.addLayer(marker)
        markers.set(plant.id, marker)
      }
    }
  }, [plants, mapState.selectedId, onLocationSelect])

  // ── Office markers ──────────────────────────────────────────────
  useEffect(() => {
    if (!officesLayerRef.current) return
    const layer = officesLayerRef.current
    const markers = officeMarkersRef.current
    const currentIds = new Set(offices.map((o) => o.id))

    for (const [id, marker] of Array.from(markers.entries())) {
      if (!currentIds.has(id)) {
        layer.removeLayer(marker)
        markers.delete(id)
      }
    }

    for (const office of offices) {
      if (!office.latitude || !office.longitude) continue
      if (office.latitude === 0 && office.longitude === 0) continue

      const isSelected = mapState.selectedId === office.id
      const icon = createOfficeIcon(office, isSelected)
      const existing = markers.get(office.id)

      if (existing) {
        existing.setIcon(icon)
      } else {
        const marker = L.marker([office.latitude, office.longitude], { icon })
        marker.bindPopup(officePopupHtml(office), { maxWidth: 240 })
        marker.on('click', () => {
          onLocationSelect(office.id, 'office')
          marker.openPopup()
        })
        layer.addLayer(marker)
        markers.set(office.id, marker)
      }
    }
  }, [offices, mapState.selectedId, onLocationSelect])

  // ── Swap tile layer on view change ─────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !tileLayerRef.current) return
    const map = mapRef.current

    // Remove current tile layer
    tileLayerRef.current.remove()

    if (mapState.mapView === 'satellite') {
      tileLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution:
            'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics',
          maxZoom: 19,
        }
      ).addTo(map)
    } else {
      tileLayerRef.current = L.tileLayer(
        'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }
      ).addTo(map)
    }

    // Markers remain on top via Leaflet's markerPane z-index (600)
    // which is always above the tilePane (200) regardless of tile layer
  }, [mapState.mapView])

  // ── Fly to selected location ────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !mapState.selectedId) return
    const loc =
      plants.find((p) => p.id === mapState.selectedId) ||
      offices.find((o) => o.id === mapState.selectedId)
    if (loc && loc.latitude && loc.longitude && !(loc.latitude === 0 && loc.longitude === 0)) {
      mapRef.current.flyTo([loc.latitude, loc.longitude], 11, { duration: 1.2 })
    }
  }, [mapState.selectedId, plants, offices])

  // ── Layer visibility ────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current || !plantsLayerRef.current) return
    mapState.showPlants
      ? mapRef.current.addLayer(plantsLayerRef.current)
      : mapRef.current.removeLayer(plantsLayerRef.current)
  }, [mapState.showPlants])

  useEffect(() => {
    if (!mapRef.current || !officesLayerRef.current) return
    mapState.showOffices
      ? mapRef.current.addLayer(officesLayerRef.current)
      : mapRef.current.removeLayer(officesLayerRef.current)
  }, [mapState.showOffices])

  return <div ref={mapDivRef} style={{ height: '100%', width: '100%' }} />
}
