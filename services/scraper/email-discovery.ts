/**
 * Email Discovery Engine
 * Multi-stage fallback: website crawl → search-engine-based discovery
 * Never guesses or constructs addresses – only extracts publicly visible text.
 */
import { Browser, Page } from 'playwright'
import { extractEmailsFromText, normalizeUrl } from '@/lib/utils'
import { ContactSource } from '@/types'

export interface EmailHit {
  email: string
  sourceUrl: string
  sourceLabel: ContactSource
  discoveryMethod: 'direct-crawl' | 'search-engine'
  confidence: number
}

const PAGE_TIMEOUT     = 12_000
const NAV_TIMEOUT      = 18_000
const CRAWL_DELAY_MS   = 600

// Pages crawled in priority order
const CRAWL_PATHS: { slug: string[]; label: ContactSource }[] = [
  { slug: [''],                                      label: 'Website'          },
  { slug: ['contact','contact-us','contactus'],      label: 'Contact Page'     },
  { slug: ['about','about-us','aboutus','about-us'], label: 'About Page'       },
  { slug: ['privacy-policy','privacy'],              label: 'Privacy Policy'   },
  { slug: ['terms','terms-of-service','tos'],        label: 'Terms of Service' },
  { slug: ['sitemap','sitemap.xml','sitemap.html'],  label: 'Sitemap'          },
  { slug: ['faq','faqs','help'],                     label: 'FAQ'              },
]

// search-engine query templates
const SE_QUERY_TEMPLATES = [
  'site:{domain} contact',
  'site:{domain} "@"',
  'site:{domain} email',
  'site:{domain} "contact us"',
  'site:{domain} "get in touch"',
  'site:{domain} "support"',
  'site:{domain} "info@"',
  'site:{domain} "hello@"',
  'site:{domain} "sales@"',
  'site:{domain} "customer service"',
]

// ────────────────────────────────────────────────────────────────────────────
// Main entry
// ────────────────────────────────────────────────────────────────────────────
export async function discoverEmails(
  browser: Browser,
  websiteUrl: string
): Promise<EmailHit[]> {
  const url   = normalizeUrl(websiteUrl)
  let baseUrl: string
  let domain: string
  try {
    const parsed = new URL(url)
    baseUrl = parsed.origin
    domain  = parsed.hostname.replace(/^www\./, '')
  } catch {
    return []
  }

  const hits = await crawlWebsite(browser, url, baseUrl)
  if (hits.length > 0) return dedupe(hits)

  // Fallback: search-engine discovery
  const seHits = await searchEngineDiscovery(browser, domain, baseUrl)
  return dedupe([...hits, ...seHits])
}

// ────────────────────────────────────────────────────────────────────────────
// Stage 1: crawl website pages
// ────────────────────────────────────────────────────────────────────────────
async function crawlWebsite(
  browser: Browser,
  startUrl: string,
  baseUrl: string
): Promise<EmailHit[]> {
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
    viewport:  { width: 1280, height: 900 },
    ignoreHTTPSErrors: true,
  })
  context.setDefaultTimeout(PAGE_TIMEOUT)
  context.setDefaultNavigationTimeout(NAV_TIMEOUT)

  const page = await context.newPage()
  const hits: EmailHit[] = []
  const visited = new Set<string>()

  try {
    for (const { slug, label } of CRAWL_PATHS) {
      for (const s of slug) {
        const targetUrl = s === '' ? startUrl : `${baseUrl}/${s}`
        if (visited.has(targetUrl)) continue
        visited.add(targetUrl)

        const found = await extractEmailsFromPage(page, targetUrl, label)
        hits.push(...found)
        if (found.length > 0) break   // got emails from this label group → move on

        // Also try internal search on homepage as last step in this loop
        if (label === 'FAQ' && hits.length === 0) {
          const searchHits = await tryInternalSearch(page, baseUrl)
          hits.push(...searchHits)
        }

        await delay(CRAWL_DELAY_MS)
      }
      if (hits.length >= 3) break  // enough signals, stop crawling
    }
  } finally {
    await context.close().catch(() => {})
  }

  return hits
}

