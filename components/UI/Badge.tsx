'use client'

import { cn } from '@/lib/utils'
import { PLANT_STATUS_COLORS, PLANT_STATUS_LABELS, OFFICE_STATUS_COLORS, OFFICE_STATUS_LABELS, REGION_LABELS, REGION_COLORS } from '@/lib/utils'
import type { PlantStatus, OfficeStatus, Region } from '@/types'

interface BadgeProps {
  children: React.ReactNode
  className?: string
  variant?: 'default' | 'outline'
  style?: React.CSSProperties
}

export function Badge({ children, className, variant = 'outline', style }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border',
        variant === 'outline' ? 'bg-transparent' : '',
        className
      )}
      style={style}
    >
      {children}
    </span>
  )
}

export function PlantStatusBadge({ status }: { status: PlantStatus }) {
  return (
    <Badge className={PLANT_STATUS_COLORS[status]}>
      {PLANT_STATUS_LABELS[status]}
    </Badge>
  )
}

export function OfficeStatusBadge({ status }: { status: OfficeStatus }) {
  return (
    <Badge className={OFFICE_STATUS_COLORS[status]}>
      {OFFICE_STATUS_LABELS[status]}
    </Badge>
  )
}

export function RegionBadge({ region }: { region: Region }) {
  const colorStyle = { borderColor: REGION_COLORS[region], color: REGION_COLORS[region] }
  return (
    <Badge className="bg-transparent" style={colorStyle}>
      {REGION_LABELS[region]}
    </Badge>
  )
}
