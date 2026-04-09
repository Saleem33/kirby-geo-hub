'use client'

import { useEffect, useState } from 'react'
import { Factory, Building2, Globe2, TrendingUp, Activity, BarChart3 } from 'lucide-react'
import { StatsCard } from '@/components/UI/StatsCard'
import { PageLoader } from '@/components/UI/LoadingSpinner'
import { statsApi } from '@/lib/apiClient'
import { formatCapacity, getRegionLabel, getRegionColor, REGION_LABELS } from '@/lib/utils'
import type { StatsResponse, Region } from '@/types'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts'

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<StatsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    statsApi.get()
      .then((res) => setStats(res.data))
      .catch(() => {})
      .finally(() => setIsLoading(false))
  }, [])

  if (isLoading) return <PageLoader label="Loading overview..." />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Overview</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Platform statistics and insights
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Plants"
          value={stats?.totalPlants ?? 0}
          subtitle={`${stats?.activePlants ?? 0} active`}
          icon={<Factory className="h-5 w-5" />}
          color="blue"
        />
        <StatsCard
          title="Total Offices"
          value={stats?.totalOffices ?? 0}
          subtitle={`${stats?.activeOffices ?? 0} active`}
          icon={<Building2 className="h-5 w-5" />}
          color="green"
        />
        <StatsCard
          title="Countries"
          value={stats?.totalCountries ?? 0}
          subtitle="Across all regions"
          icon={<Globe2 className="h-5 w-5" />}
          color="purple"
        />
        <StatsCard
          title="Total Capacity"
          value={formatCapacity(stats?.totalCapacity ?? 0)}
          subtitle="Combined plant output"
          icon={<TrendingUp className="h-5 w-5" />}
          color="amber"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Region Breakdown */}
        {stats?.regionBreakdown && stats.regionBreakdown.length > 0 && (
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="h-4 w-4 text-brand-500" />
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Locations by Region</h3>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.regionBreakdown.map((r) => ({ ...r, name: getRegionLabel(r.region) }))}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ fontSize: 12, borderRadius: 8 }}
                  formatter={(v) => [v, 'Locations']}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {stats.regionBreakdown.map((r) => (
                    <Cell key={r.region} fill={getRegionColor(r.region)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Top Countries */}
        {stats?.topCountries && stats.topCountries.length > 0 && (
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="h-4 w-4 text-brand-500" />
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Top Countries (Plants)</h3>
            </div>
            <div className="space-y-3">
              {stats.topCountries.map((c, i) => {
                const max = stats.topCountries[0]?.count ?? 1
                return (
                  <div key={c.country} className="flex items-center gap-3">
                    <span className="text-xs text-slate-400 w-4 text-right">{i + 1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-200">{c.country}</span>
                        <span className="text-xs text-slate-500">{c.count} plants</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand-500 rounded-full transition-all"
                          style={{ width: `${(c.count / max) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { href: '/admin/plants', label: 'Manage Plants', desc: 'Add, edit, archive plant facilities', icon: Factory, color: 'text-brand-600 bg-brand-50 dark:bg-brand-900/20' },
          { href: '/admin/offices', label: 'Manage Offices', desc: 'Add, edit, archive sales offices', icon: Building2, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20' },
          { href: '/admin/import', label: 'Import Data', desc: 'Bulk import via CSV', icon: Globe2, color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/20' },
        ].map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="card p-4 flex items-start gap-3 hover:shadow-md transition-shadow"
          >
            <div className={`rounded-xl p-2.5 ${link.color}`}>
              <link.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{link.label}</p>
              <p className="text-xs text-slate-500 mt-0.5">{link.desc}</p>
            </div>
          </a>
        ))}
      </div>
    </div>
  )
}
