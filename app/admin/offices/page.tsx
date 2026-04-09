'use client'

import { useState } from 'react'
import { Plus, Download } from 'lucide-react'
import { OfficesTable } from '@/components/Tables/OfficesTable'
import { Modal, ConfirmDialog } from '@/components/UI/Modal'
import { OfficeForm } from '@/components/AdminForms/OfficeForm'
import { useLocationData } from '@/hooks/useIndexedDB'
import { officeService } from '@/services/officeService'
import { exportToCSV, officesToExportData } from '@/lib/utils'
import type { Office, OfficeInput } from '@/types'
import toast from 'react-hot-toast'

export default function AdminOfficesPage() {
  const { offices, isLoading, addOffice, updateOffice, removeOffice } = useLocationData()
  const [editModal, setEditModal] = useState<{ office: Office | null } | null>(null)
  const [archiveConfirm, setArchiveConfirm] = useState<Office | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (data: OfficeInput) => {
    setIsSubmitting(true)
    try {
      if (editModal?.office) {
        const updated = await officeService.update(editModal.office.id, data)
        updateOffice(updated)
        toast.success('Office updated successfully')
      } else {
        const created = await officeService.create(data)
        addOffice(created)
        toast.success('Office created successfully')
      }
      setEditModal(null)
    } catch (err) {
      toast.error('Failed to save office: ' + (err as Error).message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleArchive = async () => {
    if (!archiveConfirm) return
    setIsSubmitting(true)
    try {
      await officeService.archive(archiveConfirm.id)
      removeOffice(archiveConfirm.id)
      toast.success('Office archived')
    } catch {
      toast.error('Failed to archive office')
    } finally {
      setIsSubmitting(false)
      setArchiveConfirm(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Offices</h1>
          <p className="text-sm text-slate-500 mt-0.5">{offices.length} sales offices</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportToCSV(officesToExportData(offices), `kirby_offices_${Date.now()}.csv`)}
            className="flex items-center gap-2 px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            onClick={() => setEditModal({ office: null })}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Office
          </button>
        </div>
      </div>

      <OfficesTable
        offices={offices}
        isAdmin
        isLoading={isLoading}
        onEdit={(office) => setEditModal({ office })}
        onArchive={(office) => setArchiveConfirm(office)}
      />

      <Modal
        isOpen={!!editModal}
        onClose={() => setEditModal(null)}
        title={editModal?.office ? 'Edit Office' : 'Add New Office'}
        size="lg"
      >
        <OfficeForm
          office={editModal?.office}
          onSubmit={handleSubmit}
          onCancel={() => setEditModal(null)}
          isLoading={isSubmitting}
        />
      </Modal>

      <ConfirmDialog
        isOpen={!!archiveConfirm}
        onClose={() => setArchiveConfirm(null)}
        onConfirm={handleArchive}
        title="Archive Office?"
        message={`Are you sure you want to archive "${archiveConfirm?.name}"? It will be hidden from the map.`}
        confirmLabel="Archive"
        isLoading={isSubmitting}
      />
    </div>
  )
}
