'use client'

import { useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Download, Plus } from 'lucide-react'

import { TopBar } from '@/components/UI/TopBar'
import { Sidebar } from '@/components/Sidebar/Sidebar'
import { MapContainer } from '@/components/Map/MapContainer'
import { MapControls } from '@/components/Map/MapControls'
import { DetailDrawer } from '@/components/DetailDrawer/DetailDrawer'
import { Modal, ConfirmDialog } from '@/components/UI/Modal'
import { PlantForm } from '@/components/AdminForms/PlantForm'
import { OfficeForm } from '@/components/AdminForms/OfficeForm'
import { PageLoader } from '@/components/UI/LoadingSpinner'

import { useAuth } from '@/hooks/useAuth'
import { useMapState } from '@/hooks/useMapState'
import { useFilters } from '@/hooks/useFilters'
import { useLocationData } from '@/hooks/useIndexedDB'
import { plantService } from '@/services/plantService'
import { officeService } from '@/services/officeService'
import { statsApi } from '@/lib/apiClient'
import { exportToCSV, plantsToExportData, officesToExportData } from '@/lib/utils'

import type { LocationType, Plant, Office, PlantInput, OfficeInput, StatsResponse } from '@/types'

export default function DashboardPage() {
  const router = useRouter()
  const { user, isAdmin, isLoading: authLoading } = useAuth()
  const { plants, offices, isLoading, refresh, updatePlant, removePlant, addPlant, updateOffice, removeOffice, addOffice } = useLocationData()
  const { mapState, selectLocation, clearSelection, flyTo, togglePlants, toggleOffices, toggleMapView, setHighlighted, resetView } = useMapState()
  const { filters, filteredPlants, filteredOffices, availableCountries, hasActiveFilters, setSearch, toggleCountry, toggleRegion, toggleType, toggleStatus, resetFilters } = useFilters(plants, offices)

  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [isRefreshing, setIsRefreshing] = useState(false)

  // Modals
  const [editModal, setEditModal] = useState<{ type: LocationType; id: string | null } | null>(null)
  const [archiveConfirm, setArchiveConfirm] = useState<{ type: LocationType; id: string } | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login')
    }
  }, [user, authLoading, router])

  // Fetch stats
  useEffect(() => {
    statsApi.get().then((res) => setStats(res.data)).catch(() => {})
  }, [plants, offices])

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true)
    await refresh()
    const statsRes = await statsApi.get()
    setStats(statsRes.data)
    setIsRefreshing(false)
    toast.success('Data refreshed')
  }, [refresh])

  const handleLocationSelect = useCallback((id: string, type: LocationType) => {
    selectLocation(id, type)
  }, [selectLocation])

  const handleDrawerClose = useCallback(() => {
    clearSelection()
  }, [clearSelection])

  const handleEdit = useCallback((id: string, type: LocationType) => {
    setEditModal({ type, id })
  }, [])

  const handleArchive = useCallback((id: string, type: LocationType) => {
    setArchiveConfirm({ type, id })
  }, [])

  const handleConfirmArchive = async () => {
    if (!archiveConfirm) return
    setIsSubmitting(true)
    try {
      if (archiveConfirm.type === 'plant') {
        await plantService.archive(archiveConfirm.id)
        removePlant(archiveConfirm.id)
        toast.success('Plant archived')
      } else {
        await officeService.archive(archiveConfirm.id)
        removeOffice(archiveConfirm.id)
        toast.success('Office archived')
      }
      clearSelection()
    } catch {
      toast.error('Failed to archive')
    } finally {
      setIsSubmitting(false)
      setArchiveConfirm(null)
    }
  }

  const handlePlantSubmit = async (data: PlantInput) => {
    setIsSubmitting(true)
    try {
      if (editModal?.id) {
        const updated = await plantService.update(editModal.id, data)
        updatePlant(updated)
        toast.success('Plant updated')
      } else {
        const created = await plantService.create(data)
        addPlant(created)
        toast.success('Plant created')
      }
      setEditModal(null)
    } catch {
      toast.error('Failed to save plant')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleOfficeSubmit = async (data: OfficeInput) => {
    setIsSubmitting(true)
    try {
      if (editModal?.id) {
        const updated = await officeService.update(editModal.id, data)
        updateOffice(updated)
        toast.success('Office updated')
      } else {
        const created = await officeService.create(data)
        addOffice(created)
        toast.success('Office created')
      }
      setEditModal(null)
    } catch {
      toast.error('Failed to save office')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleExport = () => {
    const plantData = plantsToExportData(filteredPlants)
    const officeData = officesToExportData(filteredOffices)
    exportToCSV([...plantData], `kirby_plants_${Date.now()}.csv`)
    toast.success('Export started')
  }

  if (authLoading || (!user && !authLoading)) {
    return <PageLoader label="Loading..." />
  }

  if (isLoading) {
    return (
      <div className="h-screen flex flex-col">
        <TopBar stats={null} />
        <PageLoader label="Loading location data..." />
      </div>
    )
  }

  const editedPlant = editModal?.type === 'plant' && editModal.id
    ? plants.find((p) => p.id === editModal.id)
    : null

  const editedOffice = editModal?.type === 'office' && editModal.id
    ? offices.find((o) => o.id === editModal.id)
    : null

  return (
    <div className="h-screen flex flex-col bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Top Bar */}
      <TopBar
        stats={stats}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
      />

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          plants={plants}
          offices={offices}
          filters={filters}
          filteredPlants={filteredPlants}
          filteredOffices={filteredOffices}
          selectedId={mapState.selectedId}
          availableCountries={availableCountries}
          hasActiveFilters={hasActiveFilters}
          onSearch={setSearch}
          onToggleCountry={toggleCountry}
          onToggleRegion={toggleRegion}
          onToggleType={toggleType}
          onToggleStatus={toggleStatus}
          onResetFilters={resetFilters}
          onSelectLocation={handleLocationSelect}
          isOpen={sidebarOpen}
        />

        {/* Map Area */}
        <main className="relative flex-1 overflow-hidden">
          <MapContainer
            plants={filteredPlants}
            offices={filteredOffices}
            mapState={mapState}
            onLocationSelect={handleLocationSelect}
          />

          {/* Map Controls overlay */}
          <MapControls
            mapState={mapState}
            onTogglePlants={togglePlants}
            onToggleOffices={toggleOffices}
            onResetView={resetView}
            onToggleMapView={toggleMapView}
          />

          {/* Admin quick-add buttons */}
          {isAdmin && (
            <div className="absolute bottom-6 right-6 z-10 flex flex-col gap-2">
              <button
                onClick={() => setEditModal({ type: 'office', id: null })}
                className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium rounded-xl shadow-lg transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Office
              </button>
              <button
                onClick={() => setEditModal({ type: 'plant', id: null })}
                className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-medium rounded-xl shadow-lg transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Plant
              </button>
            </div>
          )}

          {/* Export button */}
          <div className="absolute bottom-6 left-4 z-10">
            <button
              onClick={handleExport}
              className="flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-xl shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Export
            </button>
          </div>
        </main>

        {/* Detail Drawer */}
        <DetailDrawer
          selectedId={mapState.selectedId}
          selectedType={mapState.selectedType}
          onClose={handleDrawerClose}
          onEdit={isAdmin ? handleEdit : undefined}
          onArchive={isAdmin ? handleArchive : undefined}
          isAdmin={isAdmin}
        />
      </div>

      {/* Edit Modals */}
      <Modal
        isOpen={editModal?.type === 'plant'}
        onClose={() => setEditModal(null)}
        title={editModal?.id ? 'Edit Plant' : 'Add Plant'}
        size="lg"
      >
        <PlantForm
          plant={editedPlant}
          onSubmit={handlePlantSubmit}
          onCancel={() => setEditModal(null)}
          isLoading={isSubmitting}
        />
      </Modal>

      <Modal
        isOpen={editModal?.type === 'office'}
        onClose={() => setEditModal(null)}
        title={editModal?.id ? 'Edit Office' : 'Add Office'}
        size="lg"
      >
        <OfficeForm
          office={editedOffice}
          onSubmit={handleOfficeSubmit}
          onCancel={() => setEditModal(null)}
          isLoading={isSubmitting}
        />
      </Modal>

      {/* Archive Confirm */}
      <ConfirmDialog
        isOpen={!!archiveConfirm}
        onClose={() => setArchiveConfirm(null)}
        onConfirm={handleConfirmArchive}
        title={`Archive ${archiveConfirm?.type === 'plant' ? 'Plant' : 'Office'}?`}
        message="This location will be archived and removed from the map. You can restore it later from the admin panel."
        confirmLabel="Archive"
        isLoading={isSubmitting}
      />
    </div>
  )
}
