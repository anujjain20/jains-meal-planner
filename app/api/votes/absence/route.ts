import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { slot_id, absent } = await req.json()

  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('email', session.user.email)
    .single()

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  if (absent) {
    await supabase.from('absences').upsert(
      { user_id: user.id, slot_id },
      { onConflict: 'user_id,slot_id' }
    )
  } else {
    await supabase.from('absences').delete().eq('user_id', user.id).eq('slot_id', slot_id)
  }

  return NextResponse.json({ success: true })
}
