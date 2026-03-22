import { Recipe, RecipeIngredient, PortionResult } from './types'

export function calculatePortions(recipe: Recipe, attendees: number): PortionResult[] {
  if (!recipe.ingredients || recipe.ingredients.length === 0) return []

  const multiplier = attendees / recipe.base_servings

  return recipe.ingredients
    .filter((ing) => ing.vegetable_id && !ing.is_optional)
    .map((ing: RecipeIngredient) => ({
      ingredient_name: ing.vegetable?.name || 'Unknown',
      ingredient_hindi: ing.vegetable?.name_hindi,
      quantity: Math.round((ing.quantity_per_serving || 1) * multiplier * 10) / 10,
      unit: ing.unit || 'portions',
    }))
}

export function getServingText(recipe: Recipe, attendees: number): string {
  const multiplier = attendees / recipe.base_servings
  if (multiplier === 1) return `Cook ${recipe.base_servings} servings (standard)`
  return `Cook for ${attendees} people (${multiplier.toFixed(1)}× recipe)`
}
