import { supabaseAdmin } from '@/lib/supabase'
import { scrapeGoogleMaps, ScrapeProgress } from './scraper/google-maps'

type ProgressCallback = (progress: ScrapeProgress & { searchId: string }) => void

export async function runSearch(query: string, onProgress: ProgressCallback): Promise<string> {
  // Create search record
  const { data: search, error: searchError } = await supabaseAdmin
    .from('searches')
    .insert({ query, status: 'running' })
    .select()
    .single()

  if (searchError || !search) {
    throw new Error('Failed to create search record')
  }

  const searchId = search.id

  try {
    const businesses = await scrapeGoogleMaps(query, (progress) => {
      onProgress({ ...progress, searchId })
    })

    // Insert businesses into DB
    let emailsFound = 0
    let phonesFound = 0

    for (const business of businesses) {
      if (business.email) emailsFound++
      if (business.phone) phonesFound++

      await supabaseAdmin.from('businesses').insert({
        search_id: searchId,
        business_name: business.business_name,
        email: business.email,
        phone: business.phone,
        website: business.website,
        address: business.address,
        city: business.city,
        state: business.state,
        category: business.category,
        contact_source: business.contact_source
      })
    }

    // Update search record
    await supabaseAdmin.from('searches').update({
      status: 'completed',
      total_businesses: businesses.length,
      emails_found: emailsFound,
      phones_found: phonesFound
    }).eq('id', searchId)

    return searchId
  } catch (err) {
    await supabaseAdmin.from('searches').update({ status: 'failed' }).eq('id', searchId)
    throw err
  }
}
