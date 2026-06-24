import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const searchId = searchParams.get('id')

  if (!searchId) {
    return NextResponse.json({ error: 'searchId required' }, { status: 400 })
  }

  const { data: search, error } = await supabaseAdmin
    .from('searches')
    .select('*')
    .eq('id', searchId)
    .single()

  if (error || !search) {
    return NextResponse.json({ error: 'Search not found' }, { status: 404 })
  }

  return NextResponse.json(search)
}
