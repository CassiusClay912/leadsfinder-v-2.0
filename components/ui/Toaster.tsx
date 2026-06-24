'use client'
import { useEffect, useState } from 'react'
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react'

export type ToastType = 'success' | 'error' | 'info'
interface Toast { id: string; message: string; type: ToastType }

// Simple global toast store
let listeners: ((t: Toast) => void)[] = []
export function toast(message: string, type: ToastType = 'info') {
  const t: Toast = { id: Math.random().toString(36).slice(2), message, type }
  listeners.forEach(l => l(t))
}
toast.success = (m: string) => toast(m, 'success')
toast.error   = (m: string) => toast(m, 'error')
toast.info    = (m: string) => toast(m, 'info')

export function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    const handler = (t: Toast) => {
      setToasts(prev => [...prev, t])
      setTimeout(() => setToasts(prev => prev.filter(x => x.id !== t.id)), 4000)
    }
    listeners.push(handler)
    return () => { listeners = listeners.filter(l => l !== handler) }
  }, [])

  if (!toasts.length) return null

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2">
      {toasts.map(t => (
        <div key={t.id} className="animate-slide-up flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl min-w-64 max-w-xs"
          style={{
            background: 'var(--surface-2)',
            border: `1px solid ${t.type === 'success' ? 'rgba(34,197,94,0.3)' : t.type === 'error' ? 'rgba(239,68,68,0.3)' : 'var(--border)'}`,
          }}>
          {t.type === 'success' ? <CheckCircle size={16} color="var(--success)" /> :
           t.type === 'error'   ? <AlertCircle size={16} color="var(--danger)"  /> :
                                  <Info         size={16} color="var(--info)"    />}
          <p className="text-sm flex-1" style={{ color: 'var(--text-primary)' }}>{t.message}</p>
          <button onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
            style={{ color: 'var(--text-muted)' }}>
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
