'use client'

import { useState, useEffect } from 'react'
import { Plus, Trash2, Globe2, Loader2 } from 'lucide-react'
import { regionsApi } from '@/lib/apiClient'
import { Modal, ConfirmDialog } from '@/components/UI/Modal'
import { inputClass } from '@/components/AdminForms/PlantForm'
import { EmptyState } from '@/components/UI/EmptyState'
import type { RegionEntity } from '@/types'
import toast from 'react-hot-toast'

export default function AdminRegionsPage() {
  const [regions, setRegions] = useState<RegionEntity[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [addModal, setAddModal] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<RegionEntity | null>(null)
  const [newRegion, setNewRegion] = useState({ name: '', code: '' })
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    regionsApi.getAll()
      .then((res) => setRegions(res.data))
      .catch(() => toast.error('Failed to load regions'))
      .finally(() => setIsLoading(false))
  }, [])

  const handleAdd = async () => {
    if (!newRegion.name || !newRegion.code) return
    setIsSubmitting(true)
    try {
      const res = await regionsApi.create(newRegion)
      setRegions((prev) => [...prev, res.data])
      setNewRegion({ name: '', code: '' })
      setAddModal(false)
      toast.success('Region added')
    } catch {
      toast.error('Failed to add region')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteConfirm) return
    setIsSubmitting(true)
    try {
      await regionsApi.delete(deleteConfirm.id)
      setRegions((prev) => prev.filter((r) => r.id !== deleteConfirm.id))
      toast.success('Region deleted')
    } catch {
      toast.error('Failed to delete region')
    } finally {
      setIsSubmitting(false)
      setDeleteConfirm(null)
    }
  }

  return (
    <div className="max-w-xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Regions</h1>
          <p className="text-sm text-slate-500 mt-0.5">Manage geographic region classifications</p>
        </div>
        <button
          onClick={() => setAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white rounded-xl transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Region
        </button>
      </div>

      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
          </div>
        ) : regions.length === 0 ? (
          <EmptyState
            icon={<Globe2 className="h-8 w-8 text-slate-400" />}
            title="No regions"
            description="Add geographic regions to classify your locations."
          />
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700">
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500">Code</th>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase text-slate-500"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {regions.map((region) => (
                <tr key={region.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{region.name}</td>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded">
                      {region.code}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setDeleteConfirm(region)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Modal */}
      <Modal isOpen={addModal} onClose={() => setAddModal(false)} title="Add Region" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Region Name</label>
            <input
              type="text"
              value={newRegion.name}
              onChange={(e) => setNewRegion((prev) => ({ ...prev, name: e.target.value }))}
              className={inputClass}
              placeholder="South East Asia"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">Code</label>
            <input
              type="text"
              value={newRegion.code}
              onChange={(e) => setNewRegion((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))}
              className={inputClass}
              placeholder="SEA"
              maxLength={20}
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setAddModal(false)} className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg">Cancel</button>
            <button
              onClick={handleAdd}
              disabled={isSubmitting || !newRegion.name || !newRegion.code}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white rounded-lg disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Add Region
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDelete}
        title="Delete Region?"
        message={`Are you sure you want to delete "${deleteConfirm?.name}"?`}
        confirmLabel="Delete"
        isLoading={isSubmitting}
      />
    </div>
  )
}
