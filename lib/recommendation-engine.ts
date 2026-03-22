import { Recipe, InventoryItem, MealHistory, MealType, RecommendationResult, WishlistItem } from './types'
import { differenceInDays, parseISO } from 'date-fns'

interface RecommendationInput {
  slotDate: string
  mealType: MealType
  inventory: InventoryItem[]
  mealHistory: MealHistory[]
  recipes: Recipe[]
  wishlists: WishlistItem[]
}

export function generateRecommendations(input: RecommendationInput): RecommendationResult[] {
  const { slotDate, mealType, inventory, mealHistory, recipes, wishlists } = input

  // Filter recipes by meal type
  const eligibleRecipes = recipes.filter((r) => r.meal_types.includes(mealType))

  // Build inventory map: vegetable_id → item
  const inventoryMap = new Map<string, InventoryItem>()
  for (const item of inventory) {
    inventoryMap.set(item.vegetable_id, item)
  }

  // Build wishlist count map: recipe_id → count of users who wishlisted
  const wishlistCountMap = new Map<string, number>()
  for (const w of wishlists) {
    if (!w.is_fulfilled) {
      wishlistCountMap.set(w.recipe_id, (wishlistCountMap.get(w.recipe_id) || 0) + 1)
    }
  }

  // Build recently cooked map: recipe_id → last cooked date
  const recentlyCooked = new Map<string, string>()
  for (const h of mealHistory) {
    if (h.recipe_id) {
      const existing = recentlyCooked.get(h.recipe_id)
      if (!existing || h.cooked_date > existing) {
        recentlyCooked.set(h.recipe_id, h.cooked_date)
      }
    }
  }

  const today = parseISO(slotDate)

  const scored: RecommendationResult[] = eligibleRecipes.map((recipe) => {
    let score = 50 // base score

    const ingredients = recipe.ingredients || []
    let hasExpiring = false
    let hasMissing = false
    const missingList: string[] = []

    for (const ing of ingredients) {
      if (!ing.vegetable_id || ing.is_optional) continue

      const inventoryItem = inventoryMap.get(ing.vegetable_id)

      if (!inventoryItem) {
        hasMissing = true
        missingList.push(ing.vegetable?.name || 'Unknown')
        score -= 15
      } else {
        // Check expiry
        const expiryDate = parseISO(inventoryItem.expiry_date)
        const daysUntilExpiry = differenceInDays(expiryDate, today)

        if (daysUntilExpiry <= 2 && daysUntilExpiry >= 0) {
          hasExpiring = true
          score += 30 // Boost for using expiring ingredients
        } else if (daysUntilExpiry < 0) {
          // Expired
          hasMissing = true
          missingList.push(`${ing.vegetable?.name || 'Unknown'} (expired)`)
          score -= 10
        }

        // Quantity bonus
        if (inventoryItem.quantity === 'high') score += 5
        else if (inventoryItem.quantity === 'medium') score += 2
        else if (inventoryItem.quantity === 'low') score -= 5
      }
    }

    // Full availability bonus
    if (!hasMissing) score += 20

    // Wishlist alignment
    const wishlistCount = wishlistCountMap.get(recipe.id) || 0
    score += wishlistCount * 10

    // Recency penalty
    const lastCooked = recentlyCooked.get(recipe.id)
    if (lastCooked) {
      const lastCookedDate = parseISO(lastCooked)
      const daysSince = differenceInDays(today, lastCookedDate)
      if (daysSince < 3) score -= 40
      else if (daysSince < 5) score -= 20
      else if (daysSince < 7) score -= 10
    }

    return {
      recipe,
      suggestion_rank: 0,
      score,
      has_expiring_ingredients: hasExpiring,
      has_missing_ingredients: hasMissing,
      missing_ingredients: missingList,
      wishlist_count: wishlistCount,
    }
  })

  // Sort by score descending
  scored.sort((a, b) => b.score - a.score)

  // Assign ranks and return top 3
  return scored.slice(0, 3).map((result, index) => ({
    ...result,
    suggestion_rank: index + 1,
  }))
}
