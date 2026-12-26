import React from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Inbox, Loader2, RefreshCw, ServerCrash } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { normalizeApiError } from '@/utils/apiError'

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-12 text-slate-500">
      <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  )
}

export function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your filters or create a new record.',
  icon,
  action,
}: {
  title?: string
  description?: string
  icon?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        {icon || <Inbox className="h-6 w-6" />}
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({
  error,
  title = 'Unable to load data',
  onRetry,
  backTo,
}: {
  error?: unknown
  title?: string
  onRetry?: () => void
  backTo?: string
}) {
  const normalized = error ? normalizeApiError(error) : null
  const isForbidden = normalized?.status === 403
  const isNotFound = normalized?.status === 404
  const displayTitle = isForbidden ? 'Access Restricted' : isNotFound ? 'Not Found' : title
  const message = normalized?.message || 'Something went wrong on our side. Please try again.'
  const showRetry = Boolean(onRetry) && !isForbidden && !isNotFound

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/40 px-6 py-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-100 text-red-600">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{displayTitle}</h3>
      <p className="mt-1 max-w-md text-xs text-slate-600">{message}</p>
      {showRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
      {(isNotFound || isForbidden) && (
        <Link
          to={backTo || '/dashboard'}
          className="mt-4 text-xs font-medium text-indigo-600 hover:underline"
        >
          Back to dashboard
        </Link>
      )}
    </div>
  )
}

export function ServerUnreachable({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
        <ServerCrash className="h-7 w-7" />
      </div>
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Can&apos;t reach the server</h1>
        <p className="mt-1 max-w-md text-sm text-slate-600">
          Unable to reach the WorkSphere server. Check your connection or backend status.
        </p>
      </div>
      <Button onClick={onRetry}>
        <RefreshCw className="h-4 w-4" />
        Retry
      </Button>
    </div>
  )
}
