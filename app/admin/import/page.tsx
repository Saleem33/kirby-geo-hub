'use client'

import { ImportWizard } from '@/components/Import/ImportWizard'
import { useLocationData } from '@/hooks/useIndexedDB'
import { FileUp } from 'lucide-react'

export default function AdminImportPage() {
  const { plants, offices, refresh } = useLocationData()

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <FileUp className="h-5 w-5 text-brand-500" />
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Import Data</h1>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Bulk import plant facilities or sales offices from a CSV file. Download the template to get started.
        </p>
      </div>

      <div className="card p-6">
        <ImportWizard
          plants={plants}
          offices={offices}
          onSuccess={refresh}
        />
      </div>
    </div>
  )
}
