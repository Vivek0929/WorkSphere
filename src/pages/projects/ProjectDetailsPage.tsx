import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Download, Edit3, Plus, UserMinus } from 'lucide-react'
import { projectService } from '@/services/project.service'
import { documentService } from '@/services/document.service'
import { userService } from '@/services/user.service'
import { departmentService } from '@/services/department.service'
import { projectSchema } from '@/schemas/domain.schema'
import {
  PRIORITY_LABELS,
  PROJECT_STATUSES,
  PROJECT_STATUS_LABELS,
  TASK_PRIORITIES,
  getRoleLabel,
} from '@/constants/roles'
import { PERMISSIONS } from '@/constants/permissions'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Tabs } from '@/components/ui/Tabs'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { PriorityBadge, StatusBadge } from '@/components/common/StatusBadge'
import { UserAvatar } from '@/components/common/UserAvatar'
import { ActivityTimeline } from '@/components/common/ActivityTimeline'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDate, formatFileSize } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type ProjectValues = z.infer<typeof projectSchema>

export function ProjectDetailsPage() {
  const { id = '' } = useParams()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { hasPermission } = useAuth()
  const canReadUsers = hasPermission(PERMISSIONS.USER_READ)
  const canReadDepartments = hasPermission(PERMISSIONS.DEPARTMENT_READ)
  const [formError, setFormError] = useState<string | null>(null)

  const [activeTab, setActiveTab] = useState('overview')
  const [editOpen, setEditOpen] = useState(false)
  const [memberModalOpen, setMemberModalOpen] = useState(false)
  const [newMemberId, setNewMemberId] = useState('')

  const projectQuery = useQuery({
    queryKey: ['projects', id],
    queryFn: () => projectService.getProjectById(id),
    enabled: Boolean(id),
  })

  const tasksQuery = useQuery({
    queryKey: ['projects', id, 'tasks'],
    queryFn: () => projectService.getProjectTasks(id),
    enabled: Boolean(id),
  })

  const membersQuery = useQuery({
    queryKey: ['projects', id, 'members'],
    queryFn: () => projectService.getProjectMembers(id),
    enabled: Boolean(id),
  })

  const documentsQuery = useQuery({
    queryKey: ['projects', id, 'documents'],
    queryFn: () => documentService.getProjectDocuments(id),
    enabled: Boolean(id),
  })

  const activityQuery = useQuery({
    queryKey: ['projects', id, 'activity'],
    queryFn: () => projectService.getProjectActivity(id),
    enabled: Boolean(id) && activeTab === 'activity',
  })

  const usersQuery = useQuery({
    queryKey: ['users', 'options'],
    queryFn: () => userService.getUsers({ limit: 100 }),
    enabled: canReadUsers,
    retry: false,
  })

  const departmentsQuery = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: () => departmentService.getDepartments({ limit: 100 }),
    enabled: canReadDepartments,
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
  })

  useEffect(() => {
    const p = projectQuery.data
    if (p) {
      const deptId =
        p.department && typeof p.department === 'object'
          ? p.department.id || p.department._id || ''
          : typeof p.department === 'string'
            ? p.department
            : ''
      reset({
        name: p.name,
        code: p.code || '',
        description: p.description || '',
        status: p.status,
        priority: p.priority || 'medium',
        department: deptId,
        manager: p.manager?.id || p.manager?._id || '',
        startDate: p.startDate ? p.startDate.slice(0, 10) : '',
        endDate: p.endDate ? p.endDate.slice(0, 10) : '',
        budget: typeof p.budget === 'number' ? p.budget : undefined,
        progress: p.progress ?? 0,
      })
    }
  }, [projectQuery.data, reset])

  const updateMutation = useMutation({
    mutationFn: (values: ProjectValues) =>
      projectService.updateProject(id, {
        name: values.name,
        code: values.code,
        description: values.description,
        status: values.status,
        priority: values.priority,
        department: values.department || null,
        manager: values.manager || null,
        startDate: values.startDate || null,
        endDate: values.endDate || null,
        budget:
          typeof values.budget === 'number' && !Number.isNaN(values.budget)
            ? values.budget
            : undefined,
        progress: typeof values.progress === 'number' && !Number.isNaN(values.progress) ? values.progress : undefined,
      }),
    onSuccess: () => {
      toast.success('Project updated')
      queryClient.invalidateQueries({ queryKey: ['projects', id] })
      setEditOpen(false)
      setFormError(null)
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
      toast.error('Update failed', normalizeApiError(err).message)
    },
  })

  const statusMutation = useMutation({
    mutationFn: (status: string) => projectService.updateProjectStatus(id, { status }),
    onSuccess: () => {
      toast.success('Project status updated')
      queryClient.invalidateQueries({ queryKey: ['projects', id] })
    },
    onError: (err) => toast.error('Status update failed', normalizeApiError(err).message),
  })

  const addMemberMutation = useMutation({
    mutationFn: () => projectService.addProjectMember(id, { userId: newMemberId }),
    onSuccess: () => {
      toast.success('Member added to project')
      queryClient.invalidateQueries({ queryKey: ['projects', id, 'members'] })
      setMemberModalOpen(false)
      setNewMemberId('')
    },
    onError: (err) => toast.error('Failed to add member', normalizeApiError(err).message),
  })

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => projectService.removeProjectMember(id, userId),
    onSuccess: () => {
      toast.success('Member removed')
      queryClient.invalidateQueries({ queryKey: ['projects', id, 'members'] })
    },
    onError: (err) => toast.error('Failed to remove member', normalizeApiError(err).message),
  })

  if (projectQuery.isLoading) return <LoadingSpinner />
  if (projectQuery.error || !projectQuery.data) {
    return <ErrorState error={projectQuery.error} onRetry={() => projectQuery.refetch()} />
  }

  const project = projectQuery.data
  const progress = Math.min(100, Math.max(0, Number(project.progress ?? 0)))
  const deptName =
    project.department && typeof project.department === 'object'
      ? project.department.name
      : project.department || '—'

  return (
    <div className="space-y-6">
      <PageHeader
        title={project.name}
        description={project.description || 'Project delivery workspace'}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Projects', to: '/projects' },
          { label: project.name },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <PermissionGuard permission={PERMISSIONS.PROJECT_UPDATE}>
              <select
                aria-label="Update project status"
                value={project.status}
                onChange={(e) => statusMutation.mutate(e.target.value)}
                className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {PROJECT_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
              <Button
                onClick={() => {
                  setFormError(null)
                  setEditOpen(true)
                }}
              >
                <Edit3 className="h-4 w-4" />
                Edit Project
              </Button>
            </PermissionGuard>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Status"
          value={
            PROJECT_STATUS_LABELS[project.status as keyof typeof PROJECT_STATUS_LABELS] ||
            project.status
          }
        />
        <StatCard title="Progress" value={`${progress}%`} />
        <StatCard
          title="Tasks"
          value={tasksQuery.data?.pagination.total ?? project.taskCount ?? 0}
        />
        <StatCard
          title="Members"
          value={membersQuery.data?.items.length ?? project.memberCount ?? 0}
        />
      </div>

      <Tabs
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'tasks', label: 'Tasks', count: tasksQuery.data?.pagination.total },
          { id: 'members', label: 'Team Members', count: membersQuery.data?.items.length },
          { id: 'documents', label: 'Documents', count: documentsQuery.data?.pagination.total },
          { id: 'activity', label: 'Activity' },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'overview' && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Project Details</CardTitle>
            <div className="flex items-center gap-2">
              <PriorityBadge priority={project.priority} />
              <StatusBadge status={project.status} />
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                <span>Completion Progress</span>
                <span className="font-semibold text-slate-800">{progress}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-xs text-slate-500">Project Manager</p>
                <p className="font-medium text-slate-900">{project.manager?.name || '—'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Department</p>
                <p className="font-medium text-slate-900">{deptName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Start Date</p>
                <p className="font-medium text-slate-900">{formatDate(project.startDate)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">End Date</p>
                <p className="font-medium text-slate-900">{formatDate(project.endDate)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'tasks' && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Project Tasks</CardTitle>
            <Link to={`/tasks?project=${project.id}`}>
              <Button size="sm" variant="outline">
                Open Task Board
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {tasksQuery.isLoading ? (
              <LoadingSpinner />
            ) : tasksQuery.error ? (
              <ErrorState error={tasksQuery.error} onRetry={() => tasksQuery.refetch()} />
            ) : (tasksQuery.data?.items ?? []).length === 0 ? (
              <EmptyState title="No tasks in this project yet" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {tasksQuery.data!.items.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <Link
                        to={`/tasks/${t.id}`}
                        className="text-sm font-medium text-slate-900 hover:text-indigo-600"
                      >
                        {t.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {t.assignee?.name || 'Unassigned'} · Due {formatDate(t.dueDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={t.priority} />
                      <StatusBadge status={t.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'members' && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Team Members</CardTitle>
            <PermissionGuard permission={PERMISSIONS.PROJECT_MANAGE_MEMBERS}>
              {canReadUsers && (
                <Button size="sm" onClick={() => setMemberModalOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add Member
                </Button>
              )}
            </PermissionGuard>
          </CardHeader>
          <CardContent>
            {membersQuery.isLoading ? (
              <LoadingSpinner />
            ) : membersQuery.error ? (
              <ErrorState error={membersQuery.error} onRetry={() => membersQuery.refetch()} />
            ) : (membersQuery.data?.items ?? []).length === 0 ? (
              <EmptyState title="No team members assigned" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {membersQuery.data!.items.map((m, idx) => {
                  const uid = m.userId || m.user?.id || m.id || m._id || ''
                  const name = m.user?.name || m.name || 'Team Member'
                  const email = m.user?.email || m.email || ''
                  const role = m.user?.role || m.role
                  return (
                    <li key={uid || idx} className="flex items-center justify-between py-3">
                      <div className="flex items-center gap-3">
                        <UserAvatar name={name} src={m.user?.avatar} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-slate-900">{name}</p>
                          <p className="text-xs text-slate-500">
                            {email} {role ? `· ${getRoleLabel(role)}` : ''}
                          </p>
                        </div>
                      </div>
                      <PermissionGuard permission={PERMISSIONS.PROJECT_MANAGE_MEMBERS}>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={!uid || removeMemberMutation.isPending}
                          onClick={() => uid && removeMemberMutation.mutate(uid)}
                        >
                          <UserMinus className="h-4 w-4 text-red-600" />
                        </Button>
                      </PermissionGuard>
                    </li>
                  )
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'documents' && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Project Documents</CardTitle>
            <Link to={`/documents?project=${project.id}`}>
              <Button size="sm" variant="outline">
                Open Document Library
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {documentsQuery.isLoading ? (
              <LoadingSpinner />
            ) : documentsQuery.error ? (
              <ErrorState error={documentsQuery.error} onRetry={() => documentsQuery.refetch()} />
            ) : (documentsQuery.data?.items ?? []).length === 0 ? (
              <EmptyState title="No documents uploaded for this project" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {documentsQuery.data!.items.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between py-3">
                    <div>
                      <Link
                        to={`/documents/${doc.id}`}
                        className="text-sm font-medium text-slate-900 hover:text-indigo-600"
                      >
                        {doc.title || doc.originalName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {doc.mimeType || 'File'} · {formatFileSize(doc.size)}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        documentService
                          .downloadDocument(doc.id, doc.originalName || doc.title)
                          .catch((err) =>
                            toast.error('Download failed', normalizeApiError(err).message),
                          )
                      }
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'activity' && (
        <Card>
          <CardHeader>
            <CardTitle>Project Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activityQuery.isLoading ? (
              <LoadingSpinner />
            ) : activityQuery.error ? (
              <ErrorState error={activityQuery.error} onRetry={() => activityQuery.refetch()} />
            ) : (
              <ActivityTimeline items={activityQuery.data?.items ?? []} />
            )}
          </CardContent>
        </Card>
      )}

      <FormDialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Project" size="lg">
        <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))} className="space-y-4">
          <FormErrorAlert message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Project Name" error={errors.name?.message} {...register('name')} />
            <Input label="Project Code" error={errors.code?.message} {...register('code')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
            <Input label="Progress (%)" type="number" min={0} max={100} {...register('progress', { valueAsNumber: true })} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {canReadDepartments && (
              <Select
                label="Department"
                placeholder="Unassigned"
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
                placeholder="Unassigned"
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
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={updateMutation.isPending}>
              Save Changes
            </Button>
          </div>
        </form>
      </FormDialog>

      <FormDialog
        open={memberModalOpen}
        onClose={() => setMemberModalOpen(false)}
        title="Add Project Member"
        size="sm"
      >
        <div className="space-y-4">
          <Select
            label="Employee"
            placeholder="Select employee"
            value={newMemberId}
            onChange={(e) => setNewMemberId(e.target.value)}
            options={(usersQuery.data?.items ?? []).map((u) => ({
              label: `${u.name} (${getRoleLabel(u.role)})`,
              value: u.id,
            }))}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setMemberModalOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!newMemberId}
              isLoading={addMemberMutation.isPending}
              onClick={() => addMemberMutation.mutate()}
            >
              Add Member
            </Button>
          </div>
        </div>
      </FormDialog>
    </div>
  )
}
