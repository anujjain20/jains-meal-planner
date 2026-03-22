import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'
import { subDays, format } from 'date-fns'

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const days = parseInt(searchParams.get('days') || '30')
  const page = parseInt(searchParams.get('page') || '1')
  const limit = 20

  const since = format(subDays(new Date(), days), 'yyyy-MM-dd')
  const supabase = createAdminClient()

  const { data: history, count } = await supabase
    .from('meal_history')
    .select('*, recipe:recipes(*)', { count: 'exact' })
    .gte('cooked_date', since)
    .order('cooked_date', { ascending: false })
    .range((page - 1) * limit, page * limit - 1)

  // Analytics
  const { data: allHistory } = await supabase
    .from('meal_history')
    .select('*, recipe:recipes(*, ingredients:recipe_ingredients(vegetable_id, vegetable:vegetables(name)))')
    .gte('cooked_date', since)

  // Top meals
  const mealCount = new Map<string, { name: string; count: number }>()
  for (const h of (allHistory || [])) {
    if (!h.recipe_id) continue
    const ex = mealCount.get(h.recipe_id)
    if (ex) ex.count++
    else mealCount.set(h.recipe_id, { name: h.recipe?.name || 'Unknown', count: 1 })
  }
  const topMeals = Array.from(mealCount.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // Vegetable usage
  const vegCount = new Map<string, number>()
  for (const h of (allHistory || [])) {
    for (const ing of (h.recipe?.ingredients || [])) {
      if (ing.vegetable?.name) {
        vegCount.set(ing.vegetable.name, (vegCount.get(ing.vegetable.name) || 0) + 1)
      }
    }
  }
  const vegUsage = Array.from(vegCount.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // Category breakdown
  const categoryMap: Record<string, number> = {}
  for (const h of (allHistory || [])) {
    const tags = h.recipe?.tags || []
    const cat = tags.includes('dal') ? 'Dal'
      : tags.includes('curry') ? 'Curry'
      : tags.includes('dry sabzi') ? 'Dry Sabzi'
      : tags.includes('rice') ? 'Rice'
      : tags.includes('breakfast') ? 'Breakfast'
      : 'Other'
    categoryMap[cat] = (categoryMap[cat] || 0) + 1
  }
  const categoryBreakdown = Object.entries(categoryMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)

  return NextResponse.json({
    history,
    total: count,
    analytics: { topMeals, vegUsage, categoryBreakdown },
  })
}
