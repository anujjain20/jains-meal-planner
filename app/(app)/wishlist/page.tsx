'use client'

import { useState, useEffect } from 'react'
import { Plus, Star, Users, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/utils'
import type { WishlistItem, Recipe } from '@/lib/types'

type Tab = 'mine' | 'family'

interface FamilyWishItem {
  recipe: Recipe
  users: { id: string; name: string; avatar_url?: string }[]
  count: number
}

export default function WishlistPage() {
  const [tab, setTab] = useState<Tab>('mine')
  const [myWishlist, setMyWishlist] = useState<WishlistItem[]>([])
  const [familyWishlist, setFamilyWishlist] = useState<FamilyWishItem[]>([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [recipeSearch, setRecipeSearch] = useState('')
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null)
  const [priority, setPriority] = useState(3)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const fetchData = async () => {
    try {
      const res = await fetch('/api/wishlist')
      const data = await res.json()
      setMyWishlist(data.myWishlist || [])
      setFamilyWishlist(data.familyWishlist || [])
    } catch {
      toast.error('Failed to load wishlist')
    } finally {
      setLoading(false)
    }
  }

  const fetchRecipes = async () => {
    const res = await fetch(`/api/meals/recipes?search=${encodeURIComponent(recipeSearch)}`)
    const data = await res.json()
    setRecipes(data.recipes || [])
  }

  useEffect(() => { fetchData() }, [])
  useEffect(() => {
    if (showAdd) fetchRecipes()
  }, [showAdd, recipeSearch])

  const handleAdd = async () => {
    if (!selectedRecipe) return
    setSaving(true)
    try {
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipe_id: selectedRecipe.id, priority, note }),
      })
      if (!res.ok) throw new Error()
      await fetchData()
      setShowAdd(false)
      setSelectedRecipe(null)
      setPriority(3)
      setNote('')
      toast.success(`${selectedRecipe.name} added to wishlist! ⭐`)
    } catch {
      toast.error('Failed to add')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (recipeId: string, name: string) => {
    if (!confirm(`Remove ${name} from your wishlist?`)) return
    await fetch(`/api/wishlist?recipe_id=${recipeId}`, { method: 'DELETE' })
    await fetchData()
    toast.success('Removed from wishlist')
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="bg-card px-4 pt-12 pb-3 sticky top-0 z-10 border-b border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-text-primary">Wishlist</h1>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 bg-primary text-white px-3 py-1.5 rounded-xl text-sm font-medium"
          >
            <Plus size={16} />
            Add
          </button>
        </div>

        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-xl p-1">
          <button
            onClick={() => setTab('mine')}
            className={cn('flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-sm font-medium transition-all',
              tab === 'mine' ? 'bg-card shadow-sm text-text-primary' : 'text-text-secondary'
            )}
          >
            <Star size={14} /> My List ({myWishlist.filter((w) => !w.is_fulfilled).length})
          </button>
          <button
            onClick={() => setTab('family')}
            className={cn('flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-sm font-medium transition-all',
              tab === 'family' ? 'bg-card shadow-sm text-text-primary' : 'text-text-secondary'
            )}
          >
            <Users size={14} /> Family ({familyWishlist.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
        ) : tab === 'mine' ? (
          myWishlist.length === 0 ? (
            <div className="text-center py-12 text-text-secondary">
              <Star size={40} className="mx-auto mb-3 opacity-30" />
              <p>Your wishlist is empty</p>
              <p className="text-sm mt-1">Add dishes you want to eat!</p>
            </div>
          ) : (
            myWishlist.map((item) => (
              <div
                key={item.id}
                className={cn('bg-card rounded-xl border border-gray-100 p-3', item.is_fulfilled && 'opacity-60')}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-text-primary text-sm">{item.recipe?.name}</span>
                      {item.is_fulfilled && <Badge variant="success">✓ Cooked!</Badge>}
                    </div>
                    {item.recipe?.name_hindi && (
                      <p className="text-[11px] text-text-secondary">{item.recipe.name_hindi}</p>
                    )}
                    {/* Stars */}
                    <div className="flex items-center gap-0.5 mt-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={12}
                          className={i < item.priority ? 'text-warning fill-warning' : 'text-gray-200 fill-gray-200'}
                        />
                      ))}
                    </div>
                    {item.note && <p className="text-xs text-text-secondary mt-1 italic">"{item.note}"</p>}
                  </div>
                  {!item.is_fulfilled && (
                    <button
                      onClick={() => handleDelete(item.recipe_id, item.recipe?.name || '')}
                      className="p-1.5 text-text-secondary hover:text-danger transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            ))
          )
        ) : (
          familyWishlist.length === 0 ? (
            <div className="text-center py-12 text-text-secondary">
              <Users size={40} className="mx-auto mb-3 opacity-30" />
              <p>No shared wishes yet</p>
              <p className="text-sm mt-1">Dishes wishlisted by 2+ members show here</p>
            </div>
          ) : (
            familyWishlist.map((item) => (
              <div key={item.recipe.id} className="bg-card rounded-xl border border-gray-100 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <span className="font-medium text-text-primary text-sm">{item.recipe.name}</span>
                    {item.recipe.name_hindi && (
                      <p className="text-[11px] text-text-secondary">{item.recipe.name_hindi}</p>
                    )}
                    {/* Avatar chips */}
                    <div className="flex items-center gap-1 mt-2 flex-wrap">
                      {item.users.map((u) => (
                        <div key={u.id} className="flex items-center gap-1 bg-gray-100 rounded-full px-2 py-0.5">
                          <Avatar name={u.name} src={u.avatar_url} size="sm" />
                          <span className="text-[11px] text-text-secondary">{u.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 bg-primary/10 rounded-full px-2 py-1">
                    <Star size={12} className="text-primary fill-primary" />
                    <span className="text-xs font-semibold text-primary">{item.count}</span>
                  </div>
                </div>
              </div>
            ))
          )
        )}
        <div className="h-4" />
      </div>

      {/* Add Sheet */}
      <BottomSheet open={showAdd} onClose={() => { setShowAdd(false); setSelectedRecipe(null) }} title="Add to Wishlist">
        <div className="p-4 space-y-4 pb-8">
          {!selectedRecipe ? (
            <>
              <div className="flex items-center gap-2 bg-surface rounded-xl px-3 py-2 border border-gray-200">
                <Search size={16} className="text-text-secondary" />
                <input
                  type="text"
                  placeholder="Search recipes…"
                  value={recipeSearch}
                  onChange={(e) => setRecipeSearch(e.target.value)}
                  className="flex-1 text-sm bg-transparent outline-none"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                {recipes.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setSelectedRecipe(r)}
                    className="w-full text-left p-3 bg-gray-50 hover:bg-primary/5 border border-gray-100 rounded-xl transition-all"
                  >
                    <p className="text-sm font-medium text-text-primary">{r.name}</p>
                    {r.name_hindi && <p className="text-[11px] text-text-secondary">{r.name_hindi}</p>}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                <p className="font-semibold text-text-primary">{selectedRecipe.name}</p>
                {selectedRecipe.name_hindi && <p className="text-sm text-text-secondary">{selectedRecipe.name_hindi}</p>}
              </div>

              <div>
                <label className="text-sm font-medium text-text-primary mb-2 block">Priority</label>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((p) => (
                    <button key={p} onClick={() => setPriority(p)} className="p-1">
                      <Star
                        size={28}
                        className={p <= priority ? 'text-warning fill-warning' : 'text-gray-200 fill-gray-200'}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-text-primary mb-2 block">Note (optional)</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., craving this for Sunday lunch"
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedRecipe(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-medium text-text-secondary"
                >
                  Back
                </button>
                <button
                  onClick={handleAdd}
                  disabled={saving}
                  className="flex-1 bg-primary text-white rounded-xl py-3 font-semibold text-sm disabled:opacity-60"
                >
                  {saving ? 'Adding…' : 'Add to Wishlist ⭐'}
                </button>
              </div>
            </>
          )}
        </div>
      </BottomSheet>
    </div>
  )
}
