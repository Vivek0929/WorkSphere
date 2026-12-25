import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns'

export function formatDate(value?: string | Date | null, pattern = 'MMM d, yyyy'): string {
  if (!value) return '—'
  const date = typeof value === 'string' ? parseISO(value) : value
  if (!isValid(date)) return '—'
  return format(date, pattern)
}

export function formatDateTime(value?: string | Date | null): string {
  return formatDate(value, 'MMM d, yyyy HH:mm')
}

export function formatRelativeTime(value?: string | Date | null): string {
  if (!value) return '—'
  const date = typeof value === 'string' ? parseISO(value) : value
  if (!isValid(date)) return '—'
  return formatDistanceToNow(date, { addSuffix: true })
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** idx).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`
}

export function formatDurationHours(hours?: number, minutes?: number): string {
  if (typeof hours === 'number' && !Number.isNaN(hours)) {
    return `${hours.toFixed(1)} hrs`
  }
  if (typeof minutes === 'number' && !Number.isNaN(minutes)) {
    const h = Math.floor(minutes / 60)
    const m = Math.round(minutes % 60)
    return `${h}h ${m}m`
  }
  return '—'
}

export function getInitials(name?: string): string {
  if (!name) return 'WS'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}
