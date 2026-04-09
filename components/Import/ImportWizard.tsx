'use client'

import { useState, useCallback, useRef } from 'react'
import { Upload, CheckCircle, XCircle, AlertTriangle, Download, ArrowRight, RotateCcw, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { parseCSV, processPlantRows, processOfficeRows, buildImportPreview, getPlantCSVTemplate, getOfficeCSVTemplate } from '@/services/importService'
import { importApi } from '@/lib/apiClient'
import { ImportStagingStore } from '@/lib/indexedDb'
import type { ImportPreview, ImportRow, Plant, Office } from '@/types'
import toast from 'react-hot-toast'

type Step = 'upload' | 'preview' | 'importing' | 'done'

interface ImportWizardProps {
  plants: Plant[]
  offices: Office[]
  onSuccess?: () => void
}

export function ImportWizard({ plants, offices, onSuccess }: ImportWizardProps) {
  const [step, setStep] = useState<Step>('upload')
  const [entityType, setEntityType] = useState<'plant' | 'office'>('plant')
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [result, setResult] = useState<{ inserted: number; updated: number; skipped: number; errors: string[] } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file')
      return
    }

    setIsProcessing(true)
    try {
      const rawRows = await parseCSV(file)
      const rows = entityType === 'plant'
        ? processPlantRows(rawRows, plants)
        : processOfficeRows(rawRows, offices)

      const importPreview = buildImportPreview(rows, entityType)
      await ImportStagingStore.bulkInsert(rows)
      setPreview(importPreview)
      setStep('preview')
    } catch (err) {
      toast.error('Failed to parse CSV: ' + (err as Error).message)
    } finally {
      setIsProcessing(false)
    }
  }, [entityType, plants, offices])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const handleImport = async () => {
    if (!preview) return
    setStep('importing')

    try {
      const validRows = preview.rows.filter((r) => r.isValid && r.action !== 'skip')
      const res = await importApi.submit(entityType, validRows)
      setResult(res.data)
      setStep('done')
      await ImportStagingStore.clear()
      onSuccess?.()
    } catch (err) {
      toast.error('Import failed: ' + (err as Error).message)
      setStep('preview')
    }
  }

  const handleReset = () => {
    setStep('upload')
    setPreview(null)
    setResult(null)
  }

  const downloadTemplate = () => {
    const content = entityType === 'plant' ? getPlantCSVTemplate() : getOfficeCSVTemplate()
    const blob = new Blob([content], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `kirby_${entityType}_import_template.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Steps indicator */}
      <StepIndicator currentStep={step} />

      {/* Step: Upload */}
      {step === 'upload' && (
        <div className="space-y-4">
          {/* Entity type selector */}
          <div>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-2 block">
              Import Type
            </label>
            <div className="flex gap-3">
              {(['plant', 'office'] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => setEntityType(type)}
                  className={cn(
                    'flex-1 py-2.5 px-4 rounded-xl border-2 text-sm font-medium capitalize transition-colors',
                    entityType === type
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-400 dark:border-brand-600'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                  )}
                >
                  {type === 'plant' ? '🏭 Plants' : '🏢 Offices'}
                </button>
              ))}
            </div>
          </div>

          {/* Drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
            onDragLeave={() => setIsDragging(false)}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              'relative cursor-pointer rounded-2xl border-2 border-dashed p-12 text-center transition-all',
              isDragging
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-900/10'
                : 'border-slate-200 dark:border-slate-700 hover:border-brand-400 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            {isProcessing ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-10 w-10 text-brand-500 animate-spin" />
                <p className="text-sm text-slate-600 dark:text-slate-300">Parsing CSV...</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-4">
                  <Upload className="h-8 w-8 text-slate-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                    Drop your CSV file here
                  </p>
                  <p className="text-xs text-slate-500 mt-1">or click to browse</p>
                </div>
              </div>
            )}
          </div>

          {/* Download template */}
          <button
            onClick={downloadTemplate}
            className="flex items-center gap-2 text-sm text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            <Download className="h-4 w-4" />
            Download {entityType} CSV template
          </button>
        </div>
      )}

      {/* Step: Preview */}
      {step === 'preview' && preview && (
        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <SummaryCard label="Total Rows" value={preview.rows.length} color="slate" />
            <SummaryCard label="Valid" value={preview.summary.valid} color="green" />
            <SummaryCard label="Invalid" value={preview.summary.invalid} color="red" />
            <SummaryCard label="To Insert" value={preview.summary.toInsert} color="blue" />
          </div>

          {/* Row preview table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left text-slate-500">#</th>
                    <th className="px-3 py-2 text-left text-slate-500">Name</th>
                    <th className="px-3 py-2 text-left text-slate-500">Country</th>
                    <th className="px-3 py-2 text-left text-slate-500">Action</th>
                    <th className="px-3 py-2 text-left text-slate-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {preview.rows.map((row) => (
                    <ImportRowPreview key={row.index} row={row} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-between">
            <button onClick={handleReset} className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-800 dark:text-slate-300">
              <RotateCcw className="h-4 w-4" />
              Upload different file
            </button>
            <button
              onClick={handleImport}
              disabled={preview.summary.valid === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-xl transition-colors disabled:opacity-50"
            >
              Import {preview.summary.valid} Records
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step: Importing */}
      {step === 'importing' && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <Loader2 className="h-12 w-12 text-brand-500 animate-spin" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Importing records...</p>
          <p className="text-xs text-slate-500">This may take a moment</p>
        </div>
      )}

      {/* Step: Done */}
      {step === 'done' && result && (
        <div className="space-y-4">
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle className="h-12 w-12 text-emerald-500 mb-3" />
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Import Complete!</h3>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <SummaryCard label="Inserted" value={result.inserted} color="green" />
            <SummaryCard label="Updated" value={result.updated} color="blue" />
            <SummaryCard label="Skipped" value={result.skipped} color="slate" />
          </div>

          {result.errors.length > 0 && (
            <div className="rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 p-4">
              <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-2">Errors ({result.errors.length})</p>
              <ul className="space-y-1">
                {result.errors.map((err, i) => (
                  <li key={i} className="text-xs text-red-600 dark:text-red-400">{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-center">
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-xl transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              Import More
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function ImportRowPreview({ row }: { row: ImportRow }) {
  const name = (row.raw.name || row.raw.plant_name || row.raw.office_name || '—')
  const country = row.raw.country || '—'

  return (
    <tr className={cn(
      row.isValid ? 'bg-white dark:bg-transparent' : 'bg-red-50 dark:bg-red-900/10'
    )}>
      <td className="px-3 py-2 text-slate-400">{row.index + 1}</td>
      <td className="px-3 py-2 text-slate-700 dark:text-slate-200">{name}</td>
      <td className="px-3 py-2 text-slate-600 dark:text-slate-300">{country}</td>
      <td className="px-3 py-2">
        <span className={cn(
          'px-1.5 py-0.5 rounded text-[10px] font-medium',
          row.action === 'insert' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
        )}>
          {row.action}
        </span>
      </td>
      <td className="px-3 py-2">
        {row.isValid ? (
          <CheckCircle className="h-4 w-4 text-emerald-500" />
        ) : (
          <div className="flex items-center gap-1">
            <XCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
            <span className="text-red-600 dark:text-red-400 text-[10px] truncate max-w-[120px]">
              {row.errors[0]}
            </span>
          </div>
        )}
      </td>
    </tr>
  )
}

function SummaryCard({ label, value, color }: { label: string; value: number; color: 'green' | 'red' | 'blue' | 'slate' }) {
  const colorClass = {
    green: 'text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-900/20',
    red: 'text-red-700 bg-red-50 dark:text-red-400 dark:bg-red-900/20',
    blue: 'text-brand-700 bg-brand-50 dark:text-brand-400 dark:bg-brand-900/20',
    slate: 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800',
  }[color]

  return (
    <div className={cn('rounded-xl p-3 text-center', colorClass)}>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-xs mt-0.5 opacity-80">{label}</p>
    </div>
  )
}

function StepIndicator({ currentStep }: { currentStep: Step }) {
  const steps = [
    { key: 'upload', label: 'Upload' },
    { key: 'preview', label: 'Preview' },
    { key: 'done', label: 'Complete' },
  ]
  const currentIdx = steps.findIndex((s) => s.key === currentStep || (currentStep === 'importing' && s.key === 'preview'))

  return (
    <div className="flex items-center justify-center gap-2">
      {steps.map((step, idx) => (
        <div key={step.key} className="flex items-center gap-2">
          <div className={cn(
            'w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors',
            idx <= currentIdx ? 'bg-brand-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
          )}>
            {idx + 1}
          </div>
          <span className={cn(
            'text-xs font-medium',
            idx <= currentIdx ? 'text-brand-600 dark:text-brand-400' : 'text-slate-400'
          )}>
            {step.label}
          </span>
          {idx < steps.length - 1 && (
            <div className={cn('h-px w-8', idx < currentIdx ? 'bg-brand-400' : 'bg-slate-200 dark:bg-slate-700')} />
          )}
        </div>
      ))}
    </div>
  )
}
