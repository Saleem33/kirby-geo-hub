'use client'

import { useEffect, useState } from 'react'
import { X, Factory, Building2, ExternalLink, Edit2, Archive, MapPin, Link2 } from 'lucide-react'
import { cn, formatDate, formatCapacity, formatArea, getRegionLabel } from '@/lib/utils'
import { PlantStatusBadge, OfficeStatusBadge, RegionBadge } from '@/components/UI/Badge'
import { plantsApi, officesApi } from '@/lib/apiClient'
import type { Plant, Office, LocationType } from '@/types'
import { PageLoader } from '@/components/UI/LoadingSpinner'

interface DetailDrawerProps {
  selectedId: string | null
  selectedType: LocationType | null
  onClose: () => void
  onEdit?: (id: string, type: LocationType) => void
  onArchive?: (id: string, type: LocationType) => void
  isAdmin?: boolean
}

export function DetailDrawer({
  selectedId, selectedType, onClose, onEdit, onArchive, isAdmin,
}: DetailDrawerProps) {
  const [data, setData] = useState<(Plant & { linked_offices?: Office[] }) | (Office & { linked_plants?: Plant[] }) | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (!selectedId || !selectedType) {
      setData(null)
      return
    }

    setIsLoading(true)
    const fetchFn = selectedType === 'plant'
      ? () => plantsApi.getOne(selectedId)
      : () => officesApi.getOne(selectedId)

    fetchFn()
      .then((res) => setData(res.data as Plant & { linked_offices?: Office[] }))
      .catch(() => setData(null))
      .finally(() => setIsLoading(false))
  }, [selectedId, selectedType])

  const isOpen = !!selectedId

  return (
    <aside
      className={cn(
        'flex flex-col bg-white dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800',
        'transition-all duration-300 z-20 flex-shrink-0',
        isOpen ? 'w-80' : 'w-0 overflow-hidden border-l-0'
      )}
    >
      {isOpen && (
        <>
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              {selectedType === 'plant' ? (
                <div className="rounded-lg bg-brand-100 dark:bg-brand-900/30 p-1.5">
                  <Factory className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                </div>
              ) : (
                <div className="rounded-lg bg-emerald-100 dark:bg-emerald-900/30 p-1.5">
                  <Building2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </div>
              )}
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 capitalize">
                {selectedType} Details
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <PageLoader label="Loading details..." />
            ) : data ? (
              selectedType === 'plant' ? (
                <PlantDetail
                  plant={data as Plant & { linked_offices?: Office[] }}
                  isAdmin={isAdmin}
                  onEdit={onEdit}
                  onArchive={onArchive}
                />
              ) : (
                <OfficeDetail
                  office={data as Office & { linked_plants?: Plant[] }}
                  isAdmin={isAdmin}
                  onEdit={onEdit}
                  onArchive={onArchive}
                />
              )
            ) : (
              <div className="p-4 text-sm text-slate-500">Failed to load details.</div>
            )}
          </div>
        </>
      )}
    </aside>
  )
}

// ============================================
// PLANT DETAIL
// ============================================

