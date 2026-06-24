'use client'
import { useState } from 'react'
import { X, Download, FileText, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { toast } from '@/components/ui/Toaster'

const ALL_FIELDS = [
  { key: 'business_name',     label: 'Business Name',    default: true  },
  { key: 'email',             label: 'Email(s)',          default: true  },
  { key: 'phone',             label: 'Phone(s)',          default: true  },
  { key: 'website',           label: 'Website',           default: true  },
  { key: 'address',           label: 'Address',           default: true  },
  { key: 'city',              label: 'City',              default: false },
  { key: 'state',             label: 'State',             default: false },
  { key: 'category',          label: 'Category',          default: false },
  { key: 'contact_forms',     label: 'Contact Forms',     default: true  },
  { key: 'social_profiles',   label: 'Social Profiles',   default: true  },
  { key: 'contact_source',    label: 'Contact Source',    default: false },
  { key: 'discovery_method',  label: 'Discovery Method',  default: false },
  { key: 'confidence_score',  label: 'Confidence Score',  default: false },
  { key: 'completeness_score',label: 'Completeness Score',default: false },
]

interface Props { searchId?: string; listId?: string; onClose: () => void }

export function ExportModal({ searchId, listId, onClose }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set(ALL_FIELDS.filter(f => f.default).map(f => f.key)))
  const [format, setFormat]     = useState<'csv' | 'json'>('csv')
  const [loading, setLoading]   = useState(false)

  const toggle = (key: string) => setSelected(prev => {
    const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n
  })

  const handleExport = async () => {
    if (selected.size === 0) { toast.error('Select at least one field'); return }
    setLoading(true)
    const r = await fetch('/api/export', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ searchId, listId, fields: [...selected], format }),
    })
    const { data } = await r.json()
    setLoading(false)
    if (!data?.length) { toast.error('No data to export'); return }

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      downloadBlob(blob, 'leadfinder-export.json')
    } else {
      const headers = Object.keys(data[0])
      const rows    = data.map((row: Record<string,string>) => headers.map(h => `"${(row[h] ?? '').replace(/"/g, '""')}"`).join(','))
      const csv     = [headers.join(','), ...rows].join('\n')
      const blob    = new Blob([csv], { type: 'text/csv' })
      downloadBlob(blob, 'leadfinder-export.csv')
    }
    toast.success(`Exported ${data.length} records`)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}>
      <div className="w-full max-w-md rounded-2xl shadow-2xl animate-slide-up" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="flex items-center justify-between p-5" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2">
            <Download size={16} style={{ color: 'var(--accent)' }} />
            <h2 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Export Data</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/5" style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
        </div>

        <div className="p-5 space-y-5">
          {/* Format */}
          <div>
            <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>Format</p>
            <div className="flex gap-2">
              {(['csv','json'] as const).map(f => (
                <button key={f} onClick={() => setFormat(f)}
                  className="flex-1 py-2 rounded-lg text-sm font-medium transition-all uppercase tracking-wide"
                  style={format === f
                    ? { background: 'var(--accent-dim)', color: '#a78bfa', border: '1px solid rgba(108,99,255,0.4)' }
                    : { background: 'var(--surface-2)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                  .{f}
                </button>
              ))}
            </div>
          </div>

          {/* Field selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Fields ({selected.size} selected)</p>
              <div className="flex gap-2">
                <button onClick={() => setSelected(new Set(ALL_FIELDS.map(f => f.key)))} className="text-xs hover:underline" style={{ color: 'var(--accent)' }}>All</button>
                <button onClick={() => setSelected(new Set())} className="text-xs hover:underline" style={{ color: 'var(--text-muted)' }}>None</button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_FIELDS.map(f => (
                <button key={f.key} onClick={() => toggle(f.key)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-all"
                  style={selected.has(f.key)
                    ? { background: 'var(--accent-dim)', border: '1px solid rgba(108,99,255,0.3)' }
                    : { background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                  <div className="w-3.5 h-3.5 rounded flex items-center justify-center flex-shrink-0"
                    style={{ background: selected.has(f.key) ? 'var(--accent)' : 'var(--surface-3)', border: '1px solid var(--border)' }}>
                    {selected.has(f.key) && <Check size={9} color="#fff" />}
                  </div>
                  <span className="text-xs truncate" style={{ color: selected.has(f.key) ? '#a78bfa' : 'var(--text-secondary)' }}>{f.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 p-5" style={{ borderTop: '1px solid var(--border)' }}>
          <Button variant="ghost" onClick={onClose} className="flex-1">Cancel</Button>
          <Button variant="primary" icon={<Download size={14} />} loading={loading} onClick={handleExport} className="flex-1">
            Export {format.toUpperCase()}
          </Button>
        </div>
      </div>
    </div>
  )
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a   = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}
