'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { format, parseISO, isToday, isBefore, startOfDay } from 'date-fns'
import { RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { MealSlotCard } from '@/components/calendar/MealSlotCard'
import { MealSlotSkeleton } from '@/components/ui/Skeleton'
import { next7Days } from '@/lib/utils'
import type { MealSlotWithDetails } from '@/lib/types'

const MEAL_TYPES = ['breakfast', 'lunch', 'dinner'] as const

export default function CalendarPage() {
  const { data: session } = useSession()
  const [slots, setSlots] = useState<Record<string, Record<string, MealSlotWithDetails>>>({})
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [selectedDay, setSelectedDay] = useState(0)
  const days = next7Days()
  const fetchSlots = async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true)
    try {
      const res = await fetch('/api/meals?days=7')
      const data = await res.json()
      if (data.slots) {
        const indexed: Record<string, Record<string, MealSlotWithDetails>> = {}
        for (const slot of data.slots) {
          if (!indexed[slot.slot_date]) indexed[slot.slot_date] = {}
          indexed[slot.slot_date][slot.meal_type] = slot
        }
        setSlots(indexed)
      }
    } catch {
      toast.error('Failed to load meals')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchSlots()
  }, [])

  const handleVote = async (slotId: string, optionId: string) => {
    try {
      const res = await fetch('/api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot_id: slotId, option_id: optionId }),
      })
      if (!res.ok) throw new Error()
      const data = await res.json()
      await fetchSlots()
      toast.success(data.action === 'unvoted' ? 'Vote removed' : 'Vote saved! 🗳️')
    } catch {
      toast.error('Could not save vote')
    }
  }

  const handleAbsence = async (slotId: string, isAbsent: boolean) => {
    try {
      const res = await fetch('/api/votes/absence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot_id: slotId, absent: isAbsent }),
      })
      if (!res.ok) throw new Error()
      await fetchSlots()
      toast.success(isAbsent ? "Marked absent 👋" : "You're back! 🎉")
    } catch {
      toast.error('Could not update attendance')
    }
  }

  const handleSuggestMeal = async (slotId: string, recipeId: string) => {
    try {
      const res = await fetch('/api/meals/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot_id: slotId, recipe_id: recipeId }),
      })
      if (!res.ok) throw new Error()
      await fetchSlots()
      toast.success('Suggestion added! 🍽️')
    } catch {
      toast.error('Could not add suggestion')
    }
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="bg-card px-4 pt-12 pb-3 sticky top-0 z-10 border-b border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold text-text-primary">Meal Calendar</h1>
            <p className="text-xs text-text-secondary">
              {format(new Date(), 'EEEE, d MMMM yyyy')} · IST
            </p>
          </div>
          <button
            onClick={() => fetchSlots(true)}
            disabled={refreshing}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <RefreshCw size={18} className={`text-text-secondary ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {/* Day Tabs */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1 -mx-1 px-1">
          {days.map((day, index) => {
            const date = parseISO(day)
            const isSelected = index === selectedDay
            const isTodayDate = isToday(date)
            return (
              <button
                key={day}
                onClick={() => setSelectedDay(index)}
                className={`flex-shrink-0 flex flex-col items-center px-3 py-1.5 rounded-xl text-xs transition-all ${
                  isSelected
                    ? 'bg-primary text-white font-semibold'
                    : 'text-text-secondary hover:bg-gray-100'
                }`}
              >
                <span className="text-[10px] uppercase">{format(date, 'EEE')}</span>
                <span className={`text-base font-bold ${isSelected ? '' : isTodayDate ? 'text-primary' : ''}`}>
                  {format(date, 'd')}
                </span>
                {isTodayDate && !isSelected && (
                  <span className="w-1 h-1 bg-primary rounded-full" />
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Meal Slots for Selected Day */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {loading ? (
          <>
            <MealSlotSkeleton />
            <MealSlotSkeleton />
            <MealSlotSkeleton />
          </>
        ) : (
          MEAL_TYPES.map((mealType) => {
            const dayKey = days[selectedDay]
            const slot = slots[dayKey]?.[mealType]
            const isPast = isBefore(parseISO(dayKey), startOfDay(new Date())) &&
              !isToday(parseISO(dayKey))

            return (
              <MealSlotCard
                key={`${dayKey}-${mealType}`}
                slot={slot}
                slotDate={dayKey}
                mealType={mealType}
                isPast={isPast}
                currentUserId={session?.user?.id || ''}
                onVote={handleVote}
                onAbsence={handleAbsence}
                onSuggestMeal={handleSuggestMeal}
              />
            )
          })
        )}
        <div className="h-4" />
      </div>
    </div>
  )
}
