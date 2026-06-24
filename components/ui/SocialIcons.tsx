import { SocialProfile, SocialPlatform } from '@/types'

const COLORS: Record<SocialPlatform, string> = {
  Instagram: '#E1306C',
  Facebook:  '#1877F2',
  LinkedIn:  '#0A66C2',
  TikTok:    '#010101',
  X:         '#1DA1F2',
  YouTube:   '#FF0000',
  Pinterest: '#E60023',
  Threads:   '#101010',
  WhatsApp:  '#25D366',
  Telegram:  '#2CA5E0',
}

const LABELS: Record<SocialPlatform, string> = {
  Instagram: 'IG', Facebook: 'FB', LinkedIn: 'in', TikTok: 'TT',
  X: 'X', YouTube: 'YT', Pinterest: 'Pi', Threads: 'Th',
  WhatsApp: 'WA', Telegram: 'TG',
}

interface Props { profiles: SocialProfile[]; max?: number }

export function SocialIcons({ profiles, max = 5 }: Props) {
  if (!profiles?.length) return <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>—</span>

  const shown = profiles.slice(0, max)
  const extra = profiles.length - max

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {shown.map(p => (
        <a key={p.id} href={p.profile_url} target="_blank" rel="noopener noreferrer"
          title={`${p.platform}${p.username ? ': ' + p.username : ''}`}
          className="inline-flex items-center justify-center w-6 h-6 rounded font-bold text-[9px] transition-opacity hover:opacity-80"
          style={{ background: COLORS[p.platform] + '22', color: COLORS[p.platform], border: `1px solid ${COLORS[p.platform]}44` }}>
          {LABELS[p.platform]}
        </a>
      ))}
      {extra > 0 && (
        <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>+{extra}</span>
      )}
    </div>
  )
}
