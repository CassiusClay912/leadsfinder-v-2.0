'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Search, History, Bookmark, Download,
  Zap, ChevronRight
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/',         icon: LayoutDashboard, label: 'Dashboard'  },
  { href: '/search',   icon: Search,          label: 'New Search' },
  { href: '/history',  icon: History,         label: 'History'    },
  { href: '/lists',    icon: Bookmark,        label: 'Saved Lists'},
  { href: '/export',   icon: Download,        label: 'Export'     },
]

export function Sidebar() {
  const path = usePathname()
  return (
    <aside className="fixed left-0 top-0 h-screen w-60 flex flex-col z-40"
      style={{ background: 'var(--surface)', borderRight: '1px solid var(--border)' }}>

      {/* Logo */}
      <div className="px-5 py-5 flex items-center gap-3" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'var(--accent)', boxShadow: '0 0 16px var(--accent-glow)' }}>
          <Zap size={16} color="#fff" fill="#fff" />
        </div>
        <span className="font-semibold text-sm tracking-tight" style={{ color: 'var(--text-primary)' }}>
          LeadFinder
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-0.5">
        {NAV.map(({ href, icon: Icon, label }) => {
          const active = path === href || (href !== '/' && path.startsWith(href))
          return (
            <Link key={href} href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group',
                active
                  ? 'text-white'
                  : 'hover:text-white'
              )}
              style={active
                ? { background: 'var(--accent-dim)', color: 'white', border: '1px solid rgba(108,99,255,0.25)' }
                : { color: 'var(--text-secondary)', border: '1px solid transparent' }
              }
            >
              <Icon size={16} className={active ? 'text-accent' : ''} style={active ? { color: 'var(--accent)' } : {}} />
              {label}
              {active && <ChevronRight size={12} className="ml-auto" style={{ color: 'var(--accent)' }} />}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-4" style={{ borderTop: '1px solid var(--border)' }}>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>LeadFinder v2.0</p>
        <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Internal Tool</p>
      </div>
    </aside>
  )
}
