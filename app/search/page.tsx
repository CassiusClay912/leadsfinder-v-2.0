'use client'
import { useState, useEffect, useCallback, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Search, Zap, Mail, Phone, Globe, FileText, Share2, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Business } from '@/types'
import { BusinessTable } from '@/components/results/BusinessTable'
import { toast } from '@/components/ui/Toaster'
import { SaveToListModal } from '@/components/lists/SaveToListModal'
import { ExportModal } from '@/components/export/ExportModal'

const EXAMPLES = [
  'Nail Techs in Miami Florida','Dentists in Houston Texas',
  'Plumbers in Chicago Illinois','Real Estate Agents in Dallas Texas',
  'Hair Salons in Los Angeles California','Auto Repair in Phoenix Arizona',
]

function SearchInner() {
  const sp           = useSearchParams()
  const initQuery    = sp.get('q') ?? ''

  const [query, setQuery]           = useState(initQuery)
  const [searchId, setSearchId]     = useState<string | null>(null)
  const [status, setStatus]         = useState<'idle'|'running'|'done'|'error'>('idle')
  const [progress, setProgress]     = useState<{phase:string;businessesFound:number;emailsFound:number;phonesFound:number;currentBusiness?:string}|null>(null)
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [total, setTotal]           = useState(0)
  const [page, setPage]             = useState(1)
  const [filters, setFilters]       = useState({ hasEmail:false, hasPhone:false, hasWebsite:false, hasForms:false, hasSocials:false, minScore:0, search:'' })
  const [sortBy, setSortBy]         = useState('created_at')
  const [sortDir, setSortDir]       = useState<'asc'|'desc'>('desc')
  const [saveModal, setSaveModal]   = useState<string[]>([])
  const [exportOpen, setExportOpen] = useState(false)
  const pollRef                     = useRef<NodeJS.Timeout|null>(null)
  const bizPollRef                  = useRef<NodeJS.Timeout|null>(null)

  const stopPolling = () => {
    if (pollRef.current) clearInterval(pollRef.current)
    if (bizPollRef.current) clearInterval(bizPollRef.current)
  }

  const fetchBusinesses = useCallback(async (sid: string, p = 1) => {
    const params = new URLSearchParams({ searchId:sid, page:String(p), pageSize:'20', sortBy, sortDir,
      ...(filters.hasEmail?{hasEmail:'true'}:{}), ...(filters.hasPhone?{hasPhone:'true'}:{}),
      ...(filters.hasWebsite?{hasWebsite:'true'}:{}), ...(filters.hasForms?{hasForm:'true'}:{}),
      ...(filters.hasSocials?{hasSocial:'true'}:{}), ...(filters.minScore?{minScore:String(filters.minScore)}:{}),
      ...(filters.search?{search:filters.search}:{}),
    })
    const res  = await fetch(`/api/businesses?${params}`)
    const data = await res.json()
    setBusinesses(data.data ?? [])
    setTotal(data.count ?? 0)
  }, [filters, sortBy, sortDir])

  const startSearch = async (q?: string) => {
    const finalQuery = (q ?? query).trim()
    if (!finalQuery) return
    setQuery(finalQuery)
    stopPolling()
    setStatus('running')
    setProgress({ phase: 'Starting search…', businessesFound:0, emailsFound:0, phonesFound:0 })
    setBusinesses([]); setTotal(0); setPage(1)

    const res = await fetch('/api/search/start', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ query: finalQuery }),
    })
    if (!res.ok) { setStatus('error'); toast.error('Failed to start search'); return }
    const { searchId: sid } = await res.json()
    setSearchId(sid)

    pollRef.current = setInterval(async () => {
      const r = await fetch(`/api/search/status?id=${sid}`)
      const data = await r.json()
      setProgress({ phase: data.status==='completed' ? '✓ Search complete!' : data.status==='failed' ? 'Search failed' : 'Discovering contacts…', businessesFound: data.total_businesses??0, emailsFound: data.emails_found??0, phonesFound: data.phones_found??0 })
      if (data.status==='completed'||data.status==='failed') {
        setStatus(data.status==='completed'?'done':'error')
        stopPolling()
        if (data.status==='completed') fetchBusinesses(sid,1)
      }
    }, 2000)

    bizPollRef.current = setInterval(() => fetchBusinesses(sid, 1), 4000)
  }

  useEffect(() => { if (initQuery) startSearch(initQuery) }, [])
  useEffect(() => { if (searchId && status!=='running') fetchBusinesses(searchId, page) }, [page, filters, sortBy, sortDir])
  useEffect(() => () => stopPolling(), [])

  return (
    <div className="p-6 max-w-[1400px] mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1" style={{ color:'var(--text-primary)' }}>Lead Search</h1>
        <p className="text-sm" style={{ color:'var(--text-muted)' }}>Search by niche + location to discover businesses and extract all contact data</p>
      </div>

      {/* Search bar */}
      <div className="rounded-2xl p-5 mb-5" style={{ background:'var(--surface)', border:'1px solid var(--border)' }}>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color:'var(--text-muted)' }} />
            <input className="w-full h-12 pl-11 pr-4 rounded-xl text-sm outline-none"
              placeholder="e.g. Nail Techs in Miami Florida"
              value={query} onChange={e=>setQuery(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&startSearch()}
              disabled={status==='running'}
              style={{ background:'var(--surface-2)', border:'1px solid var(--border)', color:'var(--text-primary)' }} />
          </div>
          <Button variant="primary" size="lg" icon={<Zap size={15}/>} onClick={()=>startSearch()} loading={status==='running'} disabled={!query.trim()}>
            {status==='running'?'Searching…':'Search'}
          </Button>
          {status==='running'&&<Button variant="danger" size="lg" icon={<X size={15}/>} onClick={()=>{stopPolling();setStatus('idle')}}>Stop</Button>}
        </div>
        {status==='idle'&&(
          <div className="flex flex-wrap gap-2 mt-4">
            {EXAMPLES.map(ex=>(
              <button key={ex} onClick={()=>startSearch(ex)}
                className="px-3 py-1 rounded-full text-xs transition-all hover:opacity-80"
                style={{ background:'var(--surface-3)', color:'var(--text-muted)', border:'1px solid var(--border)' }}>
                {ex}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Progress */}
      {progress&&(
        <div className="rounded-xl p-5 mb-5" style={{ background:'var(--surface)', border:'1px solid var(--border)' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {status==='running'&&<div className="w-2 h-2 rounded-full animate-pulse-slow" style={{ background:'var(--accent)' }}/>}
              <p className="text-sm font-medium" style={{ color:'var(--text-primary)' }}>{progress.phase}</p>
            </div>
            {searchId&&status==='done'&&<Button size="sm" variant="outline" onClick={()=>setExportOpen(true)}>Export</Button>}
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {[
              { icon:Globe,    label:'Businesses', value:progress.businessesFound,  color:'var(--accent)'  },
              { icon:Mail,     label:'Emails',     value:progress.emailsFound,      color:'var(--success)' },
              { icon:Phone,    label:'Phones',     value:progress.phonesFound,      color:'var(--info)'    },
              { icon:FileText, label:'Forms',      value:businesses.reduce((s,b)=>s+((b as any).contact_forms?.length??0),0), color:'var(--warning)' },
              { icon:Share2,   label:'Socials',    value:businesses.reduce((s,b)=>s+((b as any).social_profiles?.length??0),0), color:'#e879f9' },
            ].map(({icon:Icon,label,value,color})=>(
              <div key={label} className="rounded-lg p-3" style={{ background:'var(--surface-2)' }}>
                <div className="flex items-center gap-1.5 mb-1"><Icon size={12} style={{color}}/><span className="text-xs" style={{color:'var(--text-muted)'}}>{label}</span></div>
                <p className="text-2xl font-bold" style={{color}}>{value}</p>
              </div>
            ))}
          </div>
          {progress.currentBusiness&&<p className="text-xs mt-2" style={{color:'var(--text-muted)'}}>Checking: <span style={{color:'var(--text-secondary)'}}>{progress.currentBusiness}</span></p>}
        </div>
      )}

      {businesses.length>0&&(
        <BusinessTable
          businesses={businesses} total={total} page={page} pageSize={20}
          onPageChange={p=>{setPage(p);searchId&&fetchBusinesses(searchId,p)}}
          onFiltersChange={f=>setFilters(prev=>({...prev,...f}))}
          onSortChange={(f,d)=>{setSortBy(f);setSortDir(d)}}
          filters={filters} sortBy={sortBy} sortDir={sortDir}
          onSaveToList={ids=>setSaveModal(ids)}
        />
      )}

      {saveModal.length>0&&<SaveToListModal businessIds={saveModal} onClose={()=>setSaveModal([])}/>}
      {exportOpen&&searchId&&<ExportModal searchId={searchId} onClose={()=>setExportOpen(false)}/>}
    </div>
  )
}

export default function SearchPage() {
  return <Suspense><SearchInner /></Suspense>
}
