'use client'

import { useState } from 'react'
import { Edit2, Archive, ChevronUp, ChevronDown, ExternalLink, Search, Mail, Phone } from 'lucide-react'
import { cn } from '@/lib/utils'
import { OfficeStatusBadge, RegionBadge } from '@/components/UI/Badge'
import { EmptyState } from '@/components/UI/EmptyState'
import type { Office } from '@/types'

type SortField = 'name' | 'country' | 'status' | 'contact_person'

interface OfficesTableProps {
  offices: Office[]
  isAdmin?: boolean
  onEdit?: (office: Office) => void
  onArchive?: (office: Office) => void
  onSelect?: (office: Office) => void
  isLoading?: boolean
}

export function OfficesTable({ offices, isAdmin, onEdit, onArchive, onSelect, isLoading }: OfficesTableProps) {
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [search, setSearch] = useState('')

  const filtered = offices.filter((o) =>
    search ? o.name.toLowerCase().includes(search.toLowerCase()) ||
      o.country.toLowerCase().includes(search.toLowerCase()) : true
  )

  const sorted = [...filtered].sort((a, b) => {
    const aVal = a[sortField] ?? ''
    const bVal = b[sortField] ?? ''
    const cmp = String(aVal).localeCompare(String(bVal))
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
    return sortDir === 'asc' ? <ChevronUp className="h-3 w-3 text-brand-500" /> : <ChevronDown className="h-3 w-3 text-brand-500" />
  }

  if (!isLoading && offices.length === 0) {
    return <EmptyState title="No offices found" description="Add your first sales office to get started." />
  }

  return (
    <div>
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search offices..."
          className="w-full max-w-xs pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                {[
                  { field: 'name', label: 'Office Name', sortable: true },
                  { field: 'country', label: 'Country', sortable: true },
                  { field: null, label: 'Region', sortable: false },
                  { field: 'status', label: 'Status', sortable: true },
                  { field: 'contact_person', label: 'Contact', sortable: true },
                  { field: null, label: 'Contact Info', sortable: false },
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
              {sorted.map((office) => (
                <tr key={office.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                  <td className="px-4 py-3">
                    <button onClick={() => onSelect?.(office)} className="text-left group">
                      <p className="font-medium text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        {office.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">{office.city}</p>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{office.country}</td>
                  <td className="px-4 py-3"><RegionBadge region={office.region} /></td>
                  <td className="px-4 py-3"><OfficeStatusBadge status={office.status} /></td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{office.contact_person || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {office.email && (
                        <a href={`mailto:${office.email}`} className="text-slate-400 hover:text-brand-500 transition-colors">
                          <Mail className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {office.phone && (
                        <a href={`tel:${office.phone}`} className="text-slate-400 hover:text-brand-500 transition-colors">
                          <Phone className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => onSelect?.(office)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => onEdit?.(office)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/20 transition-colors"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onArchive?.(office)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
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
          <p className="text-xs text-slate-400">{sorted.length} of {offices.length} offices</p>
        </div>
      </div>
    </div>
  )
}
