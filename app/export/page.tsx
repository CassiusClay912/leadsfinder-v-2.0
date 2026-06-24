'use client'
import { useState, useEffect } from 'react'
import { Download, Search, Bookmark } from 'lucide-react'
import { Search as SearchType, SavedList } from '@/types'
import { ExportModal } from '@/components/export/ExportModal'
import { formatRelativeTime, truncate } from '@/lib/utils'
import { Badge } from '@/components/ui/Badge'

export default function ExportPage() {
  const [searches, setSearches] = useState<SearchType[]>([])
  const [lists, setLists]       = useState<SavedList[]>([])
  const [exportConfig, setExportConfig] = useState<{searchId?:string;listId?:string}|null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/history?limit=50').then(r=>r.json()),
      fetch('/api/lists').then(r=>r.json()),
    ]).then(([h,l])=>{ setSearches(h.data??[]); setLists(Array.isArray(l)?l:[]) })
  }, [])

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <Download size={18} style={{color:'var(--accent)'}}/>
          <h1 className="text-2xl font-bold" style={{color:'var(--text-primary)'}}>Export Data</h1>
        </div>
        <p className="text-sm" style={{color:'var(--text-muted)'}}>Export your leads to CSV or JSON. Choose a search or saved list to export.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* Searches */}
        <div className="rounded-xl overflow-hidden" style={{background:'var(--surface)',border:'1px solid var(--border)'}}>
          <div className="flex items-center gap-2 px-5 py-4" style={{borderBottom:'1px solid var(--border)'}}>
            <Search size={15} style={{color:'var(--text-muted)'}}/>
            <h2 className="font-semibold text-sm" style={{color:'var(--text-primary)'}}>From Search</h2>
          </div>
          <div className="divide-y max-h-96 overflow-y-auto" style={{borderColor:'var(--border-subtle)'}}>
            {searches.filter(s=>s.status==='completed').length===0 ? (
              <div className="p-6 text-center"><p className="text-sm" style={{color:'var(--text-muted)'}}>No completed searches</p></div>
            ) : searches.filter(s=>s.status==='completed').map(s=>(
              <button key={s.id} onClick={()=>setExportConfig({searchId:s.id})}
                className="w-full px-5 py-3 text-left hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                <div>
                  <p className="text-sm font-medium" style={{color:'var(--text-primary)'}}>{truncate(s.query,38)}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs" style={{color:'var(--text-muted)'}}>{formatRelativeTime(s.created_at)}</span>
                    <span className="text-xs" style={{color:'var(--text-muted)'}}>{s.total_businesses} biz · {s.emails_found} emails</span>
                  </div>
                </div>
                <Download size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" style={{color:'var(--accent)'}}/>
              </button>
            ))}
          </div>
        </div>

        {/* Lists */}
        <div className="rounded-xl overflow-hidden" style={{background:'var(--surface)',border:'1px solid var(--border)'}}>
          <div className="flex items-center gap-2 px-5 py-4" style={{borderBottom:'1px solid var(--border)'}}>
            <Bookmark size={15} style={{color:'var(--text-muted)'}}/>
            <h2 className="font-semibold text-sm" style={{color:'var(--text-primary)'}}>From Saved List</h2>
          </div>
          <div className="divide-y max-h-96 overflow-y-auto" style={{borderColor:'var(--border-subtle)'}}>
            {lists.length===0 ? (
              <div className="p-6 text-center"><p className="text-sm" style={{color:'var(--text-muted)'}}>No saved lists</p></div>
            ) : lists.map(l=>(
              <button key={l.id} onClick={()=>setExportConfig({listId:l.id})}
                className="w-full px-5 py-3 text-left hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                <div>
                  <p className="text-sm font-medium" style={{color:'var(--text-primary)'}}>{l.name}</p>
                  <p className="text-xs mt-0.5" style={{color:'var(--text-muted)'}}>{l.item_count??0} leads · {formatRelativeTime(l.updated_at)}</p>
                </div>
                <Download size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" style={{color:'var(--accent)'}}/>
              </button>
            ))}
          </div>
        </div>
      </div>

      {exportConfig&&(
        <ExportModal
          searchId={exportConfig.searchId}
          listId={exportConfig.listId}
          onClose={()=>setExportConfig(null)}
        />
      )}
    </div>
  )
}
