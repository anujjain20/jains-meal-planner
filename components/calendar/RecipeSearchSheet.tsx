'use client'

import { useState, useEffect } from 'react'
import { Search } from 'lucide-react'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Badge } from '@/components/ui/Badge'
import type { MealType, Recipe } from '@/lib/types'

interface RecipeSearchSheetProps {
  open: boolean
  onClose: () => void
  slotId?: string
  slotDate: string
  mealType: MealType
  onSelect: (recipeId: string) => void
}

export function RecipeSearchSheet({ open, onClose, mealType, onSelect }: RecipeSearchSheetProps) {
  const [search, setSearch] = useState('')
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    fetch(`/api/meals/recipes?meal_type=${mealType}&search=${encodeURIComponent(search)}`)
      .then((r) => r.json())
      .then((data) => setRecipes(data.recipes || []))
      .finally(() => setLoading(false))
  }, [open, search, mealType])

  return (
    <BottomSheet open={open} onClose={onClose} title="Suggest a Meal">
      <div className="p-4 space-y-3">
        {/* Search */}
        <div className="flex items-center gap-2 bg-surface rounded-xl px-3 py-2 border border-gray-200">
          <Search size={16} className="text-text-secondary flex-shrink-0" />
          <input
            type="text"
            placeholder="Search recipes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-sm bg-transparent outline-none text-text-primary placeholder:text-text-secondary"
            autoFocus
          />
        </div>

        {/* Results */}
        <div className="space-y-2 pb-4">
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 skeleton rounded-xl" />
            ))
          ) : recipes.length === 0 ? (
            <p className="text-center text-text-secondary text-sm py-8">No recipes found</p>
          ) : (
            recipes.map((recipe) => (
              <button
                key={recipe.id}
                onClick={() => onSelect(recipe.id)}
                className="w-full text-left p-3 bg-gray-50 hover:bg-primary/5 border border-gray-100 hover:border-primary/30 rounded-xl transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-text-primary">{recipe.name}</p>
                    {recipe.name_hindi && (
                      <p className="text-[11px] text-text-secondary">{recipe.name_hindi}</p>
                    )}
                    <div className="flex flex-wrap gap-1 mt-1">
                      {recipe.tags?.slice(0, 3).map((tag) => (
                        <Badge key={tag} variant="tag">{tag}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="text-[11px] text-text-secondary">
                      {recipe.prep_time_minutes && recipe.cook_time_minutes
                        ? `${recipe.prep_time_minutes + recipe.cook_time_minutes}m`
                        : ''}
                    </span>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </BottomSheet>
  )
}
