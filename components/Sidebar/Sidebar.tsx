'use client'

import { useState, useMemo } from 'react'
import { Search, X, Factory, Building2, ChevronDown, ChevronUp, SlidersHorizontal } from 'lucide-react'
import { cn, PLANT_STATUS_LABELS, OFFICE_STATUS_LABELS, getRegionColor, getRegionLabel, formatCapacity } from '@/lib/utils'
import type { Plant, Office, FilterState, LocationType, Region } from '@/types'
import { PlantStatusBadge, OfficeStatusBadge } from '@/components/UI/Badge'

const ALL_REGIONS: Region[] = ['ASIA', 'MIDDLE_EAST', 'AFRICA', 'OTHER']

interface SidebarProps {
  plants: Plant[]
  offices: Office[]
  filters: FilterState
  filteredPlants: Plant[]
  filteredOffices: Office[]
  selectedId: string | null
  availableCountries: string[]
  hasActiveFilters: boolean
  onSearch: (q: string) => void
  onToggleCountry: (c: string) => void
  onToggleRegion: (r: Region) => void
  onToggleType: (t: 'plant' | 'office') => void
  onToggleStatus: (s: string) => void
  onResetFilters: () => void
  onSelectLocation: (id: string, type: LocationType) => void
  isOpen: boolean
}

