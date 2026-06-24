import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  const [searches, businesses, emails, phones, forms, socials] = await Promise.all([
    supabaseAdmin.from('searches').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('businesses').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('businesses').select('id', { count: 'exact', head: true }).not('email', 'is', null),
    supabaseAdmin.from('businesses').select('id', { count: 'exact', head: true }).not('phone', 'is', null),
    supabaseAdmin.from('contact_forms').select('id', { count: 'exact', head: true }),
    supabaseAdmin.from('social_profiles').select('id', { count: 'exact', head: true }),
  ])

  return NextResponse.json({
    totalSearches:   searches.count   ?? 0,
    totalBusinesses: businesses.count ?? 0,
    totalEmails:     emails.count     ?? 0,
    totalPhones:     phones.count     ?? 0,
    totalForms:      forms.count      ?? 0,
    totalSocials:    socials.count    ?? 0,
  })
}
