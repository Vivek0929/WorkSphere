import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Activity, Database, RefreshCw, Server } from 'lucide-react'
import { systemService } from '@/services/system.service'
import { PERMISSIONS } from '@/constants/permissions'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Input'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime } from '@/utils/format'

export function SystemMonitoringPage() {
  const [logLevel, setLogLevel] = useState<'app' | 'error' | 'emails'>('app')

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
    queryKey: ['system', 'logs', logLevel],
    queryFn: () => systemService.getLogs({ level: logLevel, lines: 100 }),
    retry: false,
  })

  const refreshAll = () => {
    healthQuery.refetch()
    statusQuery.refetch()
    dbQuery.refetch()
    logsQuery.refetch()
  }

  const uptimeSeconds =
    healthQuery.data?.uptimeSeconds ?? statusQuery.data?.application?.uptimeSeconds
  const entries = logsQuery.data?.entries ?? []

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
          subtitle={healthQuery.data?.database ? `DB: ${healthQuery.data.database}` : undefined}
          icon={<Activity className="h-5 w-5" />}
        />
        <StatCard
          title="Runtime"
          value={statusQuery.data?.application?.environment || '—'}
          subtitle={
            statusQuery.data?.application?.nodeVersion
              ? `Node ${statusQuery.data.application.nodeVersion}`
              : undefined
          }
          icon={<Server className="h-5 w-5" />}
        />
        <StatCard
          title="Database"
          value={
            dbQuery.data?.connected
              ? 'Connected'
              : dbQuery.isError
                ? 'Unavailable'
                : 'Disconnected'
          }
          subtitle={
            typeof dbQuery.data?.latencyMs === 'number'
              ? `${dbQuery.data.databaseName || ''} · ${dbQuery.data.latencyMs} ms`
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
          subtitle={
            statusQuery.data?.memory?.heapUsedMb
              ? `Heap: ${statusQuery.data.memory.heapUsedMb} MB`
              : undefined
          }
        />
      </div>

      {dbQuery.data?.collections && dbQuery.data.collections.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Database Collections ({dbQuery.data.collections.length})</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {dbQuery.data.collections.map((col) => (
              <Badge key={col}>{col}</Badge>
            ))}
          </CardContent>
        </Card>
      )}

      <PermissionGuard permission={PERMISSIONS.SYSTEM_READ}>
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-4">
            <CardTitle>System Logs ({logsQuery.data?.file || `${logLevel}.log`})</CardTitle>
            <div className="w-44">
              <Select
                aria-label="Log stream level"
                value={logLevel}
                onChange={(e) => setLogLevel(e.target.value as typeof logLevel)}
                options={[
                  { label: 'App Logs (app.log)', value: 'app' },
                  { label: 'Error Logs (error.log)', value: 'error' },
                  { label: 'Email Logs (emails.log)', value: 'emails' },
                ]}
              />
            </div>
          </CardHeader>
          <CardContent>
            {logsQuery.isLoading ? (
              <LoadingSpinner />
            ) : logsQuery.error ? (
              <ErrorState error={logsQuery.error} onRetry={() => logsQuery.refetch()} />
            ) : entries.length === 0 ? (
              <EmptyState title="No system logs returned" />
            ) : (
              <div className="max-h-96 space-y-1.5 overflow-y-auto rounded-xl bg-slate-900 p-4 font-mono text-xs text-slate-200">
                {entries.map((entry, idx) => (
                  <div key={idx} className="leading-relaxed">
                    {entry.raw ? (
                      <span>{entry.raw}</span>
                    ) : (
                      <>
                        <span className="text-slate-400">
                          [{formatDateTime(entry.timestamp)}]
                        </span>{' '}
                        <span className="font-semibold text-indigo-400">
                          [{(entry.level || 'info').toUpperCase()}]
                        </span>{' '}
                        {entry.message || JSON.stringify(entry)}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </PermissionGuard>
    </div>
  )
}
