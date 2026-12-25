import { Badge, type BadgeProps } from '@/components/ui/Badge'

const STATUS_MAP: Record<string, BadgeProps['variant']> = {
  active: 'success',
  completed: 'success',
  done: 'success',
  success: 'success',
  present: 'success',
  healthy: 'success',
  ok: 'success',
  connected: 'success',
  in_progress: 'primary',
  'in progress': 'primary',
  running: 'primary',
  'checked in': 'primary',
  in_review: 'warning',
  'in review': 'warning',
  planning: 'info',
  draft: 'info',
  todo: 'default',
  'to do': 'default',
  pending: 'warning',
  late: 'warning',
  on_hold: 'warning',
  'on hold': 'warning',
  degraded: 'warning',
  half_day: 'warning',
  'half day': 'warning',
  on_leave: 'info',
  'on leave': 'info',
  partial: 'warning',
  inactive: 'default',
  archived: 'default',
  cancelled: 'danger',
  failed: 'danger',
  suspended: 'danger',
  absent: 'danger',
  down: 'danger',
  unhealthy: 'danger',
  error: 'danger',
}

const LABEL_MAP: Record<string, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
  on_hold: 'On Hold',
  half_day: 'Half Day',
  on_leave: 'On Leave',
  urgent: 'Urgent',
}

function formatStatusLabel(raw: string): string {
  const key = raw.toLowerCase()
  if (LABEL_MAP[key]) return LABEL_MAP[key]
  return raw
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export function StatusBadge({ status }: { status?: string | boolean }) {
  const raw =
    typeof status === 'boolean' ? (status ? 'active' : 'inactive') : status || 'unknown'
  const key = raw.toLowerCase()
  return <Badge variant={STATUS_MAP[key] || 'default'}>{formatStatusLabel(raw)}</Badge>
}

const PRIORITY_MAP: Record<string, BadgeProps['variant']> = {
  low: 'default',
  medium: 'info',
  high: 'warning',
  urgent: 'danger',
  critical: 'danger',
  normal: 'info',
}

export function PriorityBadge({ priority }: { priority?: string }) {
  const raw = priority || 'medium'
  return <Badge variant={PRIORITY_MAP[raw.toLowerCase()] || 'default'}>{formatStatusLabel(raw)}</Badge>
}
