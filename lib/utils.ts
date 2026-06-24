import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return formatDate(dateStr)
}

export function extractEmailsFromText(text: string): string[] {
  const emailRegex = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g
  const matches = text.match(emailRegex) || []
  return [...new Set(matches)].filter(email => {
    // Filter out common false positives
    const lowerEmail = email.toLowerCase()
    return !lowerEmail.includes('example.com') &&
      !lowerEmail.includes('youremail') &&
      !lowerEmail.includes('sentry.io') &&
      !lowerEmail.includes('@2x') &&
      !lowerEmail.endsWith('.png') &&
      !lowerEmail.endsWith('.jpg') &&
      email.length < 100
  })
}

export function extractPhonesFromText(text: string): string[] {
  const phoneRegex = /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g
  const matches = text.match(phoneRegex) || []
  return [...new Set(matches.map(p => p.trim()))].filter(p => p.replace(/\D/g, '').length >= 10)
}

export function normalizeUrl(url: string): string {
  if (!url) return ''
  if (!url.startsWith('http')) return `https://${url}`
  return url
}

export function truncate(str: string, max: number): string {
  if (!str || str.length <= max) return str
  return str.slice(0, max) + '...'
}
