'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Package } from 'lucide-react'
import toast from 'react-hot-toast'
import { Badge } from '@/components/ui/Badge'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { InventoryItemSkeleton } from '@/components/ui/Skeleton'
import { getExpiryStatus, getExpiryLabel, cn } from '@/lib/utils'
import type { InventoryItem, Vegetable } from '@/lib/types'

type Tab = 'in_stock' | 'out_of_stock'

interface EditState {
  vegetable_id: string
  vegetable_name: string
  quantity: 'low' | 'medium' | 'high'
  expiry_date: string
  notes: string
}

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([])
  const [vegetables, setVegetables] = useState<Vegetable[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('in_stock')
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState<EditState | null>(null)
  const [saving, setSaving] = useState(false)
  const [addSearch, setAddSearch] = useState('')

  const fetchData = async () => {
    try {
      const res = await fetch('/api/inventory')
      const data = await res.json()
      setInventory(data.inventory || [])
      setVegetables(data.vegetables || [])
    } catch {
      toast.error('Failed to load inventory')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const inStockIds = new Set(inventory.map((i) => i.vegetable_id))

  const inStock = inventory.filter((i) => {
    if (search) {
      const veg = i.vegetable
      return veg?.name.toLowerCase().includes(search.toLowerCase()) ||
        veg?.name_hindi?.toLowerCase().includes(search.toLowerCase())
    }
    return true
  })

  const outOfStock = vegetables.filter((v) => {
    if (inStockIds.has(v.id)) return false
    if (search) {
      return v.name.toLowerCase().includes(search.toLowerCase()) ||
        v.name_hindi?.toLowerCase().includes(search.toLowerCase())
    }
    return true
  })

  const availableToAdd = vegetables.filter((v) => {
    if (inStockIds.has(v.id)) return false
    if (addSearch) {
      return v.name.toLowerCase().includes(addSearch.toLowerCase()) ||
        v.name_hindi?.toLowerCase().includes(addSearch.toLowerCase())
    }
    return true
  })

  const handleSave = async () => {
    if (!editing) return
    setSaving(true)
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      })
      if (!res.ok) throw new Error()
      await fetchData()
      setEditing(null)
      setShowAdd(false)
      toast.success('Inventory updated! 🥦')
    } catch {
      toast.error('Failed to save')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (vegetable_id: string, name: string) => {
    if (!confirm(`Remove ${name} from stock?`)) return
    try {
      await fetch(`/api/inventory?vegetable_id=${vegetable_id}`, { method: 'DELETE' })
      await fetchData()
      toast.success(`${name} removed from stock`)
    } catch {
      toast.error('Failed to remove')
    }
  }

  const quantityColors = {
    low: 'bg-danger/10 text-red-700 border-danger/30',
    medium: 'bg-warning/10 text-yellow-700 border-warning/30',
    high: 'bg-success/10 text-green-700 border-success/30',
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="bg-card px-4 pt-12 pb-3 sticky top-0 z-10 border-b border-gray-100 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-xl font-bold text-text-primary">Pantry</h1>
          <button
            onClick={() => { setShowAdd(true); setEditing(null); setAddSearch('') }}
            className="flex items-center gap-1.5 bg-primary text-white px-3 py-1.5 rounded-xl text-sm font-medium"
          >
            <Plus size={16} />
            Add
          </button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 bg-surface rounded-xl px-3 py-2 border border-gray-200">
          <Search size={16} className="text-text-secondary" />
          <input
            type="text"
            placeholder="Search vegetables…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 text-sm bg-transparent outline-none"
          />
        </div>

        {/* Tabs */}
        <div className="flex mt-3 bg-gray-100 rounded-xl p-1">
          {(['in_stock', 'out_of_stock'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'flex-1 py-1.5 rounded-lg text-sm font-medium transition-all',
                tab === t ? 'bg-card shadow-sm text-text-primary' : 'text-text-secondary'
              )}
            >
              {t === 'in_stock' ? `In Stock (${inventory.length})` : `Out of Stock (${outOfStock.length})`}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => <InventoryItemSkeleton key={i} />)
        ) : tab === 'in_stock' ? (
          inStock.length === 0 ? (
            <div className="text-center py-12 text-text-secondary">
              <Package size={40} className="mx-auto mb-3 opacity-30" />
              <p>No items in stock</p>
              <p className="text-sm mt-1">Tap "Add" to add vegetables</p>
            </div>
          ) : (
            inStock.map((item) => {
              const expiryStatus = getExpiryStatus(item.expiry_date)
              const expiryLabel = getExpiryLabel(item.expiry_date)
              return (
                <div
                  key={item.id}
                  className="bg-card rounded-xl border border-gray-100 p-3 flex items-center gap-3"
                >
                  <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-lg flex-shrink-0">
                    🥬
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-text-primary text-sm">{item.vegetable?.name}</span>
                      {item.vegetable?.name_hindi && (
                        <span className="text-[11px] text-text-secondary">{item.vegetable.name_hindi}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className={cn('text-[11px] px-2 py-0.5 rounded-full border font-medium', quantityColors[item.quantity])}>
                        {item.quantity}
                      </span>
                      <Badge
                        variant={expiryStatus === 'expired' ? 'expired' : expiryStatus === 'expiring' ? 'expiring' : 'default'}
                      >
                        {expiryLabel}
                      </Badge>
                    </div>
                    {item.updated_by_user && (
                      <p className="text-[10px] text-text-secondary mt-0.5">
                        Updated by {(item.updated_by_user as any).name}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      onClick={() =>
                        setEditing({
                          vegetable_id: item.vegetable_id,
                          vegetable_name: item.vegetable?.name || '',
                          quantity: item.quantity,
                          expiry_date: item.expiry_date,
                          notes: item.notes || '',
                        })
                      }
                      className="text-xs text-secondary font-medium px-2.5 py-1 border border-secondary/30 rounded-lg"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(item.vegetable_id, item.vegetable?.name || '')}
                      className="text-xs text-danger font-medium px-2.5 py-1 border border-danger/30 rounded-lg"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )
            })
          )
        ) : (
          outOfStock.length === 0 ? (
            <div className="text-center py-12 text-text-secondary">
              <p>All vegetables accounted for! 🎉</p>
            </div>
          ) : (
            outOfStock.map((veg) => (
              <div key={veg.id} className="bg-gray-50 rounded-xl border border-gray-100 p-3 flex items-center gap-3 opacity-60">
                <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center text-lg flex-shrink-0">
                  🥬
                </div>
                <div className="flex-1">
                  <span className="font-medium text-text-primary text-sm">{veg.name}</span>
                  {veg.name_hindi && (
                    <span className="text-[11px] text-text-secondary ml-2">{veg.name_hindi}</span>
                  )}
                </div>
                <button
                  onClick={() => {
                    const tomorrow = new Date()
                    tomorrow.setDate(tomorrow.getDate() + 3)
                    setEditing({
                      vegetable_id: veg.id,
                      vegetable_name: veg.name,
                      quantity: 'medium',
                      expiry_date: tomorrow.toISOString().split('T')[0],
                      notes: '',
                    })
                  }}
                  className="text-xs text-primary font-medium px-2.5 py-1 border border-primary/30 rounded-lg"
                >
                  Add
                </button>
              </div>
            ))
          )
        )}
        <div className="h-4" />
      </div>

      {/* Add to Stock Sheet */}
      <BottomSheet open={showAdd && !editing} onClose={() => setShowAdd(false)} title="Add to Stock">
        <div className="p-4 space-y-3">
          <div className="flex items-center gap-2 bg-surface rounded-xl px-3 py-2 border border-gray-200">
            <Search size={16} className="text-text-secondary" />
            <input
              type="text"
              placeholder="Search vegetables…"
              value={addSearch}
              onChange={(e) => setAddSearch(e.target.value)}
              className="flex-1 text-sm bg-transparent outline-none"
              autoFocus
            />
          </div>
          <div className="space-y-1.5 pb-4">
            {availableToAdd.slice(0, 20).map((veg) => {
              const tomorrow = new Date()
              tomorrow.setDate(tomorrow.getDate() + 3)
              return (
                <button
                  key={veg.id}
                  onClick={() => {
                    setEditing({
                      vegetable_id: veg.id,
                      vegetable_name: veg.name,
                      quantity: 'medium',
                      expiry_date: tomorrow.toISOString().split('T')[0],
                      notes: '',
                    })
                    setShowAdd(false)
                  }}
                  className="w-full text-left p-3 bg-gray-50 hover:bg-primary/5 border border-gray-100 rounded-xl transition-all"
                >
                  <span className="text-sm font-medium text-text-primary">{veg.name}</span>
                  {veg.name_hindi && <span className="text-[11px] text-text-secondary ml-2">{veg.name_hindi}</span>}
                </button>
              )
            })}
          </div>
        </div>
      </BottomSheet>

      {/* Edit Sheet */}
      {editing && (
        <BottomSheet open={!!editing} onClose={() => setEditing(null)} title={`Edit: ${editing.vegetable_name}`}>
          <div className="p-4 space-y-4 pb-8">
            {/* Quantity */}
            <div>
              <label className="text-sm font-medium text-text-primary mb-2 block">Quantity</label>
              <div className="flex gap-2">
                {(['low', 'medium', 'high'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => setEditing((e) => e ? { ...e, quantity: q } : e)}
                    className={cn(
                      'flex-1 py-2.5 rounded-xl text-sm font-medium border transition-all capitalize',
                      editing.quantity === q
                        ? q === 'low' ? 'bg-danger/10 border-danger text-red-700'
                          : q === 'medium' ? 'bg-warning/10 border-warning text-yellow-700'
                          : 'bg-success/10 border-success text-green-700'
                        : 'bg-gray-50 border-gray-200 text-text-secondary'
                    )}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Expiry */}
            <div>
              <label className="text-sm font-medium text-text-primary mb-2 block">Expiry Date</label>
              <input
                type="date"
                value={editing.expiry_date}
                onChange={(e) => setEditing((prev) => prev ? { ...prev, expiry_date: e.target.value } : prev)}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-surface outline-none focus:border-primary"
              />
            </div>

            {/* Notes */}
            <div>
              <label className="text-sm font-medium text-text-primary mb-2 block">Notes (optional)</label>
              <input
                type="text"
                value={editing.notes}
                onChange={(e) => setEditing((prev) => prev ? { ...prev, notes: e.target.value } : prev)}
                placeholder="e.g., bought fresh from market"
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-surface outline-none focus:border-primary"
              />
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full bg-primary text-white rounded-xl py-3 font-semibold text-sm disabled:opacity-60"
            >
              {saving ? 'Saving…' : 'Save to Inventory'}
            </button>
          </div>
        </BottomSheet>
      )}
    </div>
  )
}
