'use client'
import { useEffect, useState, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Clock, Trash2, RefreshCw, Search, Mail, Phone, Globe, CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { Search as SearchType, Business } from '@/types'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { BusinessTable } from '@/components/results/BusinessTable'
import { ExportModal } from '@/components/export/ExportModal'
import { SaveToListModal } from '@/components/lists/SaveToListModal'
import { toast } from '@/components/ui/Toaster'
import { formatRelativeTime, truncate } from '@/lib/utils'

function HistoryInner() {
  const router  = useRouter()
  const sp      = useSearchParams()
  const [searches, setSearches]     = useState<SearchType[]>([])
  const [loading, setLoading]       = useState(true)
  const [activeId, setActiveId]     = useState<string | null>(sp.get('id'))
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [bizTotal, setBizTotal]     = useState(0)
  const [page, setPage]             = useState(1)
  const [filters, setFilters]       = useState({ hasEmail:false, hasPhone:false, hasWebsite:false, hasForms:false, hasSocials:false, minScore:0, search:'' })
  const [sortBy, setSortBy]         = useState('created_at')
  const [sortDir, setSortDir]       = useState<'asc'|'desc'>('desc')
  const [exportId, setExportId]     = useState<string|null>(null)
  const [saveIds, setSaveIds]       = useState<string[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    const r = await fetch('/api/history?limit=100')
    const { data } = await r.json()
    setSearches(data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  const fetchBiz = useCallback(async (sid: string, p = 1) => {
    const params = new URLSearchParams({ searchId:sid, page:String(p), pageSize:'20', sortBy, sortDir,
      ...(filters.hasEmail?{hasEmail:'true'}:{}), ...(filters.hasPhone?{hasPhone:'true'}:{}),
      ...(filters.hasWebsite?{hasWebsite:'true'}:{}), ...(filters.hasForms?{hasForm:'true'}:{}),
      ...(filters.hasSocials?{hasSocial:'true'}:{}), ...(filters.minScore?{minScore:String(filters.minScore)}:{}),
      ...(filters.search?{search:filters.search}:{}),
    })
    const r = await fetch(`/api/businesses?${params}`); const data = await r.json()
    setBusinesses(data.data ?? []); setBizTotal(data.count ?? 0)
  }, [filters, sortBy, sortDir])

  useEffect(() => { if (activeId) fetchBiz(activeId, page) }, [activeId, page, filters, sortBy, sortDir])

  const deleteSearch = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    await fetch('/api/history', { method:'DELETE', headers:{'Content-Type':'application/json'}, body:JSON.stringify({id}) })
    toast.success('Search deleted')
    setSearches(prev => prev.filter(s => s.id !== id))
    if (activeId === id) { setActiveId(null); setBusinesses([]) }
  }

  const statusBadge = (s: SearchType) => {
    if (s.status==='completed') return <Badge variant="success"><CheckCircle size={9} className="mr-0.5"/>done</Badge>
    if (s.status==='running')   return <Badge variant="accent"><Loader2 size={9} className="mr-0.5 animate-spin"/>running</Badge>
    if (s.status==='failed')    return <Badge variant="danger"><XCircle size={9} className="mr-0.5"/>failed</Badge>
    return <Badge variant="muted">pending</Badge>
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="w-72 flex-shrink-0 flex flex-col overflow-hidden" style={{ background:'var(--surface)', borderRight:'1px solid var(--border)' }}>
        <div className="flex items-center justify-between px-4 py-4" style={{ borderBottom:'1px solid var(--border)' }}>
          <div className="flex items-center gap-2">
            <Clock size={15} style={{ color:'var(--text-muted)' }}/>
            <h2 className="font-semibold text-sm" style={{ color:'var(--text-primary)' }}>History</h2>
          </div>
          <Button size="sm" variant="ghost" icon={<RefreshCw size={12}/>} onClick={load}/>
        </div>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 space-y-2">{Array.from({length:5}).map((_,i)=><div key={i} className="skeleton h-16 rounded-lg"/>)}</div>
          ) : searches.length===0 ? (
            <div className="p-6 text-center"><Clock size={28} style={{color:'var(--text-muted)',margin:'0 auto 8px'}}/><p className="text-sm" style={{color:'var(--text-muted)'}}>No searches yet</p></div>
          ) : searches.map(s=>(
            <div key={s.id} onClick={()=>{setActiveId(s.id);setPage(1)}}
              className="px-4 py-3 cursor-pointer group hover:bg-white/[0.02] transition-colors"
              style={{ borderBottom:'1px solid var(--border-subtle)', background:activeId===s.id?'rgba(108,99,255,0.06)':undefined }}>
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium leading-tight" style={{color:activeId===s.id?'white':'var(--text-primary)'}}>{truncate(s.query,32)}</p>
                <button onClick={e=>deleteSearch(s.id,e)} className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/10 transition-all flex-shrink-0">
                  <Trash2 size={11} style={{color:'var(--danger)'}}/>
                </button>
              </div>
              <div className="flex items-center gap-2 mt-1.5">{statusBadge(s)}<span className="text-[10px]" style={{color:'var(--text-muted)'}}>{formatRelativeTime(s.created_at)}</span></div>
              <div className="flex gap-3 mt-1">
                <span className="text-[10px] flex items-center gap-0.5" style={{color:'var(--text-muted)'}}><Globe size={8}/> {s.total_businesses}</span>
                <span className="text-[10px] flex items-center gap-0.5" style={{color:'var(--text-muted)'}}><Mail size={8}/> {s.emails_found}</span>
                <span className="text-[10px] flex items-center gap-0.5" style={{color:'var(--text-muted)'}}><Phone size={8}/> {s.phones_found}</span>
              </div>
            </div>
          ))}
        </div>
      </aside>

      <div className="flex-1 overflow-y-auto p-6">
        {!activeId ? (
          <div className="flex flex-col items-center justify-center h-full">
            <Clock size={48} style={{color:'var(--text-muted)',marginBottom:12}}/>
            <p className="text-sm font-medium" style={{color:'var(--text-secondary)'}}>Select a search to view results</p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-semibold" style={{color:'var(--text-primary)'}}>{searches.find(s=>s.id===activeId)?.query}</h2>
                <p className="text-xs mt-0.5" style={{color:'var(--text-muted)'}}>{bizTotal} businesses found</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={()=>setExportId(activeId)}>Export</Button>
                <Button size="sm" variant="primary" icon={<Search size={13}/>}
                  onClick={()=>router.push(`/search?q=${encodeURIComponent(searches.find(s=>s.id===activeId)?.query??'')}`)}>
                  Re-run
                </Button>
              </div>
            </div>
            <BusinessTable
              businesses={businesses} total={bizTotal} page={page} pageSize={20}
              onPageChange={p=>setPage(p)}
              onFiltersChange={f=>setFilters(prev=>({...prev,...f}))}
              onSortChange={(f,d)=>{setSortBy(f);setSortDir(d)}}
              filters={filters} sortBy={sortBy} sortDir={sortDir}
              onSaveToList={ids=>setSaveIds(ids)}
            />
          </>
        )}
      </div>
      {exportId&&<ExportModal searchId={exportId} onClose={()=>setExportId(null)}/>}
      {saveIds.length>0&&<SaveToListModal businessIds={saveIds} onClose={()=>setSaveIds([])}/>}
    </div>
  )
}

export default function HistoryPage() {
  return <Suspense><HistoryInner/></Suspense>
}
