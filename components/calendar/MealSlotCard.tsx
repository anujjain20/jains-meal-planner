'use client'

import { useState } from 'react'
import { Plus, Check } from 'lucide-react'
import { motion } from 'framer-motion'
import { Badge } from '@/components/ui/Badge'
import { RecipeSearchSheet } from '@/components/calendar/RecipeSearchSheet'
import { getMealEmoji, getMealLabel, cn } from '@/lib/utils'
import type { MealSlotWithDetails, MealType } from '@/lib/types'

interface MealSlotCardProps {
  slot?: MealSlotWithDetails
  slotDate: string
  mealType: MealType
  isPast: boolean
  currentUserId: string
  onVote: (slotId: string, optionId: string) => void
  onAbsence: (slotId: string, isAbsent: boolean) => void
  onSuggestMeal: (slotId: string, recipeId: string) => void
}

export function MealSlotCard({
  slot,
  slotDate,
  mealType,
  isPast,
  currentUserId,
  onVote,
  onAbsence,
  onSuggestMeal,
}: MealSlotCardProps) {
  const [showSuggest, setShowSuggest] = useState(false)
  const emoji = getMealEmoji(mealType)
  const label = getMealLabel(mealType)

  const isAbsent = slot?.absences?.some((a) => a.user_id === currentUserId) ?? false
  const attendingCount = slot?.attending_count ?? 6
  const totalCount = 6

  const currentUserVotedOptionId = slot?.options
    ?.flatMap((o) => o.voters || [])
    ?.find((v) => v.id === currentUserId)
    ? slot.options.find((o) => o.voters?.some((v) => v.id === currentUserId))?.id
    : undefined

  const maxVotes = Math.max(...(slot?.options?.map((o) => o.vote_count ?? 0) ?? [1]), 1)

  return (
    <div className={cn('bg-card rounded-2xl border overflow-hidden', isPast ? 'border-gray-100 opacity-70' : 'border-gray-100 shadow-sm')}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-gray-50 to-white border-b border-gray-50">
        <div className="flex items-center gap-2">
          <span className="text-xl">{emoji}</span>
          <span className="font-semibold text-text-primary text-sm">{label}</span>
          {isPast && <span className="text-[10px] text-text-secondary bg-gray-100 px-2 py-0.5 rounded-full">Past</span>}
          {slot?.finalized_recipe_id && (
            <span className="text-[10px] text-green-700 bg-green-50 border border-green-100 px-2 py-0.5 rounded-full font-medium">
              ✓ Decided
            </span>
          )}
        </div>

        {/* Attendance */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-text-secondary">{attendingCount}/{totalCount}</span>
          {!isPast && slot && (
            <button
              onClick={() => onAbsence(slot.id, !isAbsent)}
              className={cn(
                'text-[11px] px-2.5 py-1 rounded-full border transition-all font-medium',
                isAbsent
                  ? 'bg-danger/10 border-danger/30 text-red-600'
                  : 'bg-gray-50 border-gray-200 text-text-secondary hover:bg-gray-100'
              )}
            >
              {isAbsent ? '✗ Absent' : 'Attending'}
            </button>
          )}
        </div>
      </div>

      {/* Finalized Recipe */}
      {slot?.finalized_recipe && (
        <div className="px-4 py-3 bg-success/5 border-b border-green-50">
          <p className="text-sm font-semibold text-green-800">
            🍽️ {slot.finalized_recipe.name}
          </p>
          {slot.finalized_recipe.name_hindi && (
            <p className="text-xs text-green-600">{slot.finalized_recipe.name_hindi}</p>
          )}
        </div>
      )}

      {/* Options / Voting */}
      <div className="p-3 space-y-2">
        {!slot ? (
          <div className="text-center py-6 text-text-secondary text-sm space-y-1">
            <p className="text-2xl">🍽️</p>
            <p className="font-medium">No meal planned</p>
            <p className="text-xs">Tap below to suggest something</p>
          </div>
        ) : slot.options.length === 0 ? (
          <div className="text-center py-6 text-text-secondary text-sm space-y-1">
            <p className="text-2xl">💭</p>
            <p className="font-medium">No suggestions yet</p>
            <p className="text-xs">Be the first to suggest a meal!</p>
          </div>
        ) : (
          slot.options.map((option) => {
            const isVoted = option.id === currentUserVotedOptionId
            const votePercent = Math.round(((option.vote_count ?? 0) / maxVotes) * 100)

            return (
              <motion.button
                key={option.id}
                whileTap={{ scale: 0.98 }}
                disabled={isPast}
                onClick={() => !isPast && onVote(slot.id, option.id)}
                className={cn(
                  'w-full text-left p-3 rounded-xl border transition-all relative overflow-hidden',
                  isVoted
                    ? 'border-primary/40 bg-primary/5'
                    : 'border-gray-100 bg-gray-50/50 hover:border-gray-200'
                )}
              >
                {/* Progress bar background */}
                <div
                  className="absolute inset-0 bg-primary/8 rounded-xl transition-all duration-500"
                  style={{ width: `${votePercent}%` }}
                />

                <div className="relative">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-medium text-text-primary truncate">
                          {option.recipe?.name}
                        </span>
                        {isVoted && <Check size={14} className="text-primary flex-shrink-0" />}
                        {isVoted && <span className="text-[10px] text-primary/60">tap to unvote</span>}
                      </div>
                      {option.recipe?.name_hindi && (
                        <p className="text-[11px] text-text-secondary">{option.recipe.name_hindi}</p>
                      )}
                      {/* Badges */}
                      <div className="flex flex-wrap gap-1 mt-1">
                        {option.has_expiring_ingredients && (
                          <Badge variant="expiring">🔴 Expiring soon</Badge>
                        )}
                        {option.has_missing_ingredients && (
                          <Badge variant="missing">
                            🛒 Missing: {option.missing_ingredients?.slice(0, 2).join(', ')}
                          </Badge>
                        )}
                        {option.recipe?.tags?.slice(0, 2).map((tag) => (
                          <Badge key={tag} variant="tag">{tag}</Badge>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-col items-end flex-shrink-0">
                      <span className="text-sm font-semibold text-text-primary">
                        {option.vote_count ?? 0}
                      </span>
                      <span className="text-[10px] text-text-secondary">votes</span>
                    </div>
                  </div>
                </div>
              </motion.button>
            )
          })
        )}

        {/* Suggest button */}
        {!isPast && slot && (
          <button
            onClick={() => setShowSuggest(true)}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-gray-200 text-sm text-text-secondary hover:border-primary hover:text-primary transition-colors"
          >
            <Plus size={16} />
            Suggest a meal
          </button>
        )}

        {/* Create slot trigger if no slot */}
        {!slot && !isPast && (
          <button
            onClick={() => setShowSuggest(true)}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-primary/10 text-primary text-sm font-medium"
          >
            <Plus size={16} />
            Add first suggestion
          </button>
        )}
      </div>

      {/* Suggest Sheet */}
      <RecipeSearchSheet
        open={showSuggest}
        onClose={() => setShowSuggest(false)}
        slotId={slot?.id}
        slotDate={slotDate}
        mealType={mealType}
        onSelect={(recipeId) => {
          if (slot) {
            onSuggestMeal(slot.id, recipeId)
          }
          setShowSuggest(false)
        }}
      />
    </div>
  )
}
