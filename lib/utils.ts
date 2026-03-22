import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, differenceInDays, parseISO } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const IST_TZ = 'Asia/Kolkata'

export function toIST(date: Date | string): Date {
  const d = typeof date === 'string' ? parseISO(date) : date
  return toZonedTime(d, IST_TZ)
}

export function formatDate(date: Date | string, fmt = 'EEE, d MMM'): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, fmt)
}

export function formatDateFull(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'EEEE, d MMMM yyyy')
}

export function getExpiryStatus(expiryDate: string): 'ok' | 'expiring' | 'expired' {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const exp = parseISO(expiryDate)
  const days = differenceInDays(exp, today)

  if (days < 0) return 'expired'
  if (days <= 2) return 'expiring'
  return 'ok'
}

export function getExpiryLabel(expiryDate: string): string {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const exp = parseISO(expiryDate)
  const days = differenceInDays(exp, today)

  if (days < 0) return `Expired ${Math.abs(days)}d ago`
  if (days === 0) return 'Expires today'
  if (days === 1) return 'Expires tomorrow'
  if (days <= 7) return `Expires in ${days} days`
  return `Expires ${format(exp, 'dd MMM')}`
}

export function getMealEmoji(mealType: string): string {
  switch (mealType) {
    case 'breakfast': return '🌅'
    case 'lunch': return '☀️'
    case 'dinner': return '🌙'
    default: return '🍽️'
  }
}

export function getMealLabel(mealType: string): string {
  return mealType.charAt(0).toUpperCase() + mealType.slice(1)
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export function getDifficultyColor(difficulty: string): string {
  switch (difficulty) {
    case 'easy': return 'text-success'
    case 'medium': return 'text-warning'
    case 'hard': return 'text-danger'
    default: return 'text-text-secondary'
  }
}

export function generateAvatarColor(name: string): string {
  const colors = [
    'bg-primary', 'bg-secondary', 'bg-success', 'bg-warning',
    'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-cyan-500',
  ]
  const index = name.charCodeAt(0) % colors.length
  return colors[index]
}

export function next7Days(): string[] {
  const days: string[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  for (let i = 0; i < 7; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() + i)
    days.push(format(d, 'yyyy-MM-dd'))
  }
  return days
}
