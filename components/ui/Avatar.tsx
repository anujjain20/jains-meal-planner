import Image from 'next/image'
import { cn, getInitials, generateAvatarColor } from '@/lib/utils'

interface AvatarProps {
  name: string
  src?: string | null
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const sizeMap = {
  sm: 'w-6 h-6 text-[10px]',
  md: 'w-8 h-8 text-xs',
  lg: 'w-10 h-10 text-sm',
}

export function Avatar({ name, src, size = 'md', className }: AvatarProps) {
  const sizeClass = sizeMap[size]
  const colorClass = generateAvatarColor(name)

  if (src) {
    return (
      <div className={cn('rounded-full overflow-hidden flex-shrink-0', sizeClass, className)}>
        <Image src={src} alt={name} width={40} height={40} className="object-cover w-full h-full" />
      </div>
    )
  }

  return (
    <div
      className={cn(
        'rounded-full flex-shrink-0 flex items-center justify-center font-semibold text-white',
        sizeClass,
        colorClass,
        className
      )}
    >
      {getInitials(name)}
    </div>
  )
}
