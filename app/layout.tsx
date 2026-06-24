import type { Metadata } from 'next'
import './globals.css'
import { Sidebar } from '@/components/layout/Sidebar'
import { Toaster } from '@/components/ui/Toaster'

export const metadata: Metadata = {
  title: 'LeadFinder',
  description: 'Business lead discovery and contact extraction tool',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="flex min-h-screen" style={{ background: 'var(--background)' }}>
        <Sidebar />
        <main className="flex-1 ml-60 min-h-screen overflow-auto">
          {children}
        </main>
        <Toaster />
      </body>
    </html>
  )
}
