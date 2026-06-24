'use client'
import { useState, useEffect } from 'react'
import { X, Plus, Bookmark, Check } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { SavedList } from '@/types'
import { toast } from '@/components/ui/Toaster'

interface Props { businessIds: string[]; onClose: () => void }

export function SaveToListModal({ businessIds, onClose }: Props) {
  const [lists, setLists]       = useState<SavedList[]>([])
  const [newName, setNewName]   = useState('')
  const [saving, setSaving]     = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    fetch('/api/lists').then(r => r.json()).then(d => setLists(Array.isArray(d) ? d : []))
  }, [])

  const addToList = async (listId: string) => {
    setSaving(listId)
    const r = await fetch(`/api/lists/${listId}/items`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessIds }),
    })
    setSaving(null)
    if (r.ok) { toast.success(`Added ${businessIds.length} lead${businessIds.length !== 1 ? 's' : ''} to list`); onClose() }
    else toast.error('Failed to add to list')
  }

  const createAndAdd = async () => {
    if (!newName.trim()) return
    setCreating(true)
    const r    = await fetch('/api/lists', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newName.trim() }) })
    const list = await r.json()
    setCreating(false)
    if (list?.id) await addToList(list.id)
    else toast.error('Failed to create list')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}>
      <div className="w-full max-w-sm rounded-2xl shadow-2xl animate-slide-up" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
        <div className="flex items-center justify-between p-5" style={{ borderBottom: '1px solid var(--border)' }}>
          <div>
            <h2 className="font-semibold" style={{ color: 'var(--text-primary)' }}>Save to List</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{businessIds.length} lead{businessIds.length !== 1 ? 's' : ''} selected</p>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/5" style={{ color: 'var(--text-muted)' }}><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex gap-2">
            <Input placeholder="New list name…" value={newName} onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && createAndAdd()} className="flex-1" />
            <Button variant="primary" size="sm" icon={<Plus size={13} />} loading={creating} onClick={createAndAdd}>Create</Button>
          </div>
          {lists.length > 0 && (
            <>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Or add to existing list</p>
              <div className="max-h-56 overflow-y-auto space-y-1.5">
                {lists.map(list => (
                  <button key={list.id} onClick={() => addToList(list.id)} disabled={!!saving}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all text-left hover:bg-white/5"
                    style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-2">
                      <Bookmark size={13} style={{ color: 'var(--accent)' }} />
                      <span className="text-sm" style={{ color: 'var(--text-primary)' }}>{list.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{list.item_count ?? 0}</span>
                      {saving === list.id && <div className="w-3 h-3 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--accent)' }} />}
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