export function Sidebar({
  plants, offices, filters, filteredPlants, filteredOffices,
  selectedId, availableCountries, hasActiveFilters,
  onSearch, onToggleCountry, onToggleRegion, onToggleType,
  onToggleStatus, onResetFilters, onSelectLocation, isOpen,
}: SidebarProps) {
  const [showFilters, setShowFilters] = useState(false)
  const [activeTab, setActiveTab] = useState<'all' | 'plants' | 'offices'>('all')

  const displayItems = useMemo(() => {
    const items: Array<{ item: Plant | Office; type: LocationType }> = []
    if (activeTab !== 'offices') {
      filteredPlants.forEach((p) => items.push({ item: p, type: 'plant' }))
    }
    if (activeTab !== 'plants') {
      filteredOffices.forEach((o) => items.push({ item: o, type: 'office' }))
    }
    return items.sort((a, b) => a.item.name.localeCompare(b.item.name))
  }, [filteredPlants, filteredOffices, activeTab])

  return (
    <aside
      className={cn(
        'flex flex-col bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 z-20',
        'w-80 flex-shrink-0',
        !isOpen && 'hidden lg:flex'
      )}
    >
      {/* Search */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search locations..."
            className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
          {filters.search && (
            <button
              onClick={() => onSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters((v) => !v)}
          className={cn(
            'mt-2 flex items-center gap-1.5 w-full px-2 py-1.5 rounded-lg text-xs font-medium transition-colors',
            showFilters || hasActiveFilters
              ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400'
              : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-900'
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Filters</span>
          {hasActiveFilters && (
            <span className="ml-1 bg-brand-600 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px]">
              •
            </span>
          )}
          {showFilters ? <ChevronUp className="h-3.5 w-3.5 ml-auto" /> : <ChevronDown className="h-3.5 w-3.5 ml-auto" />}
        </button>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <FilterPanel
          filters={filters}
          availableCountries={availableCountries}
          onToggleCountry={onToggleCountry}
          onToggleRegion={onToggleRegion}
          onToggleType={onToggleType}
          onToggleStatus={onToggleStatus}
          onReset={onResetFilters}
          hasActiveFilters={hasActiveFilters}
        />
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        {(['all', 'plants', 'offices'] as const).map((tab) => {
          const count = tab === 'all'
            ? filteredPlants.length + filteredOffices.length
            : tab === 'plants'
              ? filteredPlants.length
              : filteredOffices.length
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                'flex-1 py-2.5 text-xs font-medium capitalize transition-colors',
                activeTab === tab
                  ? 'border-b-2 border-brand-600 text-brand-600 dark:text-brand-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              )}
            >
              {tab} <span className="ml-1 text-[10px]">({count})</span>
            </button>
          )
        })}
      </div>

      {/* Location List */}
      <div className="flex-1 overflow-y-auto">
        {displayItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center px-4">
            <Search className="h-8 w-8 text-slate-300 dark:text-slate-600 mb-3" />
            <p className="text-sm text-slate-500 dark:text-slate-400">No locations found</p>
            {hasActiveFilters && (
              <button
                onClick={onResetFilters}
                className="mt-2 text-xs text-brand-600 hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className="py-1">
            {displayItems.map(({ item, type }) => (
              <LocationListItem
                key={item.id}
                item={item}
                type={type}
                isSelected={selectedId === item.id}
                onClick={() => onSelectLocation(item.id, type)}
              />
            ))}
          </ul>
        )}
      </div>
    </aside>
  )
}

// ============================================
// LOCATION LIST ITEM
// ============================================

function LocationListItem({
  item, type, isSelected, onClick,
}: {
  item: Plant | Office
  type: LocationType
  isSelected: boolean
  onClick: () => void
}) {
  const plant = type === 'plant' ? (item as Plant) : null
  const office = type === 'office' ? (item as Office) : null

  return (
    <li>
      <button
        onClick={onClick}
        className={cn(
          'w-full text-left px-3 py-3 border-b border-slate-100 dark:border-slate-800/50 transition-colors',
          isSelected
            ? 'bg-brand-50 dark:bg-brand-900/20 border-l-2 border-l-brand-500'
            : 'hover:bg-slate-50 dark:hover:bg-slate-900/50'
        )}
      >
        <div className="flex items-start gap-2.5">
          <div
            className={cn(
              'mt-0.5 rounded p-1.5 flex-shrink-0',
              type === 'plant'
                ? 'bg-brand-100 dark:bg-brand-900/30'
                : 'bg-emerald-100 dark:bg-emerald-900/30'
            )}
          >
            {type === 'plant' ? (
              <Factory className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
            ) : (
              <Building2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-white truncate leading-tight">
              {item.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {item.city}, {item.country}
            </p>
            <div className="mt-1.5">
              {plant && <PlantStatusBadge status={plant.status} />}
              {office && <OfficeStatusBadge status={office.status} />}
              {plant?.production_capacity_mt_per_year && (
                <span className="ml-1.5 text-[10px] text-slate-400">
                  {formatCapacity(plant.production_capacity_mt_per_year)}
                </span>
              )}
            </div>
          </div>
        </div>
      </button>
    </li>
  )
}

// ============================================
// FILTER PANEL
// ============================================

function FilterPanel({
  filters, availableCountries, onToggleCountry, onToggleRegion,
  onToggleType, onToggleStatus, onReset, hasActiveFilters,
}: {
  filters: FilterState
  availableCountries: string[]
  onToggleCountry: (c: string) => void
  onToggleRegion: (r: Region) => void
  onToggleType: (t: 'plant' | 'office') => void
  onToggleStatus: (s: string) => void
  onReset: () => void
  hasActiveFilters: boolean
}) {
  return (
    <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-3 py-3 space-y-3 max-h-80 overflow-y-auto">
      {/* Type filter */}
      <FilterSection title="Type">
        <div className="flex gap-2">
          {(['plant', 'office'] as const).map((type) => (
            <button
              key={type}
              onClick={() => onToggleType(type)}
              className={cn(
                'flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
                filters.types.includes(type)
                  ? type === 'plant'
                    ? 'bg-brand-100 text-brand-700 dark:bg-brand-900/30 dark:text-brand-400'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                  : 'bg-white dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
              )}
            >
              {type === 'plant' ? <Factory className="h-3 w-3" /> : <Building2 className="h-3 w-3" />}
              {type === 'plant' ? 'Plants' : 'Offices'}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* Region filter */}
      <FilterSection title="Region">
        <div className="flex flex-wrap gap-1.5">
          {ALL_REGIONS.map((region) => (
            <button
              key={region}
              onClick={() => onToggleRegion(region)}
              style={filters.regions.includes(region) ? { borderColor: getRegionColor(region), color: getRegionColor(region), backgroundColor: getRegionColor(region) + '15' } : {}}
              className={cn(
                'px-2 py-0.5 rounded-full text-xs font-medium border transition-colors',
                !filters.regions.includes(region) && 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
              )}
            >
              {getRegionLabel(region)}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* Status filter */}
      <FilterSection title="Status">
        <div className="flex flex-wrap gap-1.5">
          {Object.entries({ ...PLANT_STATUS_LABELS }).slice(0, 4).map(([key, label]) => (
            <button
              key={key}
              onClick={() => onToggleStatus(key)}
              className={cn(
                'px-2 py-0.5 rounded-full text-xs font-medium border transition-colors',
                filters.statuses.includes(key)
                  ? 'bg-brand-50 border-brand-300 text-brand-700 dark:bg-brand-900/20 dark:border-brand-700 dark:text-brand-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </FilterSection>

      {/* Country filter (if many) */}
      {availableCountries.length > 0 && (
        <FilterSection title="Country">
          <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
            {availableCountries.map((country) => (
              <button
                key={country}
                onClick={() => onToggleCountry(country)}
                className={cn(
                  'px-2 py-0.5 rounded-full text-xs font-medium border transition-colors whitespace-nowrap',
                  filters.countries.includes(country)
                    ? 'bg-brand-50 border-brand-300 text-brand-700 dark:bg-brand-900/20 dark:border-brand-700 dark:text-brand-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'
                )}
              >
                {country}
              </button>
            ))}
          </div>
        </FilterSection>
      )}

      {/* Reset */}
      {hasActiveFilters && (
        <button
          onClick={onReset}
          className="w-full py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/10 rounded-lg transition-colors"
        >
          Clear all filters
        </button>
      )}
    </div>
  )
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
        {title}
      </p>
      {children}
    </div>
  )
}
