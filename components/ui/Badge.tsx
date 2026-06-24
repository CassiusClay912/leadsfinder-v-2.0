import { cn } from '@/lib/utils'
import { ReactNode } from 'react'

interface BadgeProps {
  children: ReactNode
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'accent' | 'muted'
  size?: 'sm' | 'md'
  className?: string
}

const variants = {
  default: { bg: 'rgba(255,255,255,0.06)', color: 'var(--text-secondary)', border: 'var(--border)' },
  success: { bg: 'rgba(34,197,94,0.12)',   color: '#4ade80',              border: 'rgba(34,197,94,0.25)' },
  warning: { bg: 'rgba(245,158,11,0.12)',  color: '#fbbf24',              border: 'rgba(245,158,11,0.25)' },
  danger:  { bg: 'rgba(239,68,68,0.12)',   color: '#f87171',              border: 'rgba(239,68,68,0.25)' },
  accent:  { bg: 'var(--accent-dim)',      color: '#a78bfa',              border: 'rgba(108,99,255,0.3)' },
  muted:   { bg: 'var(--surface-3)',       color: 'var(--text-muted)',    border: 'var(--border-subtle)' },
}

export function Badge({ children, variant = 'default', size = 'sm', className }: BadgeProps) {
  const v = variants[variant]
  return (
    <span className={cn('inline-flex items-center font-medium rounded-full', className)}
      style={{
        background: v.bg,
        color: v.color,
        border: `1px solid ${v.border}`,
        padding: size === 'sm' ? '2px 8px' : '4px 10px',
        fontSize: size === 'sm' ? '11px' : '12px',
      }}>
      {children}
    </span>
  )
}
