import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { scrapeGoogleMaps, ScrapedBusiness } from '@/services/scraper/google-maps'

export const maxDuration = 300

export async function POST(req: NextRequest) {
  const { query } = await req.json()
  if (!query?.trim()) return NextResponse.json({ error: 'Query is required' }, { status: 400 })

  const { data: search, error } = await supabaseAdmin
    .from('searches')
    .insert({ query: query.trim(), status: 'running' })
    .select().single()

  if (error || !search) return NextResponse.json({ error: 'Failed to create search' }, { status: 500 })

  runScrapingJob(search.id, query.trim()).catch(console.error)

  return NextResponse.json({ searchId: search.id })
}

async function runScrapingJob(searchId: string, query: string) {
  try {
    const businesses = await scrapeGoogleMaps(query, async (progress) => {
      await supabaseAdmin.from('searches').update({
        total_businesses: progress.businessesFound,
        emails_found:     progress.emailsFound,
        phones_found:     progress.phonesFound,
      }).eq('id', searchId)
    })

    let emailsFound = 0
    let phonesFound = 0

    for (const biz of businesses) {
      if (biz.email)  emailsFound++
      if (biz.phone)  phonesFound++

      // Insert business
      const { data: bizRow, error: bizErr } = await supabaseAdmin.from('businesses').insert({
        search_id:          searchId,
        business_name:      biz.business_name,
        email:              biz.email,
        phone:              biz.phone,
        website:            biz.website,
        address:            biz.address,
        city:               biz.city,
        state:              biz.state,
        category:           biz.category,
        contact_source:     biz.contact_source,
        contact_source_url: biz.contact_source_url,
        discovery_method:   biz.discovery_method,
        confidence_score:   biz.confidence_score,
        completeness_score: biz.completeness_score,
      }).select().single()

      if (bizErr || !bizRow) { console.error('biz insert error', bizErr); continue }

      const bizId = bizRow.id

      // Insert all email hits
      if (biz.emails.length > 0) {
        await supabaseAdmin.from('business_emails').insert(
          biz.emails.map((e, idx) => ({
            business_id:      bizId,
            email:            e.email,
            source_url:       e.sourceUrl,
            source_label:     e.sourceLabel,
            discovery_method: e.discoveryMethod,
            confidence:       e.confidence,
            is_primary:       idx === 0,
          }))
        ).then(r => r.error && console.error('emails insert', r.error))
      }

      // Insert all phone hits
      if (biz.phones.length > 0) {
        await supabaseAdmin.from('business_phones').insert(
          biz.phones.map((p, idx) => ({
            business_id:  bizId,
            phone:        p,
            source_label: 'Business Profile',
            is_primary:   idx === 0,
          }))
        ).then(r => r.error && console.error('phones insert', r.error))
      }

      // Insert contact forms
      if (biz.contact_forms.length > 0) {
        await supabaseAdmin.from('contact_forms').insert(
          biz.contact_forms.map(f => ({
            business_id: bizId,
            form_url:    f.formUrl,
            form_type:   f.formType,
            source_page: f.sourcePage,
          }))
        ).then(r => r.error && console.error('forms insert', r.error))
      }

      // Insert social profiles
      if (biz.social_profiles.length > 0) {
        await supabaseAdmin.from('social_profiles').insert(
          biz.social_profiles.map(s => ({
            business_id:  bizId,
            platform:     s.platform,
            profile_url:  s.profileUrl,
            username:     s.username,
            source_url:   s.sourceUrl,
          }))
        ).then(r => r.error && console.error('socials insert', r.error))
      }
    }

    await supabaseAdmin.from('searches').update({
      status:           'completed',
      total_businesses: businesses.length,
      emails_found:     emailsFound,
      phones_found:     phonesFound,
    }).eq('id', searchId)

  } catch (err) {
    console.error('Scraping error:', err)
    await supabaseAdmin.from('searches').update({ status: 'failed' }).eq('id', searchId)
  }
}
