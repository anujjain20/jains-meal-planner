import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = createAdminClient()

  // Get all vegetables
  const { data: vegetables } = await supabase
    .from('vegetables')
    .select('*')
    .order('name')

  // Get current inventory
  const { data: inventory } = await supabase
    .from('inventory')
    .select('*, vegetable:vegetables(*), updated_by_user:users!inventory_updated_by_fkey(id,name)')
    .order('updated_at', { ascending: false })

  return NextResponse.json({ vegetables, inventory })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { vegetable_id, quantity, expiry_date, notes } = await req.json()

  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('email', session.user.email)
    .single()

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const { data, error } = await supabase
    .from('inventory')
    .upsert(
      {
        vegetable_id,
        quantity,
        expiry_date,
        notes,
        added_by: user.id,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'vegetable_id' }
    )
    .select()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ success: true, item: data?.[0] })
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const vegetable_id = searchParams.get('vegetable_id')

  if (!vegetable_id) return NextResponse.json({ error: 'Missing vegetable_id' }, { status: 400 })

  const supabase = createAdminClient()

  const { error } = await supabase
    .from('inventory')
    .delete()
    .eq('vegetable_id', vegetable_id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ success: true })
}
