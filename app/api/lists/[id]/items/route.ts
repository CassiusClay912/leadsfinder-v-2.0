import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const { businessIds } = await req.json()
  const rows = (businessIds as string[]).map(bid => ({ list_id: params.id, business_id: bid }))
  const { error } = await supabaseAdmin.from('saved_list_items').upsert(rows, { onConflict: 'list_id,business_id' })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const { businessIds } = await req.json()
  const { error } = await supabaseAdmin.from('saved_list_items').delete()
    .eq('list_id', params.id).in('business_id', businessIds as string[])
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
