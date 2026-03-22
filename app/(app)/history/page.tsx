'use client'

import { useState, useEffect } from 'react'
import { BarChart2, List } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { Skeleton } from '@/components/ui/Skeleton'
import { getMealEmoji, formatDate, cn } from '@/lib/utils'
import toast from 'react-hot-toast'
import type { MealHistory } from '@/lib/types'

type Tab = 'log' | 'analytics'
type DayFilter = 7 | 30 | 90

const COLORS = ['#FF6B35', '#2EC4B6', '#06D6A0', '#FFB703', '#EF233C', '#8B5CF6']

export default function HistoryPage() {
  const [tab, setTab] = useState<Tab>('log')
  const [dayFilter, setDayFilter] = useState<DayFilter>(30)
  const [history, setHistory] = useState<MealHistory[]>([])
  const [analytics, setAnalytics] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/history?days=${dayFilter}`)
      const data = await res.json()
      setHistory(data.history || [])
      setAnalytics(data.analytics)
    } catch {
      toast.error('Failed to load history')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [dayFilter])

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="bg-card px-4 pt-12 pb-3 sticky top-0 z-10 border-b border-gray-100 shadow-sm">
        <h1 className="text-xl font-bold text-text-primary mb-3">History</h1>

        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-xl p-1">
          <button
            onClick={() => setTab('log')}
            className={cn('flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-sm font-medium transition-all',
              tab === 'log' ? 'bg-card shadow-sm text-text-primary' : 'text-text-secondary'
            )}
          >
            <List size={14} /> Log
          </button>
          <button
            onClick={() => setTab('analytics')}
            className={cn('flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-sm font-medium transition-all',
              tab === 'analytics' ? 'bg-card shadow-sm text-text-primary' : 'text-text-secondary'
            )}
          >
            <BarChart2 size={14} /> Analytics
          </button>
        </div>

        {/* Day filter */}
        <div className="flex gap-1.5 mt-3">
          {([7, 30, 90] as DayFilter[]).map((d) => (
            <button
              key={d}
              onClick={() => setDayFilter(d)}
              className={cn(
                'px-3 py-1 rounded-full text-xs font-medium transition-all',
                dayFilter === d ? 'bg-primary text-white' : 'bg-gray-100 text-text-secondary'
              )}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)
        ) : tab === 'log' ? (
          history.length === 0 ? (
            <div className="text-center py-12 text-text-secondary">
              <BarChart2 size={40} className="mx-auto mb-3 opacity-30" />
              <p>No meals cooked yet</p>
              <p className="text-sm mt-1">Finalize slots in the Calendar to track history</p>
            </div>
          ) : (
            history.map((h) => (
              <div key={h.id} className="bg-card rounded-xl border border-gray-100 p-3 flex items-start gap-3">
                <div className="text-2xl flex-shrink-0">{getMealEmoji(h.meal_type)}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-text-primary text-sm">{h.recipe?.name || 'Unknown'}</p>
                  <p className="text-[11px] text-text-secondary mt-0.5">
                    {formatDate(h.cooked_date)} · {h.meal_type} · {h.headcount ? `${h.headcount} people` : ''}
                  </p>
                </div>
              </div>
            ))
          )
        ) : (
          // Analytics tab
          analytics && (
            <div className="space-y-4 pb-4">
              {/* Top 10 meals */}
              <div className="bg-card rounded-2xl border border-gray-100 p-4">
                <h3 className="font-semibold text-text-primary text-sm mb-3">Top Meals Cooked</h3>
                {analytics.topMeals.length === 0 ? (
                  <p className="text-sm text-text-secondary text-center py-4">No data yet</p>
                ) : (
                  <ResponsiveContainer width="100%" height={analytics.topMeals.length * 32 + 20}>
                    <BarChart data={analytics.topMeals} layout="vertical" margin={{ left: 0, right: 20, top: 0, bottom: 0 }}>
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#FF6B35" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              {/* Category Breakdown */}
              <div className="bg-card rounded-2xl border border-gray-100 p-4">
                <h3 className="font-semibold text-text-primary text-sm mb-3">Meal Categories</h3>
                {analytics.categoryBreakdown.length === 0 ? (
                  <p className="text-sm text-text-secondary text-center py-4">No data yet</p>
                ) : (
                  <div className="flex items-center gap-4">
                    <ResponsiveContainer width="50%" height={160}>
                      <PieChart>
                        <Pie
                          data={analytics.categoryBreakdown}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={70}
                          dataKey="value"
                        >
                          {analytics.categoryBreakdown.map((_: any, index: number) => (
                            <Cell key={index} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="flex-1 space-y-1.5">
                      {analytics.categoryBreakdown.map((c: any, i: number) => (
                        <div key={c.name} className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                          <span className="text-xs text-text-secondary">{c.name}</span>
                          <span className="text-xs font-semibold text-text-primary ml-auto">{c.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Vegetable usage */}
              <div className="bg-card rounded-2xl border border-gray-100 p-4">
                <h3 className="font-semibold text-text-primary text-sm mb-3">Top Vegetables Used</h3>
                {analytics.vegUsage.length === 0 ? (
                  <p className="text-sm text-text-secondary text-center py-4">No data yet</p>
                ) : (
                  <div className="space-y-2">
                    {analytics.vegUsage.slice(0, 8).map((v: any, i: number) => (
                      <div key={v.name} className="flex items-center gap-3">
                        <span className="text-xs text-text-secondary w-4 text-right">{i + 1}</span>
                        <div className="flex-1 bg-gray-100 rounded-full h-5 relative overflow-hidden">
                          <div
                            className="absolute inset-y-0 left-0 bg-secondary/40 rounded-full"
                            style={{ width: `${(v.count / analytics.vegUsage[0].count) * 100}%` }}
                          />
                          <span className="absolute inset-0 flex items-center px-2 text-[11px] font-medium text-text-primary">
                            {v.name}
                          </span>
                        </div>
                        <span className="text-xs text-text-secondary w-6 text-right">{v.count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        )}
        <div className="h-4" />
      </div>
    </div>
  )
}
