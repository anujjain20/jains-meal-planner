import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { slot_id, recipe_id } = await req.json()
  if (!slot_id || !recipe_id) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('email', session.user.email)
    .single()

  const { error } = await supabase.from('meal_options').upsert(
    {
      slot_id,
      recipe_id,
      suggested_by_user_id: user?.id,
      is_system_suggested: false,
      has_expiring_ingredients: false,
      has_missing_ingredients: false,
    },
    { onConflict: 'slot_id,recipe_id' }
  )

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ success: true })
}
