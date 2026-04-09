'use client'

import { useState } from 'react'
import { Edit2, Archive, ChevronUp, ChevronDown, ExternalLink, Search } from 'lucide-react'
import { cn, formatCapacity, formatDate } from '@/lib/utils'
import { PlantStatusBadge, RegionBadge } from '@/components/UI/Badge'
import { EmptyState } from '@/components/UI/EmptyState'
import type { Plant } from '@/types'

type SortField = 'name' | 'country' | 'status' | 'production_capacity_mt_per_year' | 'opened_year'

interface PlantsTableProps {
  plants: Plant[]
  isAdmin?: boolean
  onEdit?: (plant: Plant) => void
  onArchive?: (plant: Plant) => void
  onSelect?: (plant: Plant) => void
  isLoading?: boolean
}

export function PlantsTable({ plants, isAdmin, onEdit, onArchive, onSelect, isLoading }: PlantsTableProps) {
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [search, setSearch] = useState('')

  const filtered = plants.filter((p) =>
    search ? p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.country.toLowerCase().includes(search.toLowerCase()) : true
  )

  const sorted = [...filtered].sort((a, b) => {
    const aVal = a[sortField] ?? ''
    const bVal = b[sortField] ?? ''
    const cmp = String(aVal).localeCompare(String(bVal), undefined, { numeric: true })
    return sortDir === 'asc' ? cmp : -cmp
  })

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => d === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ChevronUp className="h-3 w-3 text-slate-300 dark:text-slate-600" />
    return sortDir === 'asc'
      ? <ChevronUp className="h-3 w-3 text-brand-500" />
      : <ChevronDown className="h-3 w-3 text-brand-500" />
  }

  if (!isLoading && plants.length === 0) {
    return (
      <EmptyState
        title="No plants found"
        description="Add your first plant facility to get started."
      />
    )
  }

  return (
    <div>
      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search plants..."
          className="w-full max-w-xs pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                {[
                  { field: 'name', label: 'Plant Name', sortable: true },
                  { field: 'country', label: 'Country', sortable: true },
                  { field: null, label: 'Region', sortable: false },
                  { field: 'status', label: 'Status', sortable: true },
                  { field: 'production_capacity_mt_per_year', label: 'Capacity', sortable: true },
                  { field: 'opened_year', label: 'Est.', sortable: true },
                  { field: null, label: '', sortable: false },
                ].map((col, i) => (
                  <th
                    key={i}
                    className={cn(
                      'px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400',
                      col.sortable && 'cursor-pointer hover:text-slate-700 dark:hover:text-slate-200'
                    )}
                    onClick={() => col.sortable && col.field && handleSort(col.field as SortField)}
                  >
                    <div className="flex items-center gap-1">
                      {col.label}
                      {col.sortable && col.field && <SortIcon field={col.field as SortField} />}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {sorted.map((plant) => (
                <tr
                  key={plant.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="px-4 py-3">
                    <button
                      onClick={() => onSelect?.(plant)}
                      className="text-left group"
                    >
                      <p className="font-medium text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        {plant.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5 font-mono">{plant.city}</p>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{plant.country}</td>
                  <td className="px-4 py-3"><RegionBadge region={plant.region} /></td>
                  <td className="px-4 py-3"><PlantStatusBadge status={plant.status} /></td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {formatCapacity(plant.production_capacity_mt_per_year)}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                    {plant.opened_year || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onSelect?.(plant)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors"
                        title="View on map"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => onEdit?.(plant)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onArchive?.(plant)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Archive"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-4 py-2 bg-slate-50 dark:bg-slate-800/30 border-t border-slate-200 dark:border-slate-700">
          <p className="text-xs text-slate-400">{sorted.length} of {plants.length} plants</p>
        </div>
      </div>
    </div>
  )
}
