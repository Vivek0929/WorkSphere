import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { FolderKanban, Plus, Trash2 } from 'lucide-react'
import { projectService } from '@/services/project.service'
import { departmentService } from '@/services/department.service'
import { userService } from '@/services/user.service'
import { projectSchema } from '@/schemas/domain.schema'
import {
  PRIORITY_LABELS,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  TASK_PRIORITIES,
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
import { Input, Select, Textarea } from '@/components/ui/Input'
import type { Project } from '@/types/models'
import { formatDate } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type ProjectValues = z.infer<typeof projectSchema>

export function ProjectsListPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { hasPermission } = useAuth()
  const canReadDepartments = hasPermission(PERMISSIONS.DEPARTMENT_READ)
  const canReadUsers = hasPermission(PERMISSIONS.USER_READ)
  const [formError, setFormError] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const debouncedSearch = useDebounce(search)

  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['projects', { page, limit, search: debouncedSearch, status, priority }],
    queryFn: () =>
      projectService.getProjects({
        page,
        limit,
        search: debouncedSearch,
        status,
        priority,
      }),
  })

  const departmentsQuery = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: () => departmentService.getDepartments({ limit: 100 }),
    enabled: canReadDepartments,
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
  } = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: { status: 'planning', priority: 'medium' },
  })

  const createMutation = useMutation({
    mutationFn: (values: ProjectValues) =>
      projectService.createProject({
        name: values.name,
        code: values.code,
        description: values.description || undefined,
        status: values.status,
        priority: values.priority,
        department: values.department || undefined,
        manager: values.manager || undefined,
        startDate: values.startDate || undefined,
        endDate: values.endDate || undefined,
        budget: typeof values.budget === 'number' && !Number.isNaN(values.budget) ? values.budget : undefined,
      }),
    onSuccess: (created) => {
      toast.success('Project created', created.name)
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setCreateOpen(false)
      setFormError(null)
      reset({ status: 'planning', priority: 'medium' })
    },
    onError: (err) => {
      const result = applyServerErrors(err, setError, [
        'name',
        'code',
        'description',
        'status',
        'priority',
        'department',
        'manager',
        'startDate',
        'endDate',
        'budget',
        'progress',
      ])
      setFormError(result.messages.length > 0 ? result.messages.join(' ') : null)
      toast.error('Creation failed', normalizeApiError(err).message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => projectService.deleteProject(id),
    onSuccess: () => {
      toast.success('Project deleted')
      queryClient.invalidateQueries({ queryKey: ['projects'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  const columns: ColumnDef<Project>[] = [
    {
      key: 'name',
      header: 'Project',
      render: (project) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <FolderKanban className="h-4 w-4" />
          </div>
          <div>
            <Link
              to={`/projects/${project.id}`}
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-slate-900 hover:text-indigo-600"
            >
              {project.name}
            </Link>
            <p className="text-xs text-slate-500">
              {project.code ? `${project.code} · ` : ''}
              {project.manager?.name ? `Lead: ${project.manager.name}` : 'Project'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (project) => <StatusBadge status={project.status} />,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (project) => <PriorityBadge priority={project.priority} />,
    },
    {
      key: 'progress',
      header: 'Progress',
      render: (project) => {
        const pct = Math.min(100, Math.max(0, Number(project.progress ?? 0)))
        return (
          <div className="flex items-center gap-2 min-w-[110px]">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full bg-indigo-600" style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs font-medium text-slate-600">{pct}%</span>
          </div>
        )
      },
    },
    {
      key: 'dates',
      header: 'Timeline',
      render: (project) => (
        <span className="text-xs text-slate-500 whitespace-nowrap">
          {formatDate(project.startDate)} → {formatDate(project.endDate)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (project) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <PermissionGuard permission={PERMISSIONS.PROJECT_DELETE}>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Delete project"
              onClick={() => setDeleteTarget(project)}
            >
              <Trash2 className="h-4 w-4 text-red-600" />
            </Button>
          </PermissionGuard>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Track active initiatives, milestones, team members, and project delivery."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Projects' }]}
        actions={
          <PermissionGuard permission={PERMISSIONS.PROJECT_CREATE}>
            <Button
              onClick={() => {
                setFormError(null)
                setCreateOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              New Project
            </Button>
          </PermissionGuard>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
          placeholder="Search projects..."
        />
        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Status"
            value={status}
            onChange={(v) => {
              setStatus(v)
              setPage(1)
            }}
            options={PROJECT_STATUSES.map((s) => ({
              label: PROJECT_STATUS_LABELS[s],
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

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(p) => p.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        pagination={data?.pagination}
        onPageChange={setPage}
        onLimitChange={(l) => {
          setLimit(l)
          setPage(1)
        }}
        onRowClick={(p) => navigate(`/projects/${p.id}`)}
        mobileCardRender={(p) => (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-slate-900">{p.name}</p>
              <StatusBadge status={p.status} />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>{p.priority ? PRIORITY_LABELS[p.priority as keyof typeof PRIORITY_LABELS] || p.priority : 'Medium'} priority</span>
              <span>{p.progress ?? 0}% complete</span>
            </div>
          </div>
        )}
      />

      <FormDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Project" size="lg">
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
          <FormErrorAlert message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Project Name" error={errors.name?.message} {...register('name')} />
            <Input label="Project Code" placeholder="PRJ-101" error={errors.code?.message} {...register('code')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Status"
              options={PROJECT_STATUSES.map((s) => ({
                label: PROJECT_STATUS_LABELS[s],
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
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {canReadDepartments && (
              <Select
                label="Department"
                placeholder="Select department (optional)"
                error={errors.department?.message}
                options={(departmentsQuery.data?.items ?? []).map((d) => ({
                  label: d.name,
                  value: d.id,
                }))}
                {...register('department')}
              />
            )}
            {canReadUsers && (
              <Select
                label="Project Manager"
                placeholder="Default to me"
                error={errors.manager?.message}
                options={(usersQuery.data?.items ?? []).map((u) => ({
                  label: u.name,
                  value: u.id,
                }))}
                {...register('manager')}
              />
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Start Date"
              type="date"
              error={errors.startDate?.message}
              {...register('startDate')}
            />
            <Input
              label="End Date"
              type="date"
              error={errors.endDate?.message}
              {...register('endDate')}
            />
            <Input
              label="Budget"
              type="number"
              min={0}
              error={errors.budget?.message}
              {...register('budget', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
            />
          </div>
          <Textarea label="Description" {...register('description')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Create Project
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Project"
        description={`Delete project "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