function PlantDetail({
  plant, isAdmin, onEdit, onArchive,
}: {
  plant: Plant & { linked_offices?: Office[] }
  isAdmin?: boolean
  onEdit?: (id: string, type: LocationType) => void
  onArchive?: (id: string, type: LocationType) => void
}) {
  return (
    <div className="p-4 space-y-4">
      {/* Name & Status */}
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">{plant.name}</h2>
        <div className="flex items-center gap-2 mt-2">
          <PlantStatusBadge status={plant.status} />
          <RegionBadge region={plant.region} />
        </div>
      </div>

      {/* Location */}
      <InfoSection icon={<MapPin className="h-4 w-4" />} title="Location">
        <InfoRow label="City" value={plant.city} />
        <InfoRow label="Country" value={plant.country} />
        {plant.location_label && <InfoRow label="Location" value={plant.location_label} />}
        <InfoRow label="Coordinates" value={`${plant.latitude?.toFixed(4)}, ${plant.longitude?.toFixed(4)}`} />
      </InfoSection>

      {/* Operations */}
      <InfoSection icon={<Factory className="h-4 w-4" />} title="Operations">
        {plant.production_capacity_mt_per_year && (
          <InfoRow label="Capacity" value={formatCapacity(plant.production_capacity_mt_per_year)} highlight />
        )}
        {plant.facility_area && <InfoRow label="Area" value={formatArea(plant.facility_area)} />}
        {plant.opened_year && <InfoRow label="Established" value={String(plant.opened_year)} />}
        {plant.status_notes && <InfoRow label="Notes" value={plant.status_notes} />}
      </InfoSection>

      {/* Meta */}
      <InfoSection icon={null} title="Record Info">
        <InfoRow label="Created" value={formatDate(plant.created_at)} />
        <InfoRow label="Updated" value={formatDate(plant.updated_at)} />
      </InfoSection>

      {/* Linked Offices */}
      {plant.linked_offices && plant.linked_offices.length > 0 && (
        <InfoSection icon={<Link2 className="h-4 w-4" />} title="Linked Offices">
          <div className="space-y-1.5">
            {plant.linked_offices.map((office) => (
              <div key={office.id} className="flex items-center gap-2 py-1 px-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                <Building2 className="h-3 w-3 text-emerald-500 flex-shrink-0" />
                <span className="text-xs text-slate-700 dark:text-slate-200 truncate">{office.name}</span>
              </div>
            ))}
          </div>
        </InfoSection>
      )}

      {/* Admin Actions */}
      {isAdmin && (
        <div className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={() => onEdit?.(plant.id, 'plant')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-400 dark:hover:bg-brand-900/30 transition-colors"
          >
            <Edit2 className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            onClick={() => onArchive?.(plant.id, 'plant')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/30 transition-colors"
          >
            <Archive className="h-3.5 w-3.5" />
            Archive
          </button>
        </div>
      )}
    </div>
  )
}

// ============================================
// OFFICE DETAIL
// ============================================

function OfficeDetail({
  office, isAdmin, onEdit, onArchive,
}: {
  office: Office & { linked_plants?: Plant[] }
  isAdmin?: boolean
  onEdit?: (id: string, type: LocationType) => void
  onArchive?: (id: string, type: LocationType) => void
}) {
  return (
    <div className="p-4 space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">{office.name}</h2>
        <div className="flex items-center gap-2 mt-2">
          <OfficeStatusBadge status={office.status} />
          <RegionBadge region={office.region} />
        </div>
      </div>

      <InfoSection icon={<MapPin className="h-4 w-4" />} title="Location">
        <InfoRow label="City" value={office.city} />
        <InfoRow label="Country" value={office.country} />
        {office.address && <InfoRow label="Address" value={office.address} />}
        <InfoRow label="Coordinates" value={`${office.latitude?.toFixed(4)}, ${office.longitude?.toFixed(4)}`} />
      </InfoSection>

      <InfoSection icon={<Building2 className="h-4 w-4" />} title="Contact">
        {office.contact_person && <InfoRow label="Contact" value={office.contact_person} />}
        {office.phone && <InfoRow label="Phone" value={office.phone} />}
        {office.email && (
          <div className="flex justify-between items-start py-1">
            <span className="text-xs text-slate-500 dark:text-slate-400">Email</span>
            <a href={`mailto:${office.email}`} className="text-xs text-brand-600 hover:underline flex items-center gap-0.5">
              {office.email} <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
        {office.responsibility_notes && <InfoRow label="Responsibility" value={office.responsibility_notes} />}
      </InfoSection>

      <InfoSection icon={null} title="Record Info">
        <InfoRow label="Created" value={formatDate(office.created_at)} />
        <InfoRow label="Updated" value={formatDate(office.updated_at)} />
      </InfoSection>

      {office.linked_plants && office.linked_plants.length > 0 && (
        <InfoSection icon={<Link2 className="h-4 w-4" />} title="Linked Plants">
          <div className="space-y-1.5">
            {office.linked_plants.map((plant) => (
              <div key={plant.id} className="flex items-center gap-2 py-1 px-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                <Factory className="h-3 w-3 text-brand-500 flex-shrink-0" />
                <span className="text-xs text-slate-700 dark:text-slate-200 truncate">{plant.name}</span>
              </div>
            ))}
          </div>
        </InfoSection>
      )}

      {isAdmin && (
        <div className="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
          <button
            onClick={() => onEdit?.(office.id, 'office')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-400 transition-colors"
          >
            <Edit2 className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            onClick={() => onArchive?.(office.id, 'office')}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 transition-colors"
          >
            <Archive className="h-3.5 w-3.5" />
            Archive
          </button>
        </div>
      )}
    </div>
  )
}

// ============================================
// HELPERS
// ============================================

function InfoSection({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2">
        {icon && <span className="text-slate-400">{icon}</span>}
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{title}</h3>
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  )
}

function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex justify-between items-start py-1 gap-4">
      <span className="text-xs text-slate-500 dark:text-slate-400 flex-shrink-0">{label}</span>
      <span className={cn('text-xs text-right', highlight ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-700 dark:text-slate-200')}>
        {value || 'N/A'}
      </span>
    </div>
  )
}
