import { cn } from '@/lib/utils'

interface BadgeProps {
  children: React.ReactNode
  variant?: 'default' | 'expiring' | 'expired' | 'missing' | 'success' | 'wishlist' | 'tag'
  className?: string
}

const variantMap = {
  default: 'bg-gray-100 text-text-secondary',
  expiring: 'bg-warning/20 text-yellow-700 border border-warning/40',
  expired: 'bg-danger/20 text-red-700 border border-danger/40',
  missing: 'bg-danger/20 text-red-700 border border-danger/40',
  success: 'bg-success/20 text-green-700 border border-success/40',
  wishlist: 'bg-primary/10 text-primary border border-primary/30',
  tag: 'bg-secondary/10 text-secondary',
}

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium',
        variantMap[variant],
        className
      )}
    >
      {children}
    </span>
  )
}
