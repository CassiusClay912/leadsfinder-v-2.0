import { cn } from '@/lib/utils'
import { ReactNode } from 'react'

interface CardProps { children: ReactNode; className?: string; style?: React.CSSProperties; onClick?: () => void }

export function Card({ children, className, style, onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={cn('rounded-xl', onClick && 'cursor-pointer', className)}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        ...style,
      }}>
      {children}
    </div>
  )
}

export function CardHeader({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('px-5 py-4', className)} style={{ borderBottom: '1px solid var(--border)' }}>{children}</div>
}

export function CardContent({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('p-5', className)}>{children}</div>
}
