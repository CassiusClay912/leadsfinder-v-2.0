// ─── Enums / literals ───────────────────────────────────────────────────────
export type SearchStatus = 'pending' | 'running' | 'completed' | 'failed'

export type ContactSource =
  | 'Business Profile'
  | 'Website'
  | 'Contact Page'
  | 'About Page'
  | 'Footer'
  | 'Privacy Policy'
  | 'Terms of Service'
  | 'Sitemap'
  | 'FAQ'
  | 'Search Engine'
  | 'Internal Search'

export type SocialPlatform =
  | 'Instagram'
  | 'Facebook'
  | 'LinkedIn'
  | 'TikTok'
  | 'X'
  | 'YouTube'
  | 'Pinterest'
  | 'Threads'
  | 'WhatsApp'
  | 'Telegram'

export type FormType =
  | 'Contact'
  | 'Inquiry'
  | 'Support'
  | 'Request Quote'
  | 'Book Appointment'
  | 'Consultation'
  | 'Lead'
  | 'Other'

// ─── Database rows ───────────────────────────────────────────────────────────
export interface Search {
  id: string
  query: string
  status: SearchStatus
  total_businesses: number
  emails_found: number
  phones_found: number
  created_at: string
}

export interface Business {
  id: string
  search_id: string
  business_name: string
  email: string | null           // primary / legacy field
  phone: string | null           // primary / legacy field
  website: string | null
  address: string | null
  city: string | null
  state: string | null
  category: string | null
  contact_source: ContactSource | null
  contact_source_url: string | null
  discovery_method: string | null
  confidence_score: number
  completeness_score: number
  created_at: string
  updated_at: string
  // joined relations (optional)
  emails?: BusinessEmail[]
  phones?: BusinessPhone[]
  contact_forms?: ContactForm[]
  social_profiles?: SocialProfile[]
}

export interface BusinessEmail {
  id: string
  business_id: string
  email: string
  source_url: string | null
  source_label: string | null
  discovery_method: string | null
  confidence: number
  is_primary: boolean
  created_at: string
}

export interface BusinessPhone {
  id: string
  business_id: string
  phone: string
  source_label: string | null
  is_primary: boolean
  created_at: string
}

export interface ContactForm {
  id: string
  business_id: string
  form_url: string
  form_type: FormType
  source_page: string | null
  created_at: string
}

export interface SocialProfile {
  id: string
  business_id: string
  platform: SocialPlatform
  profile_url: string
  username: string | null
  source_url: string | null
  created_at: string
}

export interface SavedList {
  id: string
  name: string
  created_at: string
  updated_at: string
  item_count?: number
}

export interface SavedListItem {
  id: string
  list_id: string
  business_id: string
  created_at: string
  business?: Business
}

// ─── Progress / UI ──────────────────────────────────────────────────────────
export interface SearchProgress {
  searchId: string
  status: SearchStatus
  phase: string
  businessesFound: number
  emailsFound: number
  phonesFound: number
  currentBusiness?: string
  error?: string
}

export interface DashboardMetrics {
  totalSearches: number
  totalBusinesses: number
  totalEmails: number
  totalPhones: number
}

export interface ExportField {
  key: string
  label: string
  selected: boolean
}

// ─── Scoring ─────────────────────────────────────────────────────────────────
export type QualityScore = 1 | 2 | 3 | 4 | 5

export function getQualityScore(business: Business): QualityScore {
  const hasEmail   = !!(business.email || (business.emails && business.emails.length > 0))
  const hasPhone   = !!(business.phone || (business.phones && business.phones.length > 0))
  const hasWebsite = !!business.website
  if (hasEmail && hasPhone && hasWebsite) return 5
  if (hasPhone && hasWebsite)             return 4
  if (hasEmail || hasPhone)               return 3
  if (hasWebsite)                         return 2
  return 1
}

export function getCompletenessScore(business: Business): number {
  let score = 0
  if (business.email || (business.emails?.length ?? 0) > 0)               score += 25
  if (business.phone || (business.phones?.length ?? 0) > 0)               score += 20
  if (business.website)                                                     score += 15
  if ((business.contact_forms?.length ?? 0) > 0)                          score += 20
  if ((business.social_profiles?.length ?? 0) > 0)                        score += 20
  return Math.min(score, 100)
}
