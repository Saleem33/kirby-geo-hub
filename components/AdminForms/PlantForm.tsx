'use client'

import { useState, useEffect } from 'react'
import { MapPin, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { geocodeApi } from '@/lib/apiClient'
import type { Plant, PlantInput, Region, PlantStatus } from '@/types'
import toast from 'react-hot-toast'

const REGIONS: { value: Region; label: string }[] = [
  { value: 'ASIA', label: 'Asia' },
  { value: 'MIDDLE_EAST', label: 'Middle East' },
  { value: 'AFRICA', label: 'Africa' },
  { value: 'OTHER', label: 'Other' },
]

const STATUSES: { value: PlantStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'under_construction', label: 'Under Construction' },
  { value: 'decommissioned', label: 'Decommissioned' },
]

interface PlantFormProps {
  plant?: Plant | null
  onSubmit: (data: PlantInput) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

export function PlantForm({ plant, onSubmit, onCancel, isLoading }: PlantFormProps) {
  const [formData, setFormData] = useState<PlantInput>({
    name: '',
    country: '',
    city: '',
    location_label: '',
    facility_area: null,
    region: 'ASIA',
    latitude: null,
    longitude: null,
    production_capacity_mt_per_year: null,
    status: 'active',
    status_notes: '',
    opened_year: null,
  })
  const [geocoding, setGeocoding] = useState(false)

  useEffect(() => {
    if (plant) {
      setFormData({
        name: plant.name,
        country: plant.country,
        city: plant.city,
        location_label: plant.location_label || '',
        facility_area: plant.facility_area,
        region: plant.region,
        latitude: plant.latitude,
        longitude: plant.longitude,
        production_capacity_mt_per_year: plant.production_capacity_mt_per_year,
        status: plant.status,
        status_notes: plant.status_notes || '',
        opened_year: plant.opened_year,
      })
    }
  }, [plant])

  const handleChange = (field: keyof PlantInput, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleGeocode = async () => {
    if (!formData.city || !formData.country) {
      toast.error('Enter city and country to geocode')
      return
    }
    setGeocoding(true)
    try {
      const res = await geocodeApi.geocode(
        formData.location_label || formData.city,
        formData.city,
        formData.country
      )
      if (res.data) {
        handleChange('latitude', res.data.latitude)
        handleChange('longitude', res.data.longitude)
        toast.success('Coordinates found!')
      } else {
        toast.error('Location not found')
      }
    } catch {
      toast.error('Geocoding failed')
    } finally {
      setGeocoding(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSubmit(formData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="Plant Name *" required>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            className={inputClass}
            placeholder="Kirby Plant - City"
            required
          />
        </FormField>
        <FormField label="Status *">
          <select
            value={formData.status}
            onChange={(e) => handleChange('status', e.target.value as PlantStatus)}
            className={inputClass}
          >
            {STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Country *" required>
          <input
            type="text"
            value={formData.country}
            onChange={(e) => handleChange('country', e.target.value)}
            className={inputClass}
            placeholder="Saudi Arabia"
            required
          />
        </FormField>
        <FormField label="City *" required>
          <input
            type="text"
            value={formData.city}
            onChange={(e) => handleChange('city', e.target.value)}
            className={inputClass}
            placeholder="Riyadh"
            required
          />
        </FormField>
        <FormField label="Region *">
          <select
            value={formData.region}
            onChange={(e) => handleChange('region', e.target.value as Region)}
            className={inputClass}
          >
            {REGIONS.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Location Label">
          <input
            type="text"
            value={formData.location_label || ''}
            onChange={(e) => handleChange('location_label', e.target.value)}
            className={inputClass}
            placeholder="Industrial Zone, Area 5"
          />
        </FormField>
      </div>

      {/* Coordinates */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-medium text-slate-700 dark:text-slate-200">Coordinates</h4>
          <button
            type="button"
            onClick={handleGeocode}
            disabled={geocoding}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-400 rounded-lg transition-colors disabled:opacity-50"
          >
            {geocoding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MapPin className="h-3.5 w-3.5" />}
            Auto-Geocode
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Latitude">
            <input
              type="number"
              step="0.000001"
              value={formData.latitude ?? ''}
              onChange={(e) => handleChange('latitude', e.target.value ? parseFloat(e.target.value) : null)}
              className={inputClass}
              placeholder="24.6877"
            />
          </FormField>
          <FormField label="Longitude">
            <input
              type="number"
              step="0.000001"
              value={formData.longitude ?? ''}
              onChange={(e) => handleChange('longitude', e.target.value ? parseFloat(e.target.value) : null)}
              className={inputClass}
              placeholder="46.7219"
            />
          </FormField>
        </div>
      </div>

      {/* Production */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <FormField label="Capacity (MT/yr)">
          <input
            type="number"
            value={formData.production_capacity_mt_per_year ?? ''}
            onChange={(e) => handleChange('production_capacity_mt_per_year', e.target.value ? parseFloat(e.target.value) : null)}
            className={inputClass}
            placeholder="100000"
          />
        </FormField>
        <FormField label="Facility Area (m²)">
          <input
            type="number"
            value={formData.facility_area ?? ''}
            onChange={(e) => handleChange('facility_area', e.target.value ? parseFloat(e.target.value) : null)}
            className={inputClass}
            placeholder="50000"
          />
        </FormField>
        <FormField label="Opened Year">
          <input
            type="number"
            value={formData.opened_year ?? ''}
            onChange={(e) => handleChange('opened_year', e.target.value ? parseInt(e.target.value) : null)}
            className={inputClass}
            placeholder="2010"
            min="1900"
            max="2100"
          />
        </FormField>
      </div>

      <FormField label="Status Notes">
        <textarea
          value={formData.status_notes || ''}
          onChange={(e) => handleChange('status_notes', e.target.value)}
          className={cn(inputClass, 'resize-none')}
          rows={2}
          placeholder="Additional notes about plant status..."
        />
      </FormField>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className={cancelBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={isLoading} className={submitBtnClass}>
          {isLoading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : plant ? 'Update Plant' : 'Create Plant'}
        </button>
      </div>
    </form>
  )
}

// ============================================
// SHARED STYLES
// ============================================

export const inputClass = 'w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent transition-colors'

export const submitBtnClass = 'flex items-center gap-2 px-4 py-2 text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white rounded-lg transition-colors disabled:opacity-60'

export const cancelBtnClass = 'px-4 py-2 text-sm font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors'

function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
    </div>
  )
}
