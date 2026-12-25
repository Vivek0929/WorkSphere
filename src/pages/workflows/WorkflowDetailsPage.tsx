import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Edit3, Pause, Play, Zap } from 'lucide-react'
import { workflowService } from '@/services/workflow.service'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/common/StatusBadge'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import type { WorkflowExecution } from '@/types/models'
import { formatDateTime } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'

export function WorkflowDetailsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)

  const wfQuery = useQuery({
    queryKey: ['workflows', id],
    queryFn: () => workflowService.getWorkflowById(id),
    enabled: Boolean(id),
  })

  const executionsQuery = useQuery({
    queryKey: ['workflows', id, 'executions', page],
    queryFn: () => workflowService.getWorkflowExecutions(id, { page, limit: 10 }),
    enabled: Boolean(id),
  })

  const toggleMutation = useMutation({
    mutationFn: (active: boolean) =>
      active ? workflowService.deactivateWorkflow(id) : workflowService.activateWorkflow(id),
    onSuccess: () => {
      toast.success('Workflow status updated')
      queryClient.invalidateQueries({ queryKey: ['workflows', id] })
    },
    onError: (err) => toast.error('Action failed', normalizeApiError(err).message),
  })

  const executeMutation = useMutation({
    mutationFn: () => workflowService.executeWorkflow(id),
    onSuccess: (exec) => {
      toast.success('Execution completed', `Status: ${exec.status}`)
      queryClient.invalidateQueries({ queryKey: ['workflows', id] })
    },
    onError: (err) => toast.error('Execution failed', normalizeApiError(err).message),
  })

  if (wfQuery.isLoading) return <LoadingSpinner />
  if (wfQuery.error || !wfQuery.data) {
    return <ErrorState error={wfQuery.error} onRetry={() => wfQuery.refetch()} />
  }

  const wf = wfQuery.data
  const isActive = wf.status === 'active'
  const conditions = wf.trigger?.conditions ?? []

  const execColumns: ColumnDef<WorkflowExecution>[] = [
    {
      key: 'id',
      header: 'Execution ID',
      render: (ex) => (
        <Link
          to={`/workflows/${id}/executions/${ex.id}`}
          onClick={(e) => e.stopPropagation()}
          className="font-mono text-xs font-semibold text-indigo-600 hover:underline"
        >
          {ex.id}
        </Link>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (ex) => <StatusBadge status={ex.status} />,
    },
    {
      key: 'startedAt',
      header: 'Started',
      render: (ex) => (
        <span className="text-xs text-slate-500">
          {formatDateTime(ex.startedAt || ex.createdAt)}
        </span>
      ),
    },
    {
      key: 'duration',
      header: 'Duration',
      render: (ex) => (
        <span className="text-xs text-slate-600">
          {typeof ex.durationMs === 'number' ? `${ex.durationMs} ms` : '—'}
        </span>
      ),
    },
    {
      key: 'error',
      header: 'Error',
      render: (ex) => (
        <span className="truncate text-xs text-red-600 max-w-[240px] block">
          {ex.error || '—'}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title={wf.name}
        description={wf.description || 'Workflow configuration and execution history'}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Workflows', to: '/workflows' },
          { label: wf.name },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <PermissionGuard permission={PERMISSIONS.WORKFLOW_UPDATE}>
              <Button
                variant="outline"
                isLoading={toggleMutation.isPending}
                onClick={() => toggleMutation.mutate(isActive)}
              >
                {isActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </PermissionGuard>
            <PermissionGuard permission={PERMISSIONS.WORKFLOW_EXECUTE}>
              <Button
                variant="outline"
                disabled={!isActive}
                isLoading={executeMutation.isPending}
                onClick={() => executeMutation.mutate()}
              >
                <Zap className="h-4 w-4 text-indigo-600" />
                Execute Now
              </Button>
            </PermissionGuard>
            <PermissionGuard permission={PERMISSIONS.WORKFLOW_UPDATE}>
              <Link to={`/workflows/${wf.id}/edit`}>
                <Button>
                  <Edit3 className="h-4 w-4" />
                  Edit Workflow
                </Button>
              </Link>
            </PermissionGuard>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Trigger &amp; State</CardTitle>
            <StatusBadge status={wf.status || 'draft'} />
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-slate-500">Trigger Type</p>
              <p className="font-mono text-xs font-semibold text-slate-900">
                {wf.trigger?.type || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Conditions</p>
              <p className="font-medium text-slate-900">{conditions.length} rules</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Actions</p>
              <ul className="mt-1 space-y-1">
                {(wf.actions ?? []).map((a, idx) => (
                  <li key={idx} className="rounded bg-slate-100 px-2 py-1 font-mono text-xs">
                    {a.type}
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Execution History</h2>
          <DataTable
            data={executionsQuery.data?.items ?? []}
            columns={execColumns}
            keyExtractor={(e) => e.id}
            isLoading={executionsQuery.isLoading}
            error={executionsQuery.error}
            onRetry={() => executionsQuery.refetch()}
            pagination={executionsQuery.data?.pagination}
            onPageChange={setPage}
            onRowClick={(ex) => navigate(`/workflows/${id}/executions/${ex.id}`)}
          />
        </div>
      </div>
    </div>
  )
}
