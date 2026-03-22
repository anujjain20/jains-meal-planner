'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Calendar, Package, Star, BarChart2, User } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/calendar', label: 'Calendar', icon: Calendar },
  { href: '/inventory', label: 'Pantry', icon: Package },
  { href: '/wishlist', label: 'Wishlist', icon: Star },
  { href: '/history', label: 'History', icon: BarChart2 },
  { href: '/profile', label: 'Profile', icon: User },
]

export function BottomNav() {
  const pathname = usePathname()

  return (
    <nav className="bottom-nav fixed bottom-0 left-0 right-0 bg-card border-t border-gray-100 z-50 shadow-lg">
      <div className="flex items-start justify-around pt-2 max-w-lg mx-auto">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl transition-colors min-w-[56px]',
                isActive ? 'text-primary' : 'text-text-secondary'
              )}
            >
              <Icon
                size={22}
                className={cn(isActive && 'stroke-[2.5px]')}
                fill={isActive ? 'currentColor' : 'none'}
              />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
