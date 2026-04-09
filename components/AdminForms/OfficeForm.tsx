'use client'

import { useState, useEffect } from 'react'
import { MapPin, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { geocodeApi } from '@/lib/apiClient'
import type { Office, OfficeInput, Region, OfficeStatus } from '@/types'
import { inputClass, submitBtnClass, cancelBtnClass } from './PlantForm'
import toast from 'react-hot-toast'

const REGIONS: { value: Region; label: string }[] = [
  { value: 'ASIA', label: 'Asia' },
  { value: 'MIDDLE_EAST', label: 'Middle East' },
  { value: 'AFRICA', label: 'Africa' },
  { value: 'OTHER', label: 'Other' },
]

const STATUSES: { value: OfficeStatus; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'relocating', label: 'Relocating' },
]

interface OfficeFormProps {
  office?: Office | null
  onSubmit: (data: OfficeInput) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

export function OfficeForm({ office, onSubmit, onCancel, isLoading }: OfficeFormProps) {
  const [formData, setFormData] = useState<OfficeInput>({
    name: '',
    country: '',
    city: '',
    address: '',
    region: 'ASIA',
    latitude: null,
    longitude: null,
    phone: '',
    email: '',
    contact_person: '',
    responsibility_notes: '',
    status: 'active',
  })
  const [geocoding, setGeocoding] = useState(false)

  useEffect(() => {
    if (office) {
      setFormData({
        name: office.name,
        country: office.country,
        city: office.city,
        address: office.address || '',
        region: office.region,
        latitude: office.latitude,
        longitude: office.longitude,
        phone: office.phone || '',
        email: office.email || '',
        contact_person: office.contact_person || '',
        responsibility_notes: office.responsibility_notes || '',
        status: office.status,
      })
    }
  }, [office])

  const handleChange = (field: keyof OfficeInput, value: unknown) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleGeocode = async () => {
    if (!formData.city || !formData.country) {
      toast.error('Enter city and country to geocode')
      return
    }
    setGeocoding(true)
    try {
      const res = await geocodeApi.geocode(formData.address || formData.city, formData.city, formData.country)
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
        <FormField label="Office Name *" required>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            className={inputClass}
            placeholder="Kirby Asia HQ"
            required
          />
        </FormField>
        <FormField label="Status *">
          <select
            value={formData.status}
            onChange={(e) => handleChange('status', e.target.value as OfficeStatus)}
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
            placeholder="UAE"
            required
          />
        </FormField>
        <FormField label="City *" required>
          <input
            type="text"
            value={formData.city}
            onChange={(e) => handleChange('city', e.target.value)}
            className={inputClass}
            placeholder="Dubai"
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
        <FormField label="Address">
          <input
            type="text"
            value={formData.address || ''}
            onChange={(e) => handleChange('address', e.target.value)}
            className={inputClass}
            placeholder="Dubai World Trade Centre"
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
              placeholder="25.2048"
            />
          </FormField>
          <FormField label="Longitude">
            <input
              type="number"
              step="0.000001"
              value={formData.longitude ?? ''}
              onChange={(e) => handleChange('longitude', e.target.value ? parseFloat(e.target.value) : null)}
              className={inputClass}
              placeholder="55.2708"
            />
          </FormField>
        </div>
      </div>

      {/* Contact */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="Contact Person">
          <input
            type="text"
            value={formData.contact_person || ''}
            onChange={(e) => handleChange('contact_person', e.target.value)}
            className={inputClass}
            placeholder="John Smith"
          />
        </FormField>
        <FormField label="Phone">
          <input
            type="tel"
            value={formData.phone || ''}
            onChange={(e) => handleChange('phone', e.target.value)}
            className={inputClass}
            placeholder="+971-4-000-0000"
          />
        </FormField>
        <FormField label="Email">
          <input
            type="email"
            value={formData.email || ''}
            onChange={(e) => handleChange('email', e.target.value)}
            className={inputClass}
            placeholder="office@kirby.com"
          />
        </FormField>
      </div>

      <FormField label="Responsibility Notes">
        <textarea
          value={formData.responsibility_notes || ''}
          onChange={(e) => handleChange('responsibility_notes', e.target.value)}
          className={cn(inputClass, 'resize-none')}
          rows={2}
          placeholder="This office covers GCC operations..."
        />
      </FormField>

      <div className="flex justify-end gap-3 pt-2">
        <button type="button" onClick={onCancel} className={cancelBtnClass}>
          Cancel
        </button>
        <button type="submit" disabled={isLoading} className={submitBtnClass}>
          {isLoading ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</> : office ? 'Update Office' : 'Create Office'}
        </button>
      </div>
    </form>
  )
}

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
