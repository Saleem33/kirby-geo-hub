'use client'

import { Factory, Building2, Globe2, RefreshCw, Moon, Sun, LogOut, Shield, Menu } from 'lucide-react'
import { cn, formatCapacity } from '@/lib/utils'
import { useTheme } from '@/context/ThemeContext'
import { useAuth } from '@/hooks/useAuth'
import type { StatsResponse } from '@/types'
import Link from 'next/link'

interface TopBarProps {
  stats?: StatsResponse | null
  onRefresh?: () => void
  isRefreshing?: boolean
  onToggleSidebar?: () => void
  className?: string
}

export function TopBar({ stats, onRefresh, isRefreshing, onToggleSidebar, className }: TopBarProps) {
  const { theme, toggleTheme } = useTheme()
  const { user, isAdmin, logout } = useAuth()

  return (
    <header
      className={cn(
        'h-14 flex items-center justify-between px-4 border-b',
        'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800',
        'flex-shrink-0 z-30',
        className
      )}
    >
      {/* Left: Logo + hamburger */}
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors lg:hidden"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <Link href="/dashboard" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center">
            <Globe2 className="h-4 w-4 text-white" />
          </div>
          <span className="font-bold text-slate-900 dark:text-white text-sm hidden sm:block">
            Kirby <span className="text-brand-600">GeoHub</span>
          </span>
        </Link>
      </div>

      {/* Center: Stats */}
      {stats && (
        <div className="hidden md:flex items-center gap-1">
          <StatChip icon={<Factory className="h-3.5 w-3.5" />} label="Plants" value={stats.totalPlants} color="blue" />
          <StatChip icon={<Building2 className="h-3.5 w-3.5" />} label="Offices" value={stats.totalOffices} color="green" />
          <StatChip icon={<Globe2 className="h-3.5 w-3.5" />} label="Countries" value={stats.totalCountries} color="purple" />
          {stats.totalCapacity > 0 && (
            <StatChip icon={null} label="Capacity" value={formatCapacity(stats.totalCapacity)} color="amber" />
          )}
        </div>
      )}

      {/* Right: Actions */}
      <div className="flex items-center gap-1.5">
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
            title="Refresh data"
          >
            <RefreshCw className={cn('h-4 w-4', isRefreshing && 'animate-spin')} />
          </button>
        )}

        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {user && (
          <>
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
              {isAdmin && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-900/20 dark:text-brand-400 dark:hover:bg-brand-900/30 transition-colors"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span className="hidden sm:block">Admin</span>
                </Link>
              )}
              <div className="hidden sm:block">
                <p className="text-xs font-medium text-slate-900 dark:text-white leading-none">{user.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 capitalize leading-none mt-0.5">{user.role}</p>
              </div>
              <button
                onClick={logout}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  )
}

function StatChip({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
  color: 'blue' | 'green' | 'purple' | 'amber'
}) {
  const colorClass = {
    blue: 'text-brand-700 dark:text-brand-400',
    green: 'text-emerald-700 dark:text-emerald-400',
    purple: 'text-purple-700 dark:text-purple-400',
    amber: 'text-amber-700 dark:text-amber-400',
  }[color]

  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
      {icon && <span className={colorClass}>{icon}</span>}
      <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
      <span className={cn('text-xs font-bold', colorClass)}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </span>
    </div>
  )
}
