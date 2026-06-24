'use client'
import { Business, getQualityScore } from '@/types'
import { Mail, Phone, Globe, FileText, Share2, Star } from 'lucide-react'

interface Props {
  business: Business
  compact?: boolean
}

export function CompletenessScore({ business, compact }: Props) {
  const score       = business.completeness_score ?? 0
  const quality     = getQualityScore(business)
  const hasEmail    = !!(business.email || (business as any).emails?.length)
  const hasPhone    = !!(business.phone || (business as any).phones?.length)
  const hasWebsite  = !!business.website
  const hasForms    = !!((business as any).contact_forms?.length)
  const hasSocials  = !!((business as any).social_profiles?.length)

  const color = score >= 80 ? 'var(--success)' : score >= 50 ? 'var(--warning)' : 'var(--danger)'

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <div className="relative w-7 h-7">
          <svg viewBox="0 0 28 28" className="w-7 h-7 -rotate-90">
            <circle cx="14" cy="14" r="11" fill="none" stroke="var(--surface-3)" strokeWidth="2.5" />
            <circle cx="14" cy="14" r="11" fill="none" stroke={color} strokeWidth="2.5"
              strokeDasharray={`${(score / 100) * 69.1} 69.1`} strokeLinecap="round" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[8px] font-bold" style={{ color }}>
            {score}
          </span>
        </div>
        <div className="flex gap-0.5">
          {[
            { has: hasEmail,   icon: Mail     },
            { has: hasPhone,   icon: Phone    },
            { has: hasWebsite, icon: Globe    },
            { has: hasForms,   icon: FileText },
            { has: hasSocials, icon: Share2   },
          ].map(({ has, icon: Icon }, i) => (
            <Icon key={i} size={11} style={{ color: has ? color : 'var(--border)' }} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Ring + score */}
      <div className="flex items-center gap-4">
        <div className="relative w-16 h-16">
          <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
            <circle cx="32" cy="32" r="26" fill="none" stroke="var(--surface-3)" strokeWidth="5" />
            <circle cx="32" cy="32" r="26" fill="none" stroke={color} strokeWidth="5"
              strokeDasharray={`${(score / 100) * 163.4} 163.4`} strokeLinecap="round"
              style={{ transition: 'stroke-dasharray 0.6s ease' }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-lg font-bold" style={{ color }}>{score}</span>
            <span className="text-[9px]" style={{ color: 'var(--text-muted)' }}>/ 100</span>
          </div>
        </div>
        <div className="space-y-1.5">
          {[
            { has: hasEmail,   label: 'Email found',        icon: Mail,     pts: 25 },
            { has: hasPhone,   label: 'Phone found',        icon: Phone,    pts: 20 },
            { has: hasWebsite, label: 'Website found',      icon: Globe,    pts: 15 },
            { has: hasForms,   label: 'Contact forms',      icon: FileText, pts: 20 },
            { has: hasSocials, label: 'Social profiles',    icon: Share2,   pts: 20 },
          ].map(({ has, label, icon: Icon, pts }) => (
            <div key={label} className="flex items-center gap-2 text-xs">
              <Icon size={12} style={{ color: has ? color : 'var(--text-muted)' }} />
              <span style={{ color: has ? 'var(--text-primary)' : 'var(--text-muted)' }}>{label}</span>
              <span className="ml-auto font-mono" style={{ color: has ? color : 'var(--text-muted)' }}>
                +{pts}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Quality stars */}
      <div className="flex items-center gap-1.5">
        {[1,2,3,4,5].map(i => (
          <Star key={i} size={13}
            fill={i <= quality ? '#f59e0b' : 'none'}
            style={{ color: i <= quality ? '#f59e0b' : 'var(--border)' }} />
        ))}
        <span className="text-xs ml-1" style={{ color: 'var(--text-muted)' }}>Contact quality</span>
      </div>
    </div>
  )
}
