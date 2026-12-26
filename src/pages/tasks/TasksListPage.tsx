import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Columns3, LayoutList, Plus, Trash2 } from 'lucide-react'
import { taskService } from '@/services/task.service'
import { projectService } from '@/services/project.service'
import { userService } from '@/services/user.service'
import { taskSchema } from '@/schemas/domain.schema'
import {
  PRIORITY_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
} from '@/constants/roles'
import { PERMISSIONS } from '@/constants/permissions'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useDebounce } from '@/hooks/useDebounce'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput } from '@/components/common/SearchInput'
import { FilterDropdown } from '@/components/common/FilterDropdown'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { PriorityBadge, StatusBadge } from '@/components/common/StatusBadge'
import { ConfirmDialog, FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import type { Task } from '@/types/models'
import { formatDate } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type TaskValues = z.infer<typeof taskSchema>

export function TasksListPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, hasPermission } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()
  const canReadProjects = hasPermission(PERMISSIONS.PROJECT_READ)
  const canReadUsers = hasPermission(PERMISSIONS.USER_READ)
  const [formError, setFormError] = useState<string | null>(null)

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table')
  const [scope, setScope] = useState<'all' | 'mine'>('all')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [projectFilter, setProjectFilter] = useState(
    searchParams.get('project') || searchParams.get('projectId') || '',
  )
  const debouncedSearch = useDebounce(search)

  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null)
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)

  const tasksQuery = useQuery({
    queryKey: [
      'tasks',
      {
        scope,
        userId: user?.id,
        page,
        limit: viewMode === 'kanban' ? 100 : limit,
        search: debouncedSearch,
        status,
        priority,
        project: projectFilter,
      },
    ],
    queryFn: () => {
      if (scope === 'mine' && user?.id) {
        return userService.getUserTasks(user.id, {
          page,
          limit: viewMode === 'kanban' ? 100 : limit,
          search: debouncedSearch,
          status,
          priority,
          project: projectFilter,
        })
      }
      return taskService.getTasks({
        page,
        limit: viewMode === 'kanban' ? 100 : limit,
        search: debouncedSearch,
        status,
        priority,
        project: projectFilter,
      })
    },
  })

  const projectsQuery = useQuery({
    queryKey: ['projects', 'options'],
    queryFn: () => projectService.getProjects({ limit: 100 }),
    enabled: canReadProjects,
    retry: false,
  })

  const usersQuery = useQuery({
    queryKey: ['users', 'options'],
    queryFn: () => userService.getUsers({ limit: 100 }),
    enabled: canReadUsers,
    retry: false,
  })

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<TaskValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      status: 'todo',
      priority: 'medium',
      project: projectFilter,
    },
  })

  const createMutation = useMutation({
    mutationFn: (values: TaskValues) => {
      if (!values.project) {
        setError('project', { message: 'Project is required' })
        throw new Error('Select a project for this task')
      }
      return taskService.createTask({
        project: values.project,
        title: values.title,
        description: values.description || undefined,
        assignee: values.assignee || undefined,
        status: values.status,
        priority: values.priority,
        dueDate: values.dueDate || undefined,
        estimatedHours:
          typeof values.estimatedHours === 'number' && !Number.isNaN(values.estimatedHours)
            ? values.estimatedHours
            : undefined,
      })
    },
    onSuccess: (created) => {
      toast.success('Task created', created.title)
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      setCreateOpen(false)
      setFormError(null)
      reset({ status: 'todo', priority: 'medium', project: projectFilter })
    },
    onError: (err) => {
      const result = applyServerErrors(err, setError, [
        'title',
        'description',
        'status',
        'priority',
        'project',
        'assignee',
        'dueDate',
        'estimatedHours',
        'loggedHours',
      ])
      setFormError(result.messages.length > 0 ? result.messages.join(' ') : null)
      toast.error('Creation failed', normalizeApiError(err).message)
    },
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, nextStatus }: { id: string; nextStatus: string }) =>
      taskService.updateTaskStatus(id, { status: nextStatus }),
    onSuccess: () => {
      toast.success('Task status updated')
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
    },
    onError: (err) => toast.error('Status update failed', normalizeApiError(err).message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => taskService.deleteTask(id),
    onSuccess: () => {
      toast.success('Task deleted')
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  const canUpdateStatus = hasPermission(PERMISSIONS.TASK_UPDATE)

  const columns: ColumnDef<Task>[] = [
    {
      key: 'title',
      header: 'Task',
      render: (task) => (
        <div>
          <Link
            to={`/tasks/${task.id}`}
            onClick={(e) => e.stopPropagation()}
            className="font-semibold text-slate-900 hover:text-indigo-600"
          >
            {task.title}
          </Link>
          {typeof task.project === 'object' && task.project?.name && (
            <p className="text-xs text-slate-500">{task.project.name}</p>
          )}
        </div>
      ),
    },
    {
      key: 'assignee',
      header: 'Assignee',
      render: (task) => (
        <span className="text-sm text-slate-700">{task.assignee?.name || 'Unassigned'}</span>
      ),
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (task) => <PriorityBadge priority={task.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (task) =>
        canUpdateStatus ? (
          <select
            aria-label={`Status for ${task.title}`}
            value={task.status}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) =>
              statusMutation.mutate({ id: task.id, nextStatus: e.target.value })
            }
            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700"
          >
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {TASK_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        ) : (
          <StatusBadge status={task.status} />
        ),
    },
    {
      key: 'dueDate',
      header: 'Deadline',
      render: (task) => (
        <span className="text-xs text-slate-500">{formatDate(task.dueDate)}</span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (task) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <PermissionGuard permission={PERMISSIONS.TASK_DELETE}>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Delete task"
              onClick={() => setDeleteTarget(task)}
            >
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </PermissionGuard>
        </div>
      ),
    },
  ]

  const tasks = tasksQuery.data?.items ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title={scope === 'mine' ? 'My Tasks' : 'Tasks'}
        description="Manage deliverables, deadlines, priorities, and Kanban workflows."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Tasks' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  scope === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                All Tasks
              </button>
              <button
                type="button"
                onClick={() => setScope('mine')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  scope === 'mine' ? 'bg-indigo-600 text-white' : 'text-slate-600'
                }`}
              >
                My Tasks
              </button>
            </div>

            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              <button
                type="button"
                aria-label="Table view"
                onClick={() => setViewMode('table')}
                className={`rounded-md p-1.5 cursor-pointer ${
                  viewMode === 'table' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500'
                }`}
              >
                <LayoutList className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Kanban view"
                onClick={() => setViewMode('kanban')}
                className={`rounded-md p-1.5 cursor-pointer ${
                  viewMode === 'kanban' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-500'
                }`}
              >
                <Columns3 className="h-4 w-4" />
              </button>
            </div>

            <PermissionGuard permission={PERMISSIONS.TASK_CREATE}>
              {canReadProjects && (
                <Button
                  onClick={() => {
                    setFormError(null)
                    setCreateOpen(true)
                  }}
                >
                  <Plus className="h-4 w-4" />
                  New Task
                </Button>
              )}
            </PermissionGuard>
          </div>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
          placeholder="Search tasks..."
        />
        <div className="flex flex-wrap items-center gap-3">
          {canReadProjects && (
            <FilterDropdown
              label="Project"
              value={projectFilter}
              onChange={(v) => {
                setProjectFilter(v)
                setPage(1)
              }}
              options={(projectsQuery.data?.items ?? []).map((p) => ({
                label: p.name,
                value: p.id,
              }))}
            />
          )}
          <FilterDropdown
            label="Status"
            value={status}
            onChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
            options={TASK_STATUSES.map((s) => ({
              label: TASK_STATUS_LABELS[s],
              value: s,
            }))}
          />
          <FilterDropdown
            label="Priority"
            value={priority}
            onChange={(v) => {
              setPriority(v)
              setPage(1)
            }}
            options={TASK_PRIORITIES.map((p) => ({
              label: PRIORITY_LABELS[p],
              value: p,
            }))}
          />
        </div>
      </div>

      {viewMode === 'table' ? (
        <DataTable
          data={tasks}
          columns={columns}
          keyExtractor={(t) => t.id}
          isLoading={tasksQuery.isLoading}
          error={tasksQuery.error}
          onRetry={() => tasksQuery.refetch()}
          pagination={tasksQuery.data?.pagination}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l)
            setPage(1)
          }}
          onRowClick={(t) => navigate(`/tasks/${t.id}`)}
          mobileCardRender={(t) => (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-slate-900">{t.title}</p>
                <StatusBadge status={t.status} />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-500">
                <PriorityBadge priority={t.priority} />
                <span>Due {formatDate(t.dueDate)}</span>
              </div>
            </div>
          )}
        />
      ) : tasksQuery.isLoading ? (
        <LoadingSpinner />
      ) : tasksQuery.error ? (
        <ErrorState error={tasksQuery.error} onRetry={() => tasksQuery.refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUSES.map((columnStatus) => {
            const colTasks = tasks.filter((t) => t.status === columnStatus)
            return (
              <div
                key={columnStatus}
                onDragOver={(e) => {
                  if (canUpdateStatus) e.preventDefault()
                }}
                onDrop={() => {
                  if (canUpdateStatus && draggedTaskId) {
                    statusMutation.mutate({ id: draggedTaskId, nextStatus: columnStatus })
                    setDraggedTaskId(null)
                  }
                }}
                className="flex flex-col rounded-xl border border-slate-200 bg-slate-100/70 p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {TASK_STATUS_LABELS[columnStatus]}
                  </h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colTasks.map((task) => (
                    <Card
                      key={task.id}
                      draggable={canUpdateStatus}
                      onDragStart={() => setDraggedTaskId(task.id)}
                      className="cursor-pointer hover:border-indigo-300"
                    >
                      <CardContent className="space-y-2.5 p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/tasks/${task.id}`}
                            className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {task.title}
                          </Link>
                          <PriorityBadge priority={task.priority} />
                        </div>
                        {typeof task.project === 'object' && task.project?.name && (
                          <p className="text-xs text-slate-500">{task.project.name}</p>
                        )}
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>{task.assignee?.name || 'Unassigned'}</span>
                          <span>{formatDate(task.dueDate)}</span>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                  {colTasks.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">No tasks</p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <FormDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Task" size="lg">
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
          <FormErrorAlert message={formError} />
          <Input label="Task Title" error={errors.title?.message} {...register('title')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Project"
              placeholder="Select project"
              error={errors.project?.message}
              options={(projectsQuery.data?.items ?? []).map((p) => ({
                label: p.name,
                value: p.id,
              }))}
              {...register('project')}
            />
            {canReadUsers && (
              <Select
                label="Assignee"
                placeholder="Unassigned"
                error={errors.assignee?.message}
                options={(usersQuery.data?.items ?? []).map((u) => ({
                  label: u.name,
                  value: u.id,
                }))}
                {...register('assignee')}
              />
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select
              label="Status"
              options={TASK_STATUSES.map((s) => ({
                label: TASK_STATUS_LABELS[s],
                value: s,
              }))}
              {...register('status')}
            />
            <Select
              label="Priority"
              options={TASK_PRIORITIES.map((p) => ({
                label: PRIORITY_LABELS[p],
                value: p,
              }))}
              {...register('priority')}
            />
            <Input label="Due Date" type="date" {...register('dueDate')} />
          </div>
          <Textarea label="Description" {...register('description')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Create Task
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Task"
        description={`Delete task "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
