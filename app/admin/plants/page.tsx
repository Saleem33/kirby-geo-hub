'use client'

import { useState } from 'react'
import { Plus, Download } from 'lucide-react'
import { PlantsTable } from '@/components/Tables/PlantsTable'
import { Modal, ConfirmDialog } from '@/components/UI/Modal'
import { PlantForm } from '@/components/AdminForms/PlantForm'
import { useLocationData } from '@/hooks/useIndexedDB'
import { plantService } from '@/services/plantService'
import { exportToCSV, plantsToExportData } from '@/lib/utils'
import type { Plant, PlantInput } from '@/types'
import toast from 'react-hot-toast'

export default function AdminPlantsPage() {
  const { plants, isLoading, addPlant, updatePlant, removePlant } = useLocationData()
  const [editModal, setEditModal] = useState<{ plant: Plant | null } | null>(null)
  const [archiveConfirm, setArchiveConfirm] = useState<Plant | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (data: PlantInput) => {
    setIsSubmitting(true)
    try {
      if (editModal?.plant) {
        const updated = await plantService.update(editModal.plant.id, data)
        updatePlant(updated)
        toast.success('Plant updated successfully')
      } else {
        const created = await plantService.create(data)
        addPlant(created)
        toast.success('Plant created successfully')
      }
      setEditModal(null)
    } catch (err) {
      toast.error('Failed to save plant: ' + (err as Error).message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleArchive = async () => {
    if (!archiveConfirm) return
    setIsSubmitting(true)
    try {
      await plantService.archive(archiveConfirm.id)
      removePlant(archiveConfirm.id)
      toast.success('Plant archived')
    } catch {
      toast.error('Failed to archive plant')
    } finally {
      setIsSubmitting(false)
      setArchiveConfirm(null)
    }
  }

  const handleExport = () => {
    exportToCSV(plantsToExportData(plants), `kirby_plants_${Date.now()}.csv`)
    toast.success('Export started')
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Plants</h1>
          <p className="text-sm text-slate-500 mt-0.5">{plants.length} plant facilities</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={() => setEditModal({ plant: null })}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white rounded-xl transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Plant
          </button>
        </div>
      </div>

      <PlantsTable
        plants={plants}
        isAdmin
        isLoading={isLoading}
        onEdit={(plant) => setEditModal({ plant })}
        onArchive={(plant) => setArchiveConfirm(plant)}
      />

      <Modal
        isOpen={!!editModal}
        onClose={() => setEditModal(null)}
        title={editModal?.plant ? 'Edit Plant' : 'Add New Plant'}
        size="lg"
      >
        <PlantForm
          plant={editModal?.plant}
          onSubmit={handleSubmit}
          onCancel={() => setEditModal(null)}
          isLoading={isSubmitting}
        />
      </Modal>

      <ConfirmDialog
        isOpen={!!archiveConfirm}
        onClose={() => setArchiveConfirm(null)}
        onConfirm={handleArchive}
        title="Archive Plant?"
        message={`Are you sure you want to archive "${archiveConfirm?.name}"? It will be hidden from the map.`}
        confirmLabel="Archive"
        isLoading={isSubmitting}
      />
    </div>
  )
}
