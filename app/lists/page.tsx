'use client'
import { useEffect, useState, useCallback, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Bookmark, Plus, Trash2, Edit2, Check, X } from 'lucide-react'
import { SavedList, Business } from '@/types'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { BusinessTable } from '@/components/results/BusinessTable'
import { ExportModal } from '@/components/export/ExportModal'
import { toast } from '@/components/ui/Toaster'
import { formatRelativeTime } from '@/lib/utils'

function ListsInner() {
  const sp = useSearchParams()
  const [lists, setLists]         = useState<SavedList[]>([])
  const [activeId, setActiveId]   = useState<string|null>(sp.get('id'))
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [bizTotal, setBizTotal]   = useState(0)
  const [page, setPage]           = useState(1)
  const [filters, setFilters]     = useState({ hasEmail:false, hasPhone:false, hasWebsite:false, hasForms:false, hasSocials:false, minScore:0, search:'' })
  const [sortBy, setSortBy]       = useState('created_at')
  const [sortDir, setSortDir]     = useState<'asc'|'desc'>('desc')
  const [newName, setNewName]     = useState('')
  const [creating, setCreating]   = useState(false)
  const [editId, setEditId]       = useState<string|null>(null)
  const [editName, setEditName]   = useState('')
  const [exportId, setExportId]   = useState<string|null>(null)

  const loadLists = useCallback(async () => {
    const r = await fetch('/api/lists'); const d = await r.json()
    setLists(Array.isArray(d) ? d : [])
  }, [])

  useEffect(() => { loadLists() }, [loadLists])

  const fetchBiz = useCallback(async (lid: string, p = 1) => {
    const params = new URLSearchParams({ listId:lid, page:String(p), pageSize:'20', sortBy, sortDir,
      ...(filters.hasEmail?{hasEmail:'true'}:{}), ...(filters.hasPhone?{hasPhone:'true'}:{}),
      ...(filters.hasWebsite?{hasWebsite:'true'}:{}), ...(filters.hasForms?{hasForm:'true'}:{}),
      ...(filters.hasSocials?{hasSocial:'true'}:{}), ...(filters.minScore?{minScore:String(filters.minScore)}:{}),
      ...(filters.search?{search:filters.search}:{}),
    })
    const r = await fetch(`/api/businesses?${params}`); const data = await r.json()
    setBusinesses(data.data ?? []); setBizTotal(data.count ?? 0)
  }, [filters, sortBy, sortDir])

  useEffect(() => { if (activeId) fetchBiz(activeId, page) }, [activeId, page, filters, sortBy, sortDir])

  const createList = async () => {
    if (!newName.trim()) return
    setCreating(true)
    const r = await fetch('/api/lists', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name:newName.trim()}) })
    const d = await r.json(); setCreating(false)
    if (d.id) { toast.success('List created'); setNewName(''); loadLists() } else toast.error('Failed')
  }

  const deleteList = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    await fetch(`/api/lists/${id}`, { method:'DELETE' })
    toast.success('Deleted'); loadLists(); if (activeId===id) { setActiveId(null); setBusinesses([]) }
  }

  const renameList = async (id: string) => {
    if (!editName.trim()) return
    await fetch(`/api/lists/${id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name:editName.trim()}) })
    toast.success('Renamed'); setEditId(null); loadLists()
  }

  const removeFromList = async (ids: string[]) => {
    if (!activeId) return
    await fetch(`/api/lists/${activeId}/items`, { method:'DELETE', headers:{'Content-Type':'application/json'}, body:JSON.stringify({businessIds:ids}) })
    toast.success(`Removed ${ids.length} lead${ids.length!==1?'s':''}`); fetchBiz(activeId, page); loadLists()
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="w-72 flex-shrink-0 flex flex-col overflow-hidden" style={{ background:'var(--surface)', borderRight:'1px solid var(--border)' }}>
        <div className="p-4" style={{ borderBottom:'1px solid var(--border)' }}>
          <div className="flex items-center gap-2 mb-3">
            <Bookmark size={15} style={{color:'var(--text-muted)'}}/>
            <h2 className="font-semibold text-sm" style={{color:'var(--text-primary)'}}>Saved Lists</h2>
          </div>
          <div className="flex gap-2">
            <Input placeholder="New list name…" value={newName} onChange={e=>setNewName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&createList()}/>
            <Button size="sm" variant="primary" icon={<Plus size={13}/>} loading={creating} onClick={createList}/>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {lists.length===0 ? (
            <div className="p-6 text-center"><Bookmark size={28} style={{color:'var(--text-muted)',margin:'0 auto 8px'}}/><p className="text-sm" style={{color:'var(--text-muted)'}}>No lists yet</p></div>
          ) : lists.map(list=>(
            <div key={list.id} onClick={()=>{setActiveId(list.id);setPage(1)}}
              className="px-4 py-3 cursor-pointer group hover:bg-white/[0.02] transition-colors"
              style={{ borderBottom:'1px solid var(--border-subtle)', background:activeId===list.id?'rgba(108,99,255,0.06)':undefined }}>
              {editId===list.id ? (
                <div className="flex gap-1.5" onClick={e=>e.stopPropagation()}>
                  <Input value={editName} onChange={e=>setEditName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&renameList(list.id)} className="h-7 text-xs flex-1"/>
                  <button onClick={()=>renameList(list.id)} className="p-1"><Check size={12} style={{color:'var(--success)'}}/></button>
                  <button onClick={()=>setEditId(null)} className="p-1"><X size={12} style={{color:'var(--text-muted)'}}/></button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0" style={{background:'var(--accent-dim)'}}>
                        <Bookmark size={11} style={{color:'var(--accent)'}}/>
                      </div>
                      <p className="text-sm font-medium" style={{color:activeId===list.id?'white':'var(--text-primary)'}}>{list.name}</p>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={e=>{e.stopPropagation();setEditId(list.id);setEditName(list.name)}} className="p-1 rounded hover:bg-white/5"><Edit2 size={11} style={{color:'var(--text-muted)'}}/></button>
                      <button onClick={e=>deleteList(list.id,e)} className="p-1 rounded hover:bg-red-500/10"><Trash2 size={11} style={{color:'var(--danger)'}}/></button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-1 ml-8">
                    <span className="text-[10px]" style={{color:'var(--text-muted)'}}>{list.item_count??0} leads</span>
                    <span className="text-[10px]" style={{color:'var(--text-muted)'}}>· {formatRelativeTime(list.updated_at)}</span>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </aside>

      <div className="flex-1 overflow-y-auto p-6">
        {!activeId ? (
          <div className="flex flex-col items-center justify-center h-full">
            <Bookmark size={48} style={{color:'var(--text-muted)',marginBottom:12}}/>
            <p className="text-sm font-medium" style={{color:'var(--text-secondary)'}}>Select a list to view leads</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-semibold" style={{color:'var(--text-primary)'}}>{lists.find(l=>l.id===activeId)?.name}</h2>
                <p className="text-xs mt-0.5" style={{color:'var(--text-muted)'}}>{bizTotal} leads</p>
              </div>
              <Button size="sm" variant="outline" onClick={()=>setExportId(activeId)}>Export List</Button>
            </div>
            <BusinessTable
              businesses={businesses} total={bizTotal} page={page} pageSize={20}
              onPageChange={p=>setPage(p)}
              onFiltersChange={f=>setFilters(prev=>({...prev,...f}))}
              onSortChange={(f,d)=>{setSortBy(f);setSortDir(d)}}
              filters={filters} sortBy={sortBy} sortDir={sortDir}
              onDelete={removeFromList}
            />
          </>
        )}
      </div>
      {exportId&&<ExportModal listId={exportId} onClose={()=>setExportId(null)}/>}
    </div>
  )
}

export default function ListsPage() {
  return <Suspense><ListsInner/></Suspense>
}
