'use client'

import { Factory, Building2, RotateCcw, Layers, Satellite, Map } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { MapState } from '@/types'

interface MapControlsProps {
  mapState: MapState
  onTogglePlants: () => void
  onToggleOffices: () => void
  onResetView: () => void
  onToggleMapView: () => void
}

// Fixed pixel width shared by every panel card
const PANEL_WIDTH = 176

export function MapControls({ mapState, onTogglePlants, onToggleOffices, onResetView, onToggleMapView }: MapControlsProps) {
  return (
    // Moved to TOP-RIGHT so it's away from the sidebar boundary
    <div
      className="absolute top-4 right-4 flex flex-col gap-2"
      style={{ width: PANEL_WIDTH, zIndex: 1000 }}
    >
      {/* Layer toggles */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-1.5 flex flex-col gap-1">
        <div className="px-2 py-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 font-medium">
          <Layers className="h-3 w-3 shrink-0" />
          <span>Layers</span>
        </div>

        <LayerToggle
          icon={<Factory className="h-4 w-4 shrink-0" />}
          label="Plants"
          active={mapState.showPlants}
          onClick={onTogglePlants}
          color="blue"
        />
        <LayerToggle
          icon={<Building2 className="h-4 w-4 shrink-0" />}
          label="Offices"
          active={mapState.showOffices}
          onClick={onToggleOffices}
          color="green"
        />
      </div>

      {/* Satellite / Street toggle */}
      <button
        onClick={onToggleMapView}
        style={{ width: '100%' }}
        className={cn(
          'rounded-xl shadow-lg border px-3 py-2 flex items-center gap-2 text-xs font-medium transition-colors',
          mapState.mapView === 'satellite'
            ? 'bg-sky-600 border-sky-500 text-white hover:bg-sky-700'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
        )}
        title={mapState.mapView === 'satellite' ? 'Switch to Street view' : 'Switch to Satellite view'}
      >
        {mapState.mapView === 'satellite'
          ? <><Map className="h-4 w-4 shrink-0" /><span>Street view</span></>
          : <><Satellite className="h-4 w-4 shrink-0" /><span>Satellite</span></>
        }
      </button>

      {/* Reset view */}
      <button
        onClick={onResetView}
        style={{ width: '100%' }}
        className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 px-3 py-2 flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        title="Reset map view"
      >
        <RotateCcw className="h-4 w-4 shrink-0" />
        <span>Reset view</span>
      </button>

      {/* Legend */}
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-3 text-xs">
        <p className="font-medium text-slate-600 dark:text-slate-400 mb-2">Legend</p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div
              className="w-3 h-3 bg-blue-600 border-2 border-blue-300 shrink-0"
              style={{ borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)' }}
            />
            <span className="text-slate-600 dark:text-slate-300">Plant</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-emerald-600 border-2 border-emerald-300 shrink-0" />
            <span className="text-slate-600 dark:text-slate-300">Office</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function LayerToggle({
  icon,
  label,
  active,
  onClick,
  color,
}: {
  icon: React.ReactNode
  label: string
  active: boolean
  onClick: () => void
  color: 'blue' | 'green'
}) {
  return (
    <button
      onClick={onClick}
      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 8 }}
      className={cn(
        'text-xs font-medium transition-colors text-left',
        active
          ? color === 'blue'
            ? 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
          : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
      )}
    >
      {/* Icon */}
      {icon}

      {/* Label — takes remaining space */}
      <span style={{ flex: 1 }}>{label}</span>

      {/* Toggle pill */}
      <div
        style={{
          position: 'relative',
          width: 28,
          height: 16,
          borderRadius: 999,
          flexShrink: 0,
          backgroundColor: active
            ? color === 'blue' ? '#3b82f6' : '#10b981'
            : '#cbd5e1',
          transition: 'background-color 0.2s',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 2,
            left: active ? 12 : 2,
            width: 12,
            height: 12,
            borderRadius: '50%',
            backgroundColor: 'white',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
            transition: 'left 0.2s',
          }}
        />
      </div>
    </button>
  )
}
