'use client'
import { useState, useCallback } from 'react'
import {
  Search, SortAsc, SortDesc, Mail, Phone, Globe,
  FileText, ChevronLeft, ChevronRight, Copy, ExternalLink,
  Bookmark, Trash2, Star
} from 'lucide-react'
import { Business, getQualityScore, SocialProfile, ContactForm } from '@/types'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { CompletenessScore } from '@/components/ui/CompletenessScore'
import { SocialIcons } from '@/components/ui/SocialIcons'
import { toast } from '@/components/ui/Toaster'
import { cn, truncate } from '@/lib/utils'

interface Filters {
  hasEmail:   boolean
  hasPhone:   boolean
  hasWebsite: boolean
  hasForms:   boolean
  hasSocials: boolean
  minScore:   number
  search:     string
}

interface Props {
  businesses:   Business[]
  total:        number
  page:         number
  pageSize:     number
  loading?:     boolean
  onPageChange: (p: number) => void
  onFiltersChange: (f: Partial<Filters>) => void
  onSortChange: (field: string, dir: 'asc' | 'desc') => void
  filters:      Filters
  sortBy:       string
  sortDir:      'asc' | 'desc'
  onSaveToList?: (ids: string[]) => void
  onDelete?:    (ids: string[]) => void
}

const COLS = [
  { key: 'business_name', label: 'Business',    w: 200 },
  { key: 'email',         label: 'Email',        w: 200 },
  { key: 'phone',         label: 'Phone',        w: 150 },
  { key: 'website',       label: 'Website',      w: 160 },
  { key: 'social',        label: 'Social',       w: 120, noSort: true },
  { key: 'forms',         label: 'Forms',        w: 80,  noSort: true },
  { key: 'address',       label: 'Location',     w: 160 },
  { key: 'completeness',  label: 'Score',        w: 90,  noSort: true },
]

