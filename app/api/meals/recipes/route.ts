import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const mealType = searchParams.get('meal_type')
  const search = searchParams.get('search') || ''

  const supabase = createAdminClient()
  let query = supabase.from('recipes').select('*').order('name')

  if (mealType) {
    query = query.contains('meal_types', [mealType])
  }

  if (search) {
    query = query.or(`name.ilike.%${search}%,name_hindi.ilike.%${search}%,description.ilike.%${search}%`)
  }

  const { data: recipes, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ recipes })
}
