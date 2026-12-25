import { Activity } from 'lucide-react'
import type { ActivityLog } from '@/types/models'
import { formatDateTime } from '@/utils/format'
import { EmptyState } from './StateFeedback'

export function ActivityTimeline({ items }: { items: ActivityLog[] }) {
  if (!items || items.length === 0) {
    return (
      <EmptyState
        title="No activity recorded yet"
        description="Events and updates will appear here once actions occur."
        icon={<Activity className="h-5 w-5" />}
      />
    )
  }

  return (
    <ol className="relative space-y-5 border-l border-slate-200 pl-5">
      {items.map((item, idx) => {
        const actorName = item.actor?.name || item.user?.name || 'System'
        return (
          <li key={item.id || `${idx}`} className="relative">
            <span className="absolute -left-[25px] top-1 flex h-2.5 w-2.5 rounded-full bg-indigo-600 ring-4 ring-white" />
            <div className="flex flex-col gap-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-slate-900">
                  <span className="font-semibold">{actorName}</span>{' '}
                  <span className="font-normal text-slate-600">{item.action}</span>
                </p>
                <span className="text-xs text-slate-400">
                  {formatDateTime(item.createdAt || item.timestamp)}
                </span>
              </div>
              {item.description && (
                <p className="text-xs text-slate-600">{item.description}</p>
              )}
              {item.resourceType && (
                <p className="text-[11px] uppercase tracking-wider text-slate-400">
                  {item.resourceType} {item.resourceId ? `#${item.resourceId}` : ''}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
