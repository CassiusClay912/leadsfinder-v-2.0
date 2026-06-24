/**
 * Social Media & Contact Form Discovery
 * Extracts publicly available social profiles and contact forms from website source.
 */
import { Browser } from 'playwright'
import { normalizeUrl } from '@/lib/utils'
import { SocialPlatform, FormType } from '@/types'

export interface SocialHit {
  platform: SocialPlatform
  profileUrl: string
  username: string | null
  sourceUrl: string
}

export interface ContactFormHit {
  formUrl: string
  formType: FormType
  sourcePage: string
}

// ── Platform patterns ────────────────────────────────────────────────────────
const PLATFORM_PATTERNS: { platform: SocialPlatform; regex: RegExp; extract: (m: RegExpMatchArray) => string | null }[] = [
  {
    platform: 'Instagram',
    regex: /(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9_.]+)\/?/gi,
    extract: m => m[1] ? `@${m[1]}` : null,
  },
  {
    platform: 'Facebook',
    regex: /(?:https?:\/\/)?(?:www\.)?facebook\.com\/(?!sharer|share|dialog|plugins)([A-Za-z0-9._-]+)\/?/gi,
    extract: m => m[1] || null,
  },
  {
    platform: 'LinkedIn',
    regex: /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/(?:company|in|pub)\/([A-Za-z0-9_-]+)\/?/gi,
    extract: m => m[1] || null,
  },
  {
    platform: 'TikTok',
    regex: /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@([A-Za-z0-9_.]+)\/?/gi,
    extract: m => m[1] ? `@${m[1]}` : null,
  },
  {
    platform: 'X',
    regex: /(?:https?:\/\/)?(?:www\.)?(?:twitter|x)\.com\/([A-Za-z0-9_]+)\/?/gi,
    extract: m => m[1] ? `@${m[1]}` : null,
  },
  {
    platform: 'YouTube',
    regex: /(?:https?:\/\/)?(?:www\.)?youtube\.com\/(?:@|c\/|channel\/|user\/)?([A-Za-z0-9_-]+)\/?/gi,
    extract: m => m[1] || null,
  },
  {
    platform: 'Pinterest',
    regex: /(?:https?:\/\/)?(?:www\.)?pinterest\.com\/([A-Za-z0-9_]+)\/?/gi,
    extract: m => m[1] || null,
  },
  {
    platform: 'Threads',
    regex: /(?:https?:\/\/)?(?:www\.)?threads\.net\/@([A-Za-z0-9_.]+)\/?/gi,
    extract: m => m[1] ? `@${m[1]}` : null,
  },
  {
    platform: 'WhatsApp',
    regex: /(?:https?:\/\/)?(?:api\.whatsapp\.com\/send|wa\.me)\/(?:\?phone=)?([0-9+]+)/gi,
    extract: m => m[1] || null,
  },
  {
    platform: 'Telegram',
    regex: /(?:https?:\/\/)?(?:t\.me|telegram\.me)\/([A-Za-z0-9_]+)\/?/gi,
    extract: m => m[1] || null,
  },
]

// ── Contact form keyword patterns ─────────────────────────────────────────────
const FORM_KEYWORDS: { keywords: string[]; type: FormType }[] = [
  { keywords: ['book-appointment','book-now','booking','schedule','reserve'],  type: 'Book Appointment' },
  { keywords: ['request-quote','get-quote','quote','pricing-request'],         type: 'Request Quote'    },
  { keywords: ['consultation','free-consultation','consult'],                  type: 'Consultation'     },
  { keywords: ['support','help-desk','helpdesk','ticket'],                     type: 'Support'          },
  { keywords: ['inquiry','enquiry','inquire','enquire'],                       type: 'Inquiry'          },
  { keywords: ['contact','contact-us','reach-us','get-in-touch'],             type: 'Contact'          },
  { keywords: ['lead','get-started','start','free-trial'],                     type: 'Lead'             },
]

// ── Main entry ────────────────────────────────────────────────────────────────
export async function discoverSocialAndForms(
  browser: Browser,
  websiteUrl: string
): Promise<{ socials: SocialHit[]; forms: ContactFormHit[] }> {
  const url = normalizeUrl(websiteUrl)
  let baseUrl: string
  try {
    baseUrl = new URL(url).origin
  } catch {
    return { socials: [], forms: [] }
  }

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    viewport: { width: 1280, height: 900 },
    ignoreHTTPSErrors: true,
  })
  context.setDefaultTimeout(12_000)
  context.setDefaultNavigationTimeout(18_000)

  const page = await context.newPage()
  const allSocials: SocialHit[]    = []
  const allForms: ContactFormHit[] = []
  const seenSocial = new Set<string>()
  const seenForms  = new Set<string>()

  const pagesToCheck = [
    url,
    `${baseUrl}/contact`,
    `${baseUrl}/contact-us`,
    `${baseUrl}/about`,
    `${baseUrl}/about-us`,
  ]

  try {
    for (const pageUrl of pagesToCheck) {
      try {
        await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: 10_000 })
        await page.waitForTimeout(600)

        const { html, links } = await page.evaluate(() => ({
          html:  document.documentElement.innerHTML,
          links: Array.from(document.querySelectorAll('a[href]'))
                   .map(a => ({ href: (a as HTMLAnchorElement).href, text: (a as HTMLAnchorElement).innerText })),
        }))

        // ── Extract socials from HTML ──────────────────────────────────────
        for (const { platform, regex, extract } of PLATFORM_PATTERNS) {
          regex.lastIndex = 0
          let match: RegExpMatchArray | null
          while ((match = regex.exec(html)) !== null) {
            const profileUrl = match[0].startsWith('http') ? match[0] : `https://${match[0]}`
            const cleanUrl   = profileUrl.split('?')[0].replace(/\/$/, '')
            if (seenSocial.has(cleanUrl)) continue
            // Skip own-domain false positives
            if (cleanUrl.includes('facebook.com/sharer') ||
                cleanUrl.includes('facebook.com/dialog') ||
                cleanUrl.includes('intent/tweet')) continue
            seenSocial.add(cleanUrl)
            allSocials.push({
              platform,
              profileUrl: cleanUrl,
              username:   extract(match),
              sourceUrl:  pageUrl,
            })
          }
        }

        // ── Extract contact forms from links ───────────────────────────────
        for (const { href, text } of links) {
          if (!href || href === '#' || href.startsWith('mailto:') || href.startsWith('tel:')) continue
          if (seenForms.has(href)) continue

          const hrefLower = href.toLowerCase()
          const textLower = text.toLowerCase()

          for (const { keywords, type } of FORM_KEYWORDS) {
            const matched = keywords.some(k => hrefLower.includes(k) || textLower.includes(k))
            if (matched) {
              // Verify it's an internal or relevant external page
              const isInternal = href.startsWith(baseUrl) || href.startsWith('/')
              if (isInternal || href.startsWith('http')) {
                seenForms.add(href)
                allForms.push({ formUrl: href, formType: type, sourcePage: pageUrl })
                break
              }
            }
          }
        }
      } catch { /* skip this page */ }
    }
  } finally {
    await context.close().catch(() => {})
  }

  return {
    socials: allSocials,
    forms:   dedupeFormsByType(allForms),
  }
}

function dedupeFormsByType(forms: ContactFormHit[]): ContactFormHit[] {
  // Keep highest-priority form per type
  const seen = new Map<FormType, ContactFormHit>()
  for (const f of forms) {
    if (!seen.has(f.formType)) seen.set(f.formType, f)
  }
  return [...seen.values()]
}
