import { Badge, type BadgeProps } from '@/components/ui/Badge'

const STATUS_MAP: Record<string, BadgeProps['variant']> = {
  active: 'success',
  completed: 'success',
  present: 'success',
  healthy: 'success',
  ok: 'success',
  connected: 'success',
  'in progress': 'primary',
  running: 'primary',
  'checked in': 'primary',
  'in review': 'warning',
  planning: 'info',
  'to do': 'default',
  pending: 'warning',
  late: 'warning',
  'on hold': 'warning',
  degraded: 'warning',
  'half day': 'warning',
  inactive: 'default',
  cancelled: 'danger',
  failed: 'danger',
  suspended: 'danger',
  absent: 'danger',
  down: 'danger',
  error: 'danger',
}

export function StatusBadge({ status }: { status?: string | boolean }) {
  const label =
    typeof status === 'boolean' ? (status ? 'Active' : 'Inactive') : status || 'Unknown'
  const key = label.toLowerCase()
  return <Badge variant={STATUS_MAP[key] || 'default'}>{label}</Badge>
}

const PRIORITY_MAP: Record<string, BadgeProps['variant']> = {
  low: 'default',
  medium: 'info',
  high: 'warning',
  critical: 'danger',
}

export function PriorityBadge({ priority }: { priority?: string }) {
  const label = priority || 'Medium'
  return <Badge variant={PRIORITY_MAP[label.toLowerCase()] || 'default'}>{label}</Badge>
}
