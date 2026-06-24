import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const { searchId, listId, fields } = await req.json()

  let query = supabaseAdmin.from('businesses').select(`
    *, emails:business_emails(*), phones:business_phones(*), contact_forms(*), social_profiles(*)
  `)

  if (searchId) {
    query = query.eq('search_id', searchId)
  } else if (listId) {
    const { data: items } = await supabaseAdmin.from('saved_list_items').select('business_id').eq('list_id', listId)
    const ids = (items ?? []).map((i: any) => i.business_id)
    if (!ids.length) return NextResponse.json({ data: [] })
    query = query.in('id', ids)
  }

  const { data, error } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const rows = (data ?? []).map((biz: any) => {
    const row: Record<string, string> = {}
    const f = (fields as string[])

    if (f.includes('business_name'))    row['Business Name']    = biz.business_name ?? ''
    if (f.includes('email')) {
      const all = [...new Set([biz.email, ...(biz.emails ?? []).map((e: any) => e.email)].filter(Boolean))]
      row['Email(s)'] = all.join(', ')
    }
    if (f.includes('phone')) {
      const all = [...new Set([biz.phone, ...(biz.phones ?? []).map((p: any) => p.phone)].filter(Boolean))]
      row['Phone(s)'] = all.join(', ')
    }
    if (f.includes('website'))           row['Website']          = biz.website ?? ''
    if (f.includes('address'))           row['Address']          = biz.address  ?? ''
    if (f.includes('city'))              row['City']             = biz.city     ?? ''
    if (f.includes('state'))             row['State']            = biz.state    ?? ''
    if (f.includes('category'))          row['Category']         = biz.category ?? ''
    if (f.includes('contact_forms'))     row['Contact Forms']    = (biz.contact_forms ?? []).map((x: any) => `${x.form_type}: ${x.form_url}`).join(' | ')
    if (f.includes('social_profiles'))   row['Social Profiles']  = (biz.social_profiles ?? []).map((x: any) => `${x.platform}: ${x.profile_url}`).join(' | ')
    if (f.includes('contact_source'))    row['Contact Source']   = biz.contact_source   ?? ''
    if (f.includes('discovery_method'))  row['Discovery Method'] = biz.discovery_method ?? ''
    if (f.includes('confidence_score'))  row['Confidence']       = String(biz.confidence_score  ?? 0)
    if (f.includes('completeness_score'))row['Completeness']     = String(biz.completeness_score ?? 0)
    return row
  })

  return NextResponse.json({ data: rows })
}
