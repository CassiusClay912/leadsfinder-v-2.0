import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const sp        = new URL(req.url).searchParams
  const searchId  = sp.get('searchId')
  const listId    = sp.get('listId')
  const page      = parseInt(sp.get('page') || '1')
  const pageSize  = parseInt(sp.get('pageSize') || '20')
  const hasEmail  = sp.get('hasEmail')
  const hasPhone  = sp.get('hasPhone')
  const hasWebsite= sp.get('hasWebsite')
  const hasForm   = sp.get('hasForm')
  const hasSocial = sp.get('hasSocial')
  const minScore  = parseInt(sp.get('minScore') || '0')
  const searchQ   = sp.get('search')
  const sortBy    = sp.get('sortBy') || 'created_at'
  const sortDir   = sp.get('sortDir') || 'desc'

  // Resolve list → business IDs
  let listBusinessIds: string[] | null = null
  if (listId) {
    const { data } = await supabaseAdmin.from('saved_list_items').select('business_id').eq('list_id', listId)
    listBusinessIds = (data ?? []).map(r => r.business_id)
    if (listBusinessIds.length === 0) return NextResponse.json({ data: [], count: 0 })
  }

  let query = supabaseAdmin
    .from('businesses')
    .select(`
      *,
      emails:business_emails(*),
      phones:business_phones(*),
      contact_forms(*),
      social_profiles(*)
    `, { count: 'exact' })

  if (searchId)          query = query.eq('search_id', searchId)
  if (listBusinessIds)   query = query.in('id', listBusinessIds)
  if (hasEmail  === 'true') query = query.not('email', 'is', null)
  if (hasPhone  === 'true') query = query.not('phone', 'is', null)
  if (hasWebsite === 'true') query = query.not('website', 'is', null)
  if (searchQ)           query = query.or(`business_name.ilike.%${searchQ}%,email.ilike.%${searchQ}%`)

  const valid   = ['business_name','email','phone','city','state','created_at','completeness_score']
  const safeSort = valid.includes(sortBy) ? sortBy : 'created_at'
  query = query.order(safeSort, { ascending: sortDir === 'asc' })
  query = query.range((page - 1) * pageSize, page * pageSize - 1)

  const { data, error, count } = await query
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let rows = data ?? []

  // Post-filter: contact form / social / completeness (can't push to SQL easily)
  if (hasForm   === 'true') rows = rows.filter((r: any) => (r.contact_forms?.length ?? 0) > 0)
  if (hasSocial === 'true') rows = rows.filter((r: any) => (r.social_profiles?.length ?? 0) > 0)
  if (minScore  > 0)        rows = rows.filter((r: any) => (r.completeness_score ?? 0) >= minScore)

  return NextResponse.json({ data: rows, count })
}

export async function DELETE(req: NextRequest) {
  const { ids } = await req.json()
  if (!Array.isArray(ids)) return NextResponse.json({ error: 'ids array required' }, { status: 400 })
  const { error } = await supabaseAdmin.from('businesses').delete().in('id', ids)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