async function extractEmailsFromPage(
  page: Page,
  url: string,
  label: ContactSource
): Promise<EmailHit[]> {
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(800)

    // Get both rendered text and raw HTML (for obfuscated emails)
    const [bodyText, rawHtml, footerText, hrefEmails] = await page.evaluate(() => {
      const body   = document.body?.innerText || ''
      const html   = document.documentElement.innerHTML || ''
      const footer = (document.querySelector('footer')?.innerText) || ''
      // href="mailto:..." links are the most reliable
      const mailtos = Array.from(document.querySelectorAll('a[href^="mailto:"]'))
        .map(a => (a as HTMLAnchorElement).href.replace('mailto:', '').split('?')[0].trim())
      return [body, html, footer, mailtos]
    })

    const allText  = [bodyText, rawHtml, footerText].join(' ')
    const fromText = extractEmailsFromText(allText)
    const all      = [...new Set([...hrefEmails, ...fromText])]

    const effectiveLabel: ContactSource =
      footerText && fromText.some(e => footerText.includes(e)) ? 'Footer' : label

    return all.map(email => ({
      email,
      sourceUrl: url,
      sourceLabel: effectiveLabel,
      discoveryMethod: 'direct-crawl' as const,
      confidence: hrefEmails.includes(email) ? 95 : 80,
    }))
  } catch {
    return []
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Internal site search
// ────────────────────────────────────────────────────────────────────────────
async function tryInternalSearch(page: Page, baseUrl: string): Promise<EmailHit[]> {
  try {
    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
    const searchInput = await page.$('input[type="search"], input[name="s"], input[name="q"]')
    if (!searchInput) return []
    await searchInput.fill('contact email')
    await searchInput.press('Enter')
    await page.waitForTimeout(1500)
    const text = await page.evaluate(() => document.body?.innerText || '')
    return extractEmailsFromText(text).map(email => ({
      email,
      sourceUrl: page.url(),
      sourceLabel: 'Website' as ContactSource,
      discoveryMethod: 'direct-crawl' as const,
      confidence: 70,
    }))
  } catch {
    return []
  }
}

// ────────────────────────────────────────────────────────────────────────────
// Stage 2: search-engine-based discovery
// ────────────────────────────────────────────────────────────────────────────
async function searchEngineDiscovery(
  browser: Browser,
  domain: string,
  baseUrl: string
): Promise<EmailHit[]> {
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 900 },
    ignoreHTTPSErrors: true,
  })
  context.setDefaultTimeout(PAGE_TIMEOUT)
  context.setDefaultNavigationTimeout(NAV_TIMEOUT)

  const page = await context.newPage()
  const hits: EmailHit[] = []

  try {
    for (const template of SE_QUERY_TEMPLATES) {
      if (hits.length >= 3) break
      const q = template.replace('{domain}', domain)
      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(q)}&num=5`

      try {
        await page.goto(searchUrl, { waitUntil: 'domcontentloaded' })
        await page.waitForTimeout(1000)

        // Extract snippet text from result cards
        const snippets = await page.evaluate(() =>
          Array.from(document.querySelectorAll('div.BNeawe, div.VwiC3b, span.aCOpRe'))
            .map(el => (el as HTMLElement).innerText)
            .join(' ')
        )

        const emails = extractEmailsFromText(snippets).filter(e => e.includes(domain) || true)

        // Also follow result links to targeted pages
        const resultLinks = await page.$$eval('a[href*="/url?q="]', els =>
          els.slice(0, 3)
            .map(a => {
              const href = (a as HTMLAnchorElement).href
              const match = href.match(/\/url\?q=([^&]+)/)
              return match ? decodeURIComponent(match[1]) : null
            })
            .filter(Boolean) as string[]
        )

        for (const link of resultLinks) {
          if (hits.length >= 5) break
          if (!link.startsWith('http') || link.includes('google.com')) continue
          try {
            const found = await extractEmailsFromPage(page, link, 'Search Engine')
            hits.push(...found.map(h => ({ ...h, discoveryMethod: 'search-engine' as const, confidence: 65 })))
          } catch { /* skip */ }
          await delay(500)
        }

        if (emails.length > 0) {
          hits.push(...emails.map(email => ({
            email,
            sourceUrl: searchUrl,
            sourceLabel: 'Search Engine' as ContactSource,
            discoveryMethod: 'search-engine' as const,
            confidence: 60,
          })))
        }
      } catch { /* query failed */ }

      await delay(800)
    }
  } finally {
    await context.close().catch(() => {})
  }

  return hits
}

// ────────────────────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────────────────────
function dedupe(hits: EmailHit[]): EmailHit[] {
  const seen = new Map<string, EmailHit>()
  for (const h of hits) {
    const key = h.email.toLowerCase()
    const existing = seen.get(key)
    if (!existing || h.confidence > existing.confidence) seen.set(key, h)
  }
  // Sort by confidence desc, business-ish emails first
  return [...seen.values()].sort((a, b) => {
    const aScore = businessEmailScore(a.email) + a.confidence
    const bScore = businessEmailScore(b.email) + b.confidence
    return bScore - aScore
  })
}

function businessEmailScore(email: string): number {
  const prefix = email.split('@')[0].toLowerCase()
  const businessPrefixes = ['info','contact','hello','sales','support','admin','office','team','enquiries','enquiry']
  return businessPrefixes.some(p => prefix.startsWith(p)) ? 10 : 0
}

function delay(ms: number) {
  return new Promise(r => setTimeout(r, ms))
}