export function BusinessTable({
  businesses, total, page, pageSize, loading,
  onPageChange, onFiltersChange, onSortChange,
  filters, sortBy, sortDir,
  onSaveToList, onDelete,
}: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const toggleAll = () => {
    if (selected.size === businesses.length) setSelected(new Set())
    else setSelected(new Set(businesses.map(b => b.id)))
  }

  const toggleOne = (id: string) => {
    const next = new Set(selected)
    next.has(id) ? next.delete(id) : next.add(id)
    setSelected(next)
  }

  const copyAll = useCallback((field: 'email' | 'phone' | 'business_name') => {
    const vals = businesses
      .map(b => {
        if (field === 'email') return (b as any).emails?.map((e: any) => e.email).join(', ') || b.email
        if (field === 'phone') return (b as any).phones?.map((p: any) => p.phone).join(', ') || b.phone
        return b.business_name
      })
      .filter(Boolean)
      .join('\n')
    navigator.clipboard.writeText(vals)
    toast.success(`Copied ${vals.split('\n').length} ${field}s`)
  }, [businesses])

  const copySelected = () => {
    const rows = businesses.filter(b => selected.has(b.id))
    const text = rows.map(b => [b.business_name, b.email, b.phone, b.website].filter(Boolean).join('\t')).join('\n')
    navigator.clipboard.writeText(text)
    toast.success(`Copied ${rows.length} rows`)
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="flex flex-col gap-3">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <Input
          icon={<Search size={14} />}
          placeholder="Search businesses…"
          value={filters.search}
          onChange={e => onFiltersChange({ search: e.target.value })}
          className="w-56"
        />

        {/* Filter pills */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { key: 'hasEmail',   label: '✉ Email'   },
            { key: 'hasPhone',   label: '📞 Phone'  },
            { key: 'hasWebsite', label: '🌐 Website' },
            { key: 'hasForms',   label: '📋 Forms'  },
            { key: 'hasSocials', label: '📱 Social' },
          ].map(({ key, label }) => (
            <button key={key}
              onClick={() => onFiltersChange({ [key]: !filters[key as keyof Filters] })}
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
              style={filters[key as keyof Filters]
                ? { background: 'var(--accent-dim)', color: '#a78bfa', border: '1px solid rgba(108,99,255,0.35)' }
                : { background: 'var(--surface-2)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }
              }>
              {label}
            </button>
          ))}
          <select
            value={filters.minScore}
            onChange={e => onFiltersChange({ minScore: parseInt(e.target.value) })}
            className="px-3 py-1.5 rounded-lg text-xs outline-none"
            style={{ background: 'var(--surface-2)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
            <option value={0}>Min score: any</option>
            <option value={20}>20+</option>
            <option value={50}>50+</option>
            <option value={80}>80+</option>
          </select>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {selected.size > 0 && (
            <>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{selected.size} selected</span>
              <Button size="sm" variant="ghost" icon={<Copy size={12} />} onClick={copySelected}>Copy</Button>
              {onSaveToList && (
                <Button size="sm" variant="ghost" icon={<Bookmark size={12} />} onClick={() => onSaveToList([...selected])}>
                  Save to list
                </Button>
              )}
              {onDelete && (
                <Button size="sm" variant="danger" icon={<Trash2 size={12} />} onClick={() => {
                  onDelete([...selected])
                  setSelected(new Set())
                }}>Delete</Button>
              )}
            </>
          )}
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => copyAll('email')}>Copy emails</Button>
            <Button size="sm" variant="ghost" onClick={() => copyAll('phone')}>Copy phones</Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        <div className="overflow-x-auto">
          <table className="w-full" style={{ borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--surface-2)' }}>
                <th className="w-10 px-3 py-3">
                  <input type="checkbox" checked={selected.size === businesses.length && businesses.length > 0}
                    onChange={toggleAll} className="accent-violet-500 cursor-pointer" />
                </th>
                {COLS.map(col => (
                  <th key={col.key} className="px-3 py-3 text-left text-xs font-medium"
                    style={{ color: 'var(--text-muted)', minWidth: col.w, whiteSpace: 'nowrap' }}>
                    {col.noSort ? col.label : (
                      <button className="flex items-center gap-1 hover:text-white transition-colors"
                        style={{ color: sortBy === col.key ? 'var(--text-primary)' : 'var(--text-muted)' }}
                        onClick={() => onSortChange(col.key, sortBy === col.key && sortDir === 'asc' ? 'desc' : 'asc')}>
                        {col.label}
                        {sortBy === col.key
                          ? sortDir === 'asc' ? <SortAsc size={11} /> : <SortDesc size={11} />
                          : null}
                      </button>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} style={{ borderTop: '1px solid var(--border-subtle)' }}>
                    <td className="px-3 py-3 w-10" />
                    {COLS.map(col => (
                      <td key={col.key} className="px-3 py-3">
                        <div className="skeleton h-4 rounded" style={{ width: col.w * 0.7 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : businesses.length === 0 ? (
                <tr>
                  <td colSpan={COLS.length + 1} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Search size={32} style={{ color: 'var(--text-muted)' }} />
                      <p className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>No businesses found</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Try adjusting filters</p>
                    </div>
                  </td>
                </tr>
              ) : businesses.map(biz => (
                <>
                  <tr key={biz.id}
                    className="group transition-colors cursor-pointer"
                    onClick={() => setExpandedId(expandedId === biz.id ? null : biz.id)}
                    style={{ borderTop: '1px solid var(--border-subtle)', background: selected.has(biz.id) ? 'rgba(108,99,255,0.06)' : undefined }}>

                    <td className="px-3 py-3 w-10" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={selected.has(biz.id)} onChange={() => toggleOne(biz.id)}
                        className="accent-violet-500 cursor-pointer" />
                    </td>

                    {/* Business name */}
                    <td className="px-3 py-3">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          {truncate(biz.business_name, 30)}
                        </span>
                        {biz.category && (
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{truncate(biz.category, 25)}</span>
                        )}
                      </div>
                    </td>

                    {/* Email */}
                    <td className="px-3 py-3">
                      <EmailCell biz={biz} />
                    </td>

                    {/* Phone */}
                    <td className="px-3 py-3">
                      <PhoneCell biz={biz} />
                    </td>

                    {/* Website */}
                    <td className="px-3 py-3">
                      {biz.website ? (
                        <a href={biz.website} target="_blank" rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="flex items-center gap-1.5 text-xs hover:underline"
                          style={{ color: 'var(--accent)' }}>
                          <Globe size={11} />
                          {new URL(biz.website).hostname.replace('www.', '').slice(0, 22)}
                        </a>
                      ) : <Dash />}
                    </td>

                    {/* Social */}
                    <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                      <SocialIcons profiles={(biz as any).social_profiles ?? []} max={4} />
                    </td>

                    {/* Forms */}
                    <td className="px-3 py-3">
                      {((biz as any).contact_forms?.length ?? 0) > 0 ? (
                        <Badge variant="accent">
                          <FileText size={9} className="mr-0.5" />
                          {(biz as any).contact_forms.length} form{(biz as any).contact_forms.length > 1 ? 's' : ''}
                        </Badge>
                      ) : <Dash />}
                    </td>

                    {/* Location */}
                    <td className="px-3 py-3">
                      {(biz.city || biz.state) ? (
                        <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                          {[biz.city, biz.state].filter(Boolean).join(', ')}
                        </span>
                      ) : <Dash />}
                    </td>

                    {/* Score */}
                    <td className="px-3 py-3">
                      <CompletenessScore business={biz} compact />
                    </td>
                  </tr>

                  {/* Expanded row */}
                  {expandedId === biz.id && (
                    <tr key={`${biz.id}-exp`} style={{ background: 'var(--surface-2)', borderTop: '1px solid var(--border-subtle)' }}>
                      <td />
                      <td colSpan={COLS.length} className="px-4 py-4">
                        <ExpandedBizDetails biz={biz} />
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {total > pageSize && (
          <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: '1px solid var(--border)' }}>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)} of {total}
            </span>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" icon={<ChevronLeft size={14} />} disabled={page <= 1}
                onClick={() => onPageChange(page - 1)} />
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const p = totalPages <= 5 ? i + 1 : Math.max(1, page - 2) + i
                if (p > totalPages) return null
                return (
                  <button key={p} onClick={() => onPageChange(p)}
                    className="w-7 h-7 rounded text-xs font-medium transition-all"
                    style={p === page
                      ? { background: 'var(--accent)', color: '#fff' }
                      : { background: 'transparent', color: 'var(--text-muted)' }}>
                    {p}
                  </button>
                )
              })}
              <Button size="sm" variant="ghost" icon={<ChevronRight size={14} />} disabled={page >= totalPages}
                onClick={() => onPageChange(page + 1)} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Sub-components ──────────────────────────────────────────────────────────
function Dash() {
  return <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>—</span>
}

function EmailCell({ biz }: { biz: Business }) {
  const emails: string[] = [
    ...(biz.email ? [biz.email] : []),
    ...((biz as any).emails?.map((e: any) => e.email) ?? []),
  ].filter((v, i, a) => a.indexOf(v) === i)

  if (!emails.length) return <Dash />
  return (
    <div className="flex flex-col gap-0.5">
      {emails.slice(0, 2).map(email => (
        <div key={email} className="flex items-center gap-1 group/email">
          <Mail size={11} style={{ color: 'var(--success)' }} />
          <a href={`mailto:${email}`} onClick={e => e.stopPropagation()}
            className="text-xs hover:underline" style={{ color: 'var(--text-secondary)' }}>
            {truncate(email, 28)}
          </a>
          <button onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(email); toast.success('Copied!') }}
            className="opacity-0 group-hover/email:opacity-100 transition-opacity">
            <Copy size={9} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>
      ))}
      {emails.length > 2 && (
        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>+{emails.length - 2} more</span>
      )}
    </div>
  )
}

function PhoneCell({ biz }: { biz: Business }) {
  const phones: string[] = [
    ...(biz.phone ? [biz.phone] : []),
    ...((biz as any).phones?.map((p: any) => p.phone) ?? []),
  ].filter((v, i, a) => a.indexOf(v) === i)

  if (!phones.length) return <Dash />
  return (
    <div className="flex flex-col gap-0.5">
      {phones.slice(0, 2).map(phone => (
        <div key={phone} className="flex items-center gap-1 group/phone">
          <Phone size={11} style={{ color: 'var(--info)' }} />
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>{phone}</span>
          <button onClick={e => { e.stopPropagation(); navigator.clipboard.writeText(phone); toast.success('Copied!') }}
            className="opacity-0 group-hover/phone:opacity-100 transition-opacity">
            <Copy size={9} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>
      ))}
    </div>
  )
}

function ExpandedBizDetails({ biz }: { biz: Business }) {
  const emails  = (biz as any).emails      as any[] ?? []
  const phones  = (biz as any).phones      as any[] ?? []
  const forms   = (biz as any).contact_forms as any[] ?? []
  const socials = (biz as any).social_profiles as any[] ?? []

  return (
    <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
      {/* All Emails */}
      <section>
        <h4 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <Mail size={12} /> All Emails ({emails.length})
        </h4>
        {emails.length === 0 ? <Dash /> : emails.map((e: any) => (
          <div key={e.id} className="mb-2">
            <div className="flex items-center gap-1">
              <a href={`mailto:${e.email}`} className="text-xs hover:underline" style={{ color: 'var(--text-primary)' }}>
                {e.email}
              </a>
              {e.is_primary && <Badge variant="accent" size="sm">Primary</Badge>}
            </div>
            <p className="text-[10px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {e.source_label} · {e.discovery_method} · {e.confidence}% confidence
            </p>
            {e.source_url && (
              <a href={e.source_url} target="_blank" className="text-[10px] hover:underline" style={{ color: 'var(--accent)' }}>
                {e.source_url.slice(0, 40)}…
              </a>
            )}
          </div>
        ))}
      </section>

      {/* Contact Forms */}
      <section>
        <h4 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <FileText size={12} /> Contact Forms ({forms.length})
        </h4>
        {forms.length === 0 ? <Dash /> : forms.map((f: any) => (
          <div key={f.id} className="mb-2">
            <Badge variant="muted" size="sm">{f.form_type}</Badge>
            <a href={f.form_url} target="_blank" rel="noopener"
              className="flex items-center gap-1 text-[10px] mt-1 hover:underline" style={{ color: 'var(--accent)' }}>
              <ExternalLink size={9} />
              {f.form_url.slice(0, 35)}…
            </a>
          </div>
        ))}
      </section>

      {/* Social Profiles */}
      <section>
        <h4 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          Social Profiles ({socials.length})
        </h4>
        {socials.length === 0 ? <Dash /> : socials.map((s: any) => (
          <div key={s.id} className="mb-1.5 flex items-center gap-2">
            <Badge variant="muted" size="sm">{s.platform}</Badge>
            <a href={s.profile_url} target="_blank" rel="noopener"
              className="text-[10px] hover:underline" style={{ color: 'var(--accent)' }}>
              {s.username || s.profile_url.slice(0, 25)}
            </a>
          </div>
        ))}
      </section>

      {/* Score detail */}
      <section>
        <h4 className="text-xs font-semibold mb-2 flex items-center gap-1.5" style={{ color: 'var(--text-muted)' }}>
          <Star size={12} /> Contact Score
        </h4>
        <CompletenessScore business={biz} />
      </section>
    </div>
  )
}
