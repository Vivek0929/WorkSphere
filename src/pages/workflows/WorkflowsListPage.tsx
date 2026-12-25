import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { GitBranch, Pause, Play, Plus, Trash2, Zap } from 'lucide-react'
import { workflowService } from '@/services/workflow.service'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { useDebounce } from '@/hooks/useDebounce'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { SearchInput } from '@/components/common/SearchInput'
import { FilterDropdown } from '@/components/common/FilterDropdown'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Button } from '@/components/ui/Button'
import type { Workflow } from '@/types/models'
import { formatDateTime } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'

export function WorkflowsListPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const debouncedSearch = useDebounce(search)
  const [deleteTarget, setDeleteTarget] = useState<Workflow | null>(null)

  const query = useQuery({
    queryKey: ['workflows', { page, limit, search: debouncedSearch, status }],
    queryFn: () =>
      workflowService.getWorkflows({ page, limit, search: debouncedSearch, status }),
  })

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      active ? workflowService.deactivateWorkflow(id) : workflowService.activateWorkflow(id),
    onSuccess: () => {
      toast.success('Workflow state updated')
      queryClient.invalidateQueries({ queryKey: ['workflows'] })
    },
    onError: (err) => toast.error('Action failed', normalizeApiError(err).message),
  })

  const executeMutation = useMutation({
    mutationFn: (id: string) => workflowService.executeWorkflow(id),
    onSuccess: (execution, id) => {
      toast.success('Workflow triggered', `Execution status: ${execution.status}`)
      queryClient.invalidateQueries({ queryKey: ['workflows', id] })
    },
    onError: (err) => toast.error('Execution failed', normalizeApiError(err).message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => workflowService.deleteWorkflow(id),
    onSuccess: () => {
      toast.success('Workflow deleted')
      queryClient.invalidateQueries({ queryKey: ['workflows'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  const workflows = query.data?.items ?? []
  const activeCount = workflows.filter((w) => w.isActive || w.status === 'active').length

  const columns: ColumnDef<Workflow>[] = [
    {
      key: 'name',
      header: 'Workflow',
      render: (wf) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <GitBranch className="h-4 w-4" />
          </div>
          <div>
            <Link
              to={`/workflows/${wf.id}`}
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-slate-900 hover:text-indigo-600"
            >
              {wf.name}
            </Link>
            <p className="text-xs text-slate-500">
              Trigger: {wf.trigger?.type || 'Manual / Configured'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (wf) => (
        <StatusBadge status={wf.status ?? (wf.isActive ? 'Active' : 'Inactive')} />
      ),
    },
    {
      key: 'executions',
      header: 'Executions',
      render: (wf) => <span className="text-sm text-slate-700">{wf.executionCount ?? 0}</span>,
    },
    {
      key: 'lastExecuted',
      header: 'Last Run',
      render: (wf) => (
        <span className="text-xs text-slate-500">{formatDateTime(wf.lastExecutedAt)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (wf) => {
        const isActive = Boolean(wf.isActive ?? wf.status === 'active')
        return (
          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            <PermissionGuard permission={PERMISSIONS.WORKFLOWS_MANAGE}>
              <Button
                size="sm"
                variant="ghost"
                title={isActive ? 'Deactivate' : 'Activate'}
                onClick={() => toggleActiveMutation.mutate({ id: wf.id, active: isActive })}
              >
                {isActive ? (
                  <Pause className="h-4 w-4 text-amber-600" />
                ) : (
                  <Play className="h-4 w-4 text-emerald-600" />
                )}
              </Button>
            </PermissionGuard>
            <PermissionGuard permission={PERMISSIONS.WORKFLOWS_EXECUTE}>
              <Button
                size="sm"
                variant="ghost"
                title="Execute manually"
                onClick={() => executeMutation.mutate(wf.id)}
              >
                <Zap className="h-4 w-4 text-indigo-600" />
              </Button>
            </PermissionGuard>
            <PermissionGuard permission={PERMISSIONS.WORKFLOWS_DELETE}>
              <Button
                size="sm"
                variant="ghost"
                title="Delete workflow"
                onClick={() => setDeleteTarget(wf)}
              >
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </PermissionGuard>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workflow Automation"
        description="Configure event-driven triggers, conditions, actions, and monitor execution logs."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Workflows' }]}
        actions={
          <PermissionGuard permission={PERMISSIONS.WORKFLOWS_CREATE}>
            <Link to="/workflows/new">
              <Button>
                <Plus className="h-4 w-4" />
                Create Workflow
              </Button>
            </Link>
          </PermissionGuard>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard title="Total Workflows" value={query.data?.pagination.total ?? workflows.length} />
        <StatCard title="Active (Current Page)" value={activeCount} />
        <StatCard title="Inactive (Current Page)" value={workflows.length - activeCount} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
          placeholder="Search workflows..."
        />
        <FilterDropdown
          label="Status"
          value={status}
          onChange={(v) => {
            setStatus(v)
            setPage(1)
          }}
          options={[
            { label: 'Active', value: 'active' },
            { label: 'Inactive', value: 'inactive' },
          ]}
        />
      </div>

      <DataTable
        data={workflows}
        columns={columns}
        keyExtractor={(w) => w.id}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        pagination={query.data?.pagination}
        onPageChange={setPage}
        onLimitChange={(l) => {
          setLimit(l)
          setPage(1)
        }}
        onRowClick={(w) => navigate(`/workflows/${w.id}`)}
        mobileCardRender={(wf) => (
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-900">{wf.name}</p>
              <p className="text-xs text-slate-500">{wf.trigger?.type || 'Configured'}</p>
            </div>
            <StatusBadge status={wf.status ?? (wf.isActive ? 'Active' : 'Inactive')} />
          </div>
        )}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Workflow"
        description={`Delete workflow "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
