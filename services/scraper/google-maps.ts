/**
 * Google Maps Business Scraper
 * Discovers businesses, then enriches each with:
 *  - Email discovery (multi-stage fallback)
 *  - Social profile discovery
 *  - Contact form discovery
 *  - Completeness score
 */
import { chromium, Browser, Page } from 'playwright'
import { extractPhonesFromText, normalizeUrl } from '@/lib/utils'
import { ContactSource, SocialPlatform, FormType, getCompletenessScore } from '@/types'
import { discoverEmails, EmailHit } from './email-discovery'
import { discoverSocialAndForms, SocialHit, ContactFormHit } from './social-discovery'

// ── Public types ──────────────────────────────────────────────────────────────
export interface ScrapedBusiness {
  business_name:      string
  phone:              string | null
  website:            string | null
  address:            string | null
  city:               string | null
  state:              string | null
  category:           string | null
  // primary contact (first / best)
  email:              string | null
  contact_source:     ContactSource | null
  contact_source_url: string | null
  discovery_method:   string | null
  confidence_score:   number
  completeness_score: number
  // enriched collections
  emails:         EmailHit[]
  phones:         string[]
  contact_forms:  ContactFormHit[]
  social_profiles: SocialHit[]
}

export interface ScrapeProgress {
  phase:            string
  businessesFound:  number
  emailsFound:      number
  phonesFound:      number
  currentBusiness?: string
}

type ProgressCallback = (p: ScrapeProgress) => void

const TIMEOUT     = 15_000
const NAV_TIMEOUT = 20_000
const MAX_RESULTS = 25

// ── Retry helper ──────────────────────────────────────────────────────────────
async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let last: unknown
  for (let i = 0; i <= retries; i++) {
    try { return await fn() } catch (e) {
      last = e
      if (i < retries) await delay(1000 * (i + 1))
    }
  }
  throw last
}

// ── Main export ───────────────────────────────────────────────────────────────
export async function scrapeGoogleMaps(
  query: string,
  onProgress: ProgressCallback,
): Promise<ScrapedBusiness[]> {
  let browser: Browser | null = null
  try {
    browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
    })

    const context = await browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
      viewport: { width: 1280, height: 800 },
    })

    const page = await context.newPage()
    page.setDefaultTimeout(TIMEOUT)
    page.setDefaultNavigationTimeout(NAV_TIMEOUT)

    onProgress({ phase: 'Searching Google Maps…', businessesFound: 0, emailsFound: 0, phonesFound: 0 })

    await page.goto(
      `https://www.google.com/maps/search/${encodeURIComponent(query)}`,
      { waitUntil: 'networkidle' },
    )

    const rawBusinesses = await scrollAndExtract(page, onProgress)
    await context.close()

    onProgress({
      phase: `Enriching ${rawBusinesses.length} businesses with contact data…`,
      businessesFound: rawBusinesses.length,
      emailsFound: 0,
      phonesFound: rawBusinesses.filter(b => b.phone).length,
    })

    const enriched = await enrichAll(rawBusinesses, browser, onProgress)
    return enriched
  } finally {
    if (browser) await browser.close().catch(() => {})
  }
}

// ── Google Maps scrolling + extraction ───────────────────────────────────────
async function scrollAndExtract(
  page: Page,
  onProgress: ProgressCallback,
): Promise<ScrapedBusiness[]> {
  const businesses: ScrapedBusiness[] = []
  const seen = new Set<string>()

  try { await page.waitForSelector('[role="feed"]', { timeout: 10_000 }) } catch { /* ok */ }

  for (let scroll = 0; scroll < 10; scroll++) {
    const items = await page.$$('[role="feed"] > div')

    for (const item of items) {
      try {
        const nameEl = await item.$('a[aria-label]')
        if (!nameEl) continue
        const name = await nameEl.getAttribute('aria-label')
        if (!name || seen.has(name)) continue
        seen.add(name)

        await nameEl.click()
        await page.waitForTimeout(1500)

        const biz = await extractBusinessDetails(page, name)
        if (biz) {
          businesses.push(biz)
          onProgress({
            phase: `Discovered ${businesses.length} businesses…`,
            businessesFound: businesses.length,
            emailsFound: businesses.filter(b => b.email).length,
            phonesFound: businesses.filter(b => b.phone).length,
            currentBusiness: biz.business_name,
          })
          if (businesses.length >= MAX_RESULTS) break
        }
      } catch { /* skip one item */ }
    }

    if (businesses.length >= MAX_RESULTS) break

    try {
      await page.evaluate(() => {
        const feed = document.querySelector('[role="feed"]')
        if (feed) feed.scrollTop += 600
      })
      await page.waitForTimeout(900)
    } catch { break }
  }

  return businesses
}

async function extractBusinessDetails(page: Page, fallbackName: string): Promise<ScrapedBusiness | null> {
  try {
    await page.waitForSelector('h1', { timeout: 5000 })
    const businessName = await page.$eval('h1', el => el.textContent?.trim() || '').catch(() => fallbackName)
    const phone        = await extractPhone(page)
    const website      = await extractWebsite(page)
    const addressData  = await extractAddress(page)
    const category     = await extractCategory(page)

    return {
      business_name:      businessName || fallbackName,
      phone,
      website,
      address:            addressData.address,
      city:               addressData.city,
      state:              addressData.state,
      category,
      email:              null,
      contact_source:     null,
      contact_source_url: null,
      discovery_method:   null,
      confidence_score:   0,
      completeness_score: 0,
      emails:             [],
      phones:             phone ? [phone] : [],
      contact_forms:      [],
      social_profiles:    [],
    }
  } catch { return null }
}

