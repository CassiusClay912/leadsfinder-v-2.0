import { cn } from '@/lib/utils'
import { InputHTMLAttributes, ReactNode } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: ReactNode
  suffix?: ReactNode
  error?: string
  label?: string
}

export function Input({ icon, suffix, error, label, className, ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && <label className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</label>}
      <div className="relative flex items-center">
        {icon && (
          <div className="absolute left-3 flex items-center" style={{ color: 'var(--text-muted)' }}>
            {icon}
          </div>
        )}
        <input
          {...props}
          className={cn(
            'w-full rounded-lg text-sm outline-none transition-all duration-150',
            'focus:ring-2',
            icon ? 'pl-9' : 'pl-3',
            suffix ? 'pr-9' : 'pr-3',
            'py-2',
            className,
          )}
          style={{
            background: 'var(--surface-2)',
            border: error ? '1px solid var(--danger)' : '1px solid var(--border)',
            color: 'var(--text-primary)',
            '--tw-ring-color': 'rgba(108,99,255,0.4)',
          } as React.CSSProperties}
        />
        {suffix && (
          <div className="absolute right-3 flex items-center" style={{ color: 'var(--text-muted)' }}>
            {suffix}
          </div>
        )}
      </div>
      {error && <p className="text-xs" style={{ color: 'var(--danger)' }}>{error}</p>}
    </div>
  )
}
