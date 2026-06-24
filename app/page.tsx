'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Search, TrendingUp, Mail, Phone, Globe, FileText, Share2, Clock, ArrowRight, Zap, Bookmark } from 'lucide-react'
import { Search as SearchType, SavedList } from '@/types'
import { formatRelativeTime, truncate } from '@/lib/utils'
import { Button } from '@/components/ui/Button'

interface Metrics {
  totalSearches: number; totalBusinesses: number
  totalEmails: number; totalPhones: number
  totalForms: number; totalSocials: number
}

function MetricCard({ icon: Icon, label, value, color }: { icon: any; label: string; value: number; color: string }) {
  return (
    <div className="rounded-xl p-5" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{label}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: color + '18' }}>
          <Icon size={15} style={{ color }} />
        </div>
      </div>
      <p className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{value.toLocaleString()}</p>
    </div>
  )
}

export default function Dashboard() {
  const router = useRouter()
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [searches, setSearches] = useState<SearchType[]>([])
  const [lists, setLists] = useState<SavedList[]>([])
  const [query, setQuery] = useState('')

  useEffect(() => {
    Promise.all([
      fetch('/api/businesses/metrics').then(r => r.json()),
      fetch('/api/history?limit=5').then(r => r.json()),
      fetch('/api/lists').then(r => r.json()),
    ]).then(([m, s, l]) => { setMetrics(m); setSearches(s.data ?? []); setLists(l ?? []) })
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <div className="p-6 max-w-[1200px] mx-auto">
      {/* Hero */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-dim)', border: '1px solid rgba(108,99,255,0.3)' }}>
            <Zap size={14} style={{ color: 'var(--accent)' }} />
          </div>
          <span className="text-xs font-medium" style={{ color: 'var(--accent)' }}>LeadFinder</span>
        </div>
        <h1 className="text-3xl font-bold mb-2" style={{ color: 'var(--text-primary)' }}>Lead Discovery Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Search, discover, and extract business contact data at scale</p>
      </div>

      {/* Quick search */}
      <form onSubmit={handleSearch} className="flex gap-3 mb-8">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
          <input
            className="w-full h-12 pl-11 pr-4 rounded-xl text-sm outline-none"
            placeholder="Try: Dentists in Houston Texas"
            value={query} onChange={e => setQuery(e.target.value)}
            style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
          />
        </div>
        <Button type="submit" variant="primary" size="lg" icon={<Search size={15} />}>Search</Button>
      </form>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 mb-8">
        {metrics ? <>
          <MetricCard icon={TrendingUp} label="Total Searches"    value={metrics.totalSearches}   color="var(--accent)"  />
          <MetricCard icon={Globe}      label="Businesses Found"  value={metrics.totalBusinesses} color="var(--info)"    />
          <MetricCard icon={Mail}       label="Emails Extracted"  value={metrics.totalEmails}     color="var(--success)" />
          <MetricCard icon={Phone}      label="Phones Extracted"  value={metrics.totalPhones}     color="#f59e0b"        />
          <MetricCard icon={FileText}   label="Contact Forms"     value={metrics.totalForms}      color="#e879f9"        />
          <MetricCard icon={Share2}     label="Social Profiles"   value={metrics.totalSocials}    color="#22d3ee"        />
        </> : Array.from({length:6}).map((_,i) => (
          <div key={i} className="skeleton rounded-xl h-24" />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Searches */}
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="flex items-center gap-2">
              <Clock size={15} style={{ color: 'var(--text-muted)' }} />
              <h2 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Recent Searches</h2>
            </div>
            <button onClick={() => router.push('/history')} className="text-xs flex items-center gap-1 hover:underline" style={{ color: 'var(--accent)' }}>
              View all <ArrowRight size={11} />
            </button>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {searches.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Search size={28} style={{ color: 'var(--text-muted)', margin: '0 auto 8px' }} />
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No searches yet</p>
              </div>
            ) : searches.map(s => (
              <div key={s.id} className="px-5 py-3 flex items-center justify-between group hover:bg-white/[0.02] transition-colors cursor-pointer"
                onClick={() => router.push(`/history?id=${s.id}`)}>
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{truncate(s.query, 40)}</p>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatRelativeTime(s.created_at)}</span>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{s.total_businesses} biz · {s.emails_found} emails</span>
                  </div>
                </div>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium`}
                  style={{
                    background: s.status === 'completed' ? 'rgba(34,197,94,0.12)' : s.status === 'running' ? 'rgba(108,99,255,0.12)' : 'rgba(239,68,68,0.12)',
                    color: s.status === 'completed' ? '#4ade80' : s.status === 'running' ? '#a78bfa' : '#f87171',
                  }}>{s.status}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Saved Lists */}
        <div className="rounded-xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <div className="flex items-center gap-2">
              <Bookmark size={15} style={{ color: 'var(--text-muted)' }} />
              <h2 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Saved Lists</h2>
            </div>
            <button onClick={() => router.push('/lists')} className="text-xs flex items-center gap-1 hover:underline" style={{ color: 'var(--accent)' }}>
              View all <ArrowRight size={11} />
            </button>
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {lists.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Bookmark size={28} style={{ color: 'var(--text-muted)', margin: '0 auto 8px' }} />
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>No saved lists yet</p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>Save leads from search results</p>
              </div>
            ) : lists.slice(0,6).map(l => (
              <div key={l.id} className="px-5 py-3 flex items-center justify-between hover:bg-white/[0.02] transition-colors cursor-pointer"
                onClick={() => router.push(`/lists?id=${l.id}`)}>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--accent-dim)' }}>
                    <Bookmark size={13} style={{ color: 'var(--accent)' }} />
                  </div>
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{l.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{formatRelativeTime(l.updated_at)}</p>
                  </div>
                </div>
                <span className="text-xs font-medium px-2 py-1 rounded-lg" style={{ background: 'var(--surface-3)', color: 'var(--text-muted)' }}>
                  {l.item_count ?? 0} leads
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
