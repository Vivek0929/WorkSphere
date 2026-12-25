import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Activity, Database, RefreshCw, Server } from 'lucide-react'
import { systemService } from '@/services/system.service'
import { PERMISSIONS } from '@/constants/permissions'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { StatusBadge } from '@/components/common/StatusBadge'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/common/Pagination'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime } from '@/utils/format'

export function SystemMonitoringPage() {
  const [logPage, setLogPage] = useState(1)

  const healthQuery = useQuery({
    queryKey: ['system', 'health'],
    queryFn: () => systemService.getHealth(),
  })

  const statusQuery = useQuery({
    queryKey: ['system', 'status'],
    queryFn: () => systemService.getStatus(),
    retry: false,
  })

  const dbQuery = useQuery({
    queryKey: ['system', 'database-status'],
    queryFn: () => systemService.getDatabaseStatus(),
    retry: false,
  })

  const logsQuery = useQuery({
    queryKey: ['system', 'logs', logPage],
    queryFn: () => systemService.getLogs({ page: logPage, limit: 25 }),
    retry: false,
  })

  const refreshAll = () => {
    healthQuery.refetch()
    statusQuery.refetch()
    dbQuery.refetch()
    logsQuery.refetch()
  }

  const uptimeSeconds = healthQuery.data?.uptime ?? statusQuery.data?.uptime

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Monitoring"
        description="Real-time API health, server runtime status, database connectivity, and system logs."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'System Monitoring' }]}
        actions={
          <Button variant="outline" onClick={refreshAll}>
            <RefreshCw className="h-4 w-4" />
            Refresh Telemetry
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="API Health"
          value={healthQuery.data?.status || (healthQuery.isError ? 'Unavailable' : 'Checking...')}
          icon={<Activity className="h-5 w-5" />}
        />
        <StatCard
          title="Server Status"
          value={statusQuery.data?.status || (statusQuery.isError ? 'Unavailable' : 'Checking...')}
          icon={<Server className="h-5 w-5" />}
        />
        <StatCard
          title="Database"
          value={
            dbQuery.data?.status ||
            (dbQuery.data?.connected ? 'Connected' : dbQuery.isError ? 'Unavailable' : 'Checking...')
          }
          subtitle={
            typeof dbQuery.data?.latencyMs === 'number'
              ? `Latency: ${dbQuery.data.latencyMs} ms`
              : undefined
          }
          icon={<Database className="h-5 w-5" />}
        />
        <StatCard
          title="Uptime"
          value={
            typeof uptimeSeconds === 'number'
              ? `${Math.floor(uptimeSeconds / 3600)}h ${Math.floor((uptimeSeconds % 3600) / 60)}m`
              : '—'
          }
        />
      </div>

      {statusQuery.data?.services && statusQuery.data.services.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Service Checks</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {statusQuery.data.services.map((svc) => (
              <div
                key={svc.name}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{svc.name}</p>
                  {typeof svc.latencyMs === 'number' && (
                    <p className="text-xs text-slate-500">{svc.latencyMs} ms</p>
                  )}
                </div>
                <StatusBadge status={svc.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <PermissionGuard permission={PERMISSIONS.SYSTEM_LOGS_READ}>
        <Card>
          <CardHeader>
            <CardTitle>System Logs</CardTitle>
          </CardHeader>
          <CardContent>
            {logsQuery.isLoading ? (
              <LoadingSpinner />
            ) : logsQuery.error ? (
              <ErrorState error={logsQuery.error} onRetry={() => logsQuery.refetch()} />
            ) : (logsQuery.data?.items ?? []).length === 0 ? (
              <EmptyState title="No system logs returned" />
            ) : (
              <div className="space-y-2">
                <div className="max-h-96 space-y-1.5 overflow-y-auto rounded-xl bg-slate-900 p-4 font-mono text-xs text-slate-200">
                  {logsQuery.data!.items.map((entry, idx) => (
                    <div key={entry.id || idx} className="leading-relaxed">
                      <span className="text-slate-400">
                        [{formatDateTime(entry.timestamp)}]
                      </span>{' '}
                      <span className="font-semibold text-indigo-400">
                        [{(entry.level || 'info').toUpperCase()}]
                      </span>{' '}
                      {entry.message}
                    </div>
                  ))}
                </div>
                {logsQuery.data?.pagination && (
                  <Pagination pagination={logsQuery.data.pagination} onPageChange={setLogPage} />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </PermissionGuard>
    </div>
  )
}
