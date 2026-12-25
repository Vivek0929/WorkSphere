import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { auditLogService } from '@/services/auditLog.service'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime } from '@/utils/format'

export function AuditLogDetailsPage() {
  const { id = '' } = useParams()

  const query = useQuery({
    queryKey: ['audit-logs', id],
    queryFn: () => auditLogService.getAuditLogById(id),
    enabled: Boolean(id),
  })

  if (query.isLoading) return <LoadingSpinner />
  if (query.error || !query.data) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  }

  const log = query.data

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log Details"
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Audit Logs', to: '/audit-logs' },
          { label: log.id },
        ]}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>{log.action}</CardTitle>
          <div className="flex items-center gap-2">
            <Badge variant={log.success === false ? 'danger' : 'success'}>
              {log.success === false ? 'Failed' : 'Success'}
            </Badge>
            <Badge variant="primary">{log.resource || 'Event'}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Actor</p>
              <p className="font-medium">{log.user?.name || log.userEmail || 'System'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Resource ID</p>
              <p className="font-mono text-xs">{log.resourceId || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Timestamp</p>
              <p className="font-medium">{formatDateTime(log.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">IP Address</p>
              <p className="font-mono text-xs">{log.ipAddress || '—'}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-500">Message</p>
              <p className="font-medium">{log.message || '—'}</p>
            </div>
          </div>

          {log.changes && (
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-500">Recorded Changes</p>
              <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
                {JSON.stringify(log.changes, null, 2)}
              </pre>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
