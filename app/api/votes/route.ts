import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { slot_id, option_id } = await req.json()
  if (!slot_id || !option_id) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('email', session.user.email)
    .single()

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  // Check if user already voted this option on this slot (toggle/unvote)
  const { data: existing } = await supabase
    .from('votes')
    .select('id, option_id')
    .eq('slot_id', slot_id)
    .eq('user_id', user.id)
    .single()

  if (existing && existing.option_id === option_id) {
    // Same option tapped again — remove vote
    await supabase.from('votes').delete().eq('id', existing.id)
    return NextResponse.json({ success: true, action: 'unvoted' })
  }

  // New vote or switching vote
  const { error } = await supabase.from('votes').upsert(
    {
      slot_id,
      option_id,
      user_id: user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'slot_id,user_id' }
  )

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ success: true, action: 'voted' })
}