// ── Field extractors ──────────────────────────────────────────────────────────
async function extractPhone(page: Page): Promise<string | null> {
  for (const sel of ['button[data-item-id^="phone"]', '[data-tooltip="Copy phone number"]', 'span[aria-label*="Phone"]']) {
    try {
      const el = await page.$(sel)
      if (!el) continue
      const text      = await el.textContent()
      const ariaLabel = await el.getAttribute('aria-label')
      const raw       = text || ariaLabel || ''
      const phones    = extractPhonesFromText(raw)
      if (phones.length) return phones[0]
    } catch { continue }
  }
  try {
    const text   = await page.evaluate(() => document.querySelector('[role="main"]')?.textContent || '')
    const phones = extractPhonesFromText(text)
    return phones[0] ?? null
  } catch { return null }
}

async function extractWebsite(page: Page): Promise<string | null> {
  for (const sel of [
    'a[data-item-id="authority"]',
    'a[aria-label*="website" i]',
    'a[href*="http"][aria-label*="Website" i]',
  ]) {
    try {
      const el   = await page.$(sel)
      const href = await el?.getAttribute('href')
      if (href && href.startsWith('http') && !href.includes('google.com')) return href
    } catch { continue }
  }
  return null
}

async function extractAddress(page: Page): Promise<{ address: string | null; city: string | null; state: string | null }> {
  for (const sel of ['button[data-item-id="address"]', '[data-tooltip="Copy address"]', 'span[aria-label*="Address"]']) {
    try {
      const el   = await page.$(sel)
      const text = await el?.textContent()
      if (text) return parseAddress(text.trim())
    } catch { continue }
  }
  return { address: null, city: null, state: null }
}

function parseAddress(raw: string) {
  if (!raw) return { address: null, city: null, state: null }
  const parts = raw.split(',').map(p => p.trim())
  if (parts.length >= 3) {
    const stateZip   = parts[parts.length - 1]
    const stateMatch = stateZip.match(/([A-Z]{2})\s+\d{5}/)
    return { address: raw, city: parts[parts.length - 2] || null, state: stateMatch?.[1] || null }
  }
  return { address: raw, city: null, state: null }
}

async function extractCategory(page: Page): Promise<string | null> {
  for (const sel of ['button[jsaction*="category"]', 'span.DkEaL', '[jsaction*="pane.rating.category"]']) {
    try {
      const el   = await page.$(sel)
      const text = await el?.textContent()
      if (text?.trim()) return text.trim()
    } catch { continue }
  }
  return null
}

// ── Enrichment ────────────────────────────────────────────────────────────────
async function enrichAll(
  businesses: ScrapedBusiness[],
  browser: Browser,
  onProgress: ProgressCallback,
): Promise<ScrapedBusiness[]> {
  const enriched = [...businesses]
  let emailsFound = 0

  for (let i = 0; i < enriched.length; i++) {
    const biz = enriched[i]
    if (!biz.website) {
      enriched[i] = applyCompleteness(biz)
      continue
    }

    onProgress({
      phase: `Discovering contacts for ${biz.business_name}…`,
      businessesFound: enriched.length,
      emailsFound,
      phonesFound: enriched.filter(b => b.phone).length,
      currentBusiness: biz.business_name,
    })

    try {
      const [emailHits, { socials, forms }] = await Promise.allSettled([
        withRetry(() => discoverEmails(browser, biz.website!), 1),
        withRetry(() => discoverSocialAndForms(browser, biz.website!), 1),
      ]).then(results => [
        results[0].status === 'fulfilled' ? results[0].value : [],
        results[1].status === 'fulfilled' ? results[1].value : { socials: [], forms: [] },
      ] as [EmailHit[], { socials: SocialHit[]; forms: ContactFormHit[] }])

      const primary = emailHits[0] ?? null
      if (primary) emailsFound++

      enriched[i] = applyCompleteness({
        ...biz,
        email:              primary?.email          ?? null,
        contact_source:     primary?.sourceLabel    ?? null,
        contact_source_url: primary?.sourceUrl      ?? null,
        discovery_method:   primary?.discoveryMethod ?? null,
        confidence_score:   primary?.confidence     ?? 0,
        emails:             emailHits,
        social_profiles:    socials,
        contact_forms:      forms,
      })
    } catch {
      enriched[i] = applyCompleteness(biz)
    }

    await delay(400)
  }

  return enriched
}

function applyCompleteness(biz: ScrapedBusiness): ScrapedBusiness {
  const score = computeCompleteness(biz)
  return { ...biz, completeness_score: score }
}

function computeCompleteness(biz: ScrapedBusiness): number {
  let s = 0
  if (biz.email || biz.emails.length > 0)            s += 25
  if (biz.phone || biz.phones.length > 0)            s += 20
  if (biz.website)                                    s += 15
  if (biz.contact_forms.length > 0)                  s += 20
  if (biz.social_profiles.length > 0)                s += 20
  return Math.min(s, 100)
}

function delay(ms: number) { return new Promise(r => setTimeout(r, ms)) }
