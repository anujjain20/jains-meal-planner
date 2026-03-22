import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('email', session.user.email)
    .single()

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  // My wishlist
  const { data: myWishlist } = await supabase
    .from('wishlists')
    .select('*, recipe:recipes(*)')
    .eq('user_id', user.id)
    .order('priority', { ascending: false })
    .order('added_at', { ascending: false })

  // Family wishlist (recipes wishlisted by 2+ members)
  const { data: allWishlists } = await supabase
    .from('wishlists')
    .select('*, recipe:recipes(*), user:users(id, name, avatar_url)')
    .eq('is_fulfilled', false)

  // Group by recipe_id
  const familyMap = new Map<string, { recipe: any; users: any[]; count: number }>()
  for (const w of (allWishlists || [])) {
    const existing = familyMap.get(w.recipe_id)
    if (existing) {
      existing.users.push(w.user)
      existing.count++
    } else {
      familyMap.set(w.recipe_id, { recipe: w.recipe, users: [w.user], count: 1 })
    }
  }

  const familyWishlist = Array.from(familyMap.values())
    .filter((f) => f.count >= 2)
    .sort((a, b) => b.count - a.count)

  return NextResponse.json({ myWishlist, familyWishlist })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { recipe_id, priority, note } = await req.json()

  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('email', session.user.email)
    .single()

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const { error } = await supabase.from('wishlists').upsert(
    { user_id: user.id, recipe_id, priority: priority || 3, note: note || null },
    { onConflict: 'user_id,recipe_id' }
  )

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ success: true })
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const recipe_id = searchParams.get('recipe_id')

  const supabase = createAdminClient()

  const { data: user } = await supabase
    .from('users')
    .select('id')
    .eq('email', session.user.email)
    .single()

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  await supabase.from('wishlists').delete().eq('user_id', user.id).eq('recipe_id', recipe_id)

  return NextResponse.json({ success: true })
}
