import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { workflowService } from '@/services/workflow.service'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime } from '@/utils/format'

export function ExecutionDetailsPage() {
  const { id = '', executionId = '' } = useParams()

  const query = useQuery({
    queryKey: ['workflows', id, 'executions', executionId],
    queryFn: () => workflowService.getExecutionDetails(id, executionId),
    enabled: Boolean(id && executionId),
  })

  if (query.isLoading) return <LoadingSpinner />
  if (query.error || !query.data) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  }

  const exec = query.data

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Execution ${exec.id}`}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Workflows', to: '/workflows' },
          { label: 'Workflow', to: `/workflows/${id}` },
          { label: 'Execution Details' },
        ]}
      />

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Summary</CardTitle>
          <StatusBadge status={exec.status} />
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Started At</p>
            <p className="font-medium">{formatDateTime(exec.startedAt || exec.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Completed At</p>
            <p className="font-medium">{formatDateTime(exec.completedAt)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Duration</p>
            <p className="font-medium">
              {typeof exec.durationMs === 'number' ? `${exec.durationMs} ms` : '—'}
            </p>
          </div>
          {exec.error && (
            <div className="sm:col-span-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <strong>Error:</strong> {exec.error}
            </div>
          )}
        </CardContent>
      </Card>

      {exec.logs && exec.logs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Execution Logs</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 font-mono text-xs">
              {exec.logs.map((log, idx) => (
                <li key={idx} className="rounded-lg bg-slate-50 p-2.5 text-slate-700">
                  <span className="text-slate-400">[{formatDateTime(log.timestamp)}]</span>{' '}
                  {log.step && <span className="font-semibold text-indigo-600">{log.step}: </span>}
                  {log.message}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {(exec.input || exec.output) && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {exec.input && (
            <Card>
              <CardHeader>
                <CardTitle>Input Payload</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
                  {JSON.stringify(exec.input, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
          {exec.output && (
            <Card>
              <CardHeader>
                <CardTitle>Output Payload</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs text-slate-100">
                  {JSON.stringify(exec.output, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
