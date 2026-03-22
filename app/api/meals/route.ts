import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase'
import { next7Days } from '@/lib/utils'
import { generateRecommendations } from '@/lib/recommendation-engine'
import { MealType } from '@/lib/types'

const MEAL_TYPES: MealType[] = ['breakfast', 'lunch', 'dinner']

export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = createAdminClient()
  const days = next7Days()

  try {
    // Ensure meal slots exist for next 7 days (parallel)
    await Promise.all(
      days.flatMap((day) =>
        MEAL_TYPES.map((mealType) =>
          supabase
            .from('meal_slots')
            .upsert({ slot_date: day, meal_type: mealType }, { onConflict: 'slot_date,meal_type' })
        )
      )
    )

    // Fetch all slots with details
    const { data: slotsRaw, error: slotsError } = await supabase
      .from('meal_slots')
      .select(`
        *,
        finalized_recipe:recipes(*),
        options:meal_options(
          *,
          recipe:recipes(*),
          votes(*, user:users(id, name, avatar_url))
        ),
        absences(*, user:users(id, name, avatar_url))
      `)
      .in('slot_date', days)
      .order('slot_date', { ascending: true })

    if (slotsError) {
      // Tables may not exist yet — return empty slots
      return NextResponse.json({ slots: [] })
    }

    // Fetch supporting data in parallel
    const [inventoryRes, historyRes, recipesRes, wishlistsRes] = await Promise.all([
      supabase.from('inventory').select('*, vegetable:vegetables(*)'),
      supabase.from('meal_history').select('*').gte('cooked_date', days[0]),
      supabase.from('recipes').select('*, ingredients:recipe_ingredients(*, vegetable:vegetables(*))'),
      supabase.from('wishlists').select('*'),
    ])

    const inventory = inventoryRes.data || []
    const mealHistory = historyRes.data || []
    const allRecipes = recipesRes.data || []
    const wishlists = wishlistsRes.data || []

    // Build enriched slots
    const enrichedSlots = await Promise.all(
      (slotsRaw || []).map(async (slot: any) => {
        // Generate recommendations if no options and recipes exist
        if ((slot.options || []).length === 0 && allRecipes.length > 0) {
          const recommendations = generateRecommendations({
            slotDate: slot.slot_date,
            mealType: slot.meal_type,
            inventory,
            mealHistory,
            recipes: allRecipes,
            wishlists,
          })

          if (recommendations.length > 0) {
            await Promise.all(
              recommendations.map((rec) =>
                supabase.from('meal_options').upsert(
                  {
                    slot_id: slot.id,
                    recipe_id: rec.recipe.id,
                    is_system_suggested: true,
                    suggestion_rank: rec.suggestion_rank,
                    has_expiring_ingredients: rec.has_expiring_ingredients,
                    has_missing_ingredients: rec.has_missing_ingredients,
                    missing_ingredients: rec.missing_ingredients,
                  },
                  { onConflict: 'slot_id,recipe_id' }
                )
              )
            )

            const { data: newOptions } = await supabase
              .from('meal_options')
              .select('*, recipe:recipes(*), votes(*, user:users(id, name, avatar_url))')
              .eq('slot_id', slot.id)
              .order('suggestion_rank', { ascending: true })

            slot.options = newOptions || []
          }
        }

        const absences = slot.absences || []
        const attendingCount = 6 - absences.length

        const enrichedOptions = (slot.options || []).map((opt: any) => {
          const votes = opt.votes || []
          return {
            ...opt,
            vote_count: votes.length,
            voters: votes.map((v: any) => v.user).filter(Boolean),
          }
        })

        return {
          ...slot,
          options: enrichedOptions,
          attending_count: attendingCount,
        }
      })
    )

    return NextResponse.json({ slots: enrichedSlots })
  } catch (err) {
    console.error('Meals API error:', err)
    return NextResponse.json({ slots: [] })
  }
}
