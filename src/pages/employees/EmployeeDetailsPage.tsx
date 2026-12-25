import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Edit3 } from 'lucide-react'
import { userService } from '@/services/user.service'
import { departmentService } from '@/services/department.service'
import { employeeSchema } from '@/schemas/domain.schema'
import { ALL_ROLES } from '@/constants/roles'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Tabs } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { StatusBadge, PriorityBadge } from '@/components/common/StatusBadge'
import { UserAvatar } from '@/components/common/UserAvatar'
import { ActivityTimeline } from '@/components/common/ActivityTimeline'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDate } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'

type EmployeeValues = z.infer<typeof employeeSchema>

export function EmployeeDetailsPage() {
  const { id = '' } = useParams()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('overview')
  const [editOpen, setEditOpen] = useState(false)

  const userQuery = useQuery({
    queryKey: ['users', id],
    queryFn: () => userService.getUserById(id),
    enabled: Boolean(id),
  })

  const projectsQuery = useQuery({
    queryKey: ['users', id, 'projects'],
    queryFn: () => userService.getUserProjects(id),
    enabled: Boolean(id) && activeTab === 'projects',
  })

  const tasksQuery = useQuery({
    queryKey: ['users', id, 'tasks'],
    queryFn: () => userService.getUserTasks(id),
    enabled: Boolean(id) && activeTab === 'tasks',
  })

  const activityQuery = useQuery({
    queryKey: ['users', id, 'activity'],
    queryFn: () => userService.getUserActivity(id),
    enabled: Boolean(id) && activeTab === 'activity',
  })

  const departmentsQuery = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: () => departmentService.getDepartments({ limit: 100 }),
    retry: false,
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EmployeeValues>({
    resolver: zodResolver(employeeSchema),
  })

  useEffect(() => {
    const u = userQuery.data
    if (u) {
      reset({
        name: u.name,
        email: u.email,
        role: u.role,
        departmentId: u.departmentId || (typeof u.department === 'object' ? u.department?.id : ''),
        jobTitle: u.jobTitle || '',
        phone: u.phone || '',
        status: (u.status as 'active' | 'inactive' | 'suspended') || 'active',
      })
    }
  }, [userQuery.data, reset])

  const updateMutation = useMutation({
    mutationFn: async (values: EmployeeValues) => {
      const updated = await userService.updateUser(id, {
        name: values.name,
        email: values.email,
        jobTitle: values.jobTitle,
        phone: values.phone,
      })
      if (values.departmentId !== undefined) {
        await userService.updateUserDepartment(id, {
          departmentId: values.departmentId || null,
        })
      }
      return updated
    },
    onSuccess: () => {
      toast.success('Employee updated')
      queryClient.invalidateQueries({ queryKey: ['users', id] })
      setEditOpen(false)
    },
    onError: (err) => toast.error('Update failed', normalizeApiError(err).message),
  })

  if (userQuery.isLoading) return <LoadingSpinner />
  if (userQuery.error || !userQuery.data) {
    return <ErrorState error={userQuery.error} onRetry={() => userQuery.refetch()} />
  }

  const emp = userQuery.data

  return (
    <div className="space-y-6">
      <PageHeader
        title={emp.name}
        description={emp.jobTitle || emp.email}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Employees', to: '/employees' },
          { label: emp.name },
        ]}
        actions={
          <PermissionGuard permission={PERMISSIONS.USERS_UPDATE}>
            <Button onClick={() => setEditOpen(true)}>
              <Edit3 className="h-4 w-4" />
              Edit Employee
            </Button>
          </PermissionGuard>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <UserAvatar name={emp.name} src={emp.avatar} size="lg" />
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{emp.name}</h2>
              <p className="text-sm text-slate-500">{emp.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge variant="primary">{emp.role}</Badge>
                <StatusBadge
                  status={emp.status ?? (emp.isActive === false ? 'inactive' : 'active')}
                />
              </div>
            </div>
          </div>
          <div className="text-sm text-slate-600">
            <p>
              <span className="text-slate-400">Department:</span>{' '}
              {typeof emp.department === 'object' ? emp.department?.name : emp.department || 'Unassigned'}
            </p>
            <p className="mt-1">
              <span className="text-slate-400">Joined:</span> {formatDate(emp.createdAt)}
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs
        tabs={[
          { id: 'overview', label: 'Overview' },
          { id: 'projects', label: 'Projects' },
          { id: 'tasks', label: 'Tasks' },
          { id: 'activity', label: 'Activity' },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'overview' && (
        <Card>
          <CardHeader>
            <CardTitle>Profile Overview</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="font-medium text-slate-900">{emp.name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Email</p>
              <p className="font-medium text-slate-900">{emp.email}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Job Title</p>
              <p className="font-medium text-slate-900">{emp.jobTitle || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Phone</p>
              <p className="font-medium text-slate-900">{emp.phone || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Role</p>
              <p className="font-medium text-slate-900">{emp.role}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Department</p>
              <p className="font-medium text-slate-900">
                {typeof emp.department === 'object' ? emp.department?.name : emp.department || '—'}
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'projects' && (
        <Card>
          <CardHeader>
            <CardTitle>Assigned Projects</CardTitle>
          </CardHeader>
          <CardContent>
            {projectsQuery.isLoading ? (
              <LoadingSpinner />
            ) : projectsQuery.error ? (
              <ErrorState error={projectsQuery.error} onRetry={() => projectsQuery.refetch()} />
            ) : (projectsQuery.data?.items ?? []).length === 0 ? (
              <EmptyState title="No assigned projects" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {projectsQuery.data!.items.map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-3">
                    <Link
                      to={`/projects/${p.id}`}
                      className="text-sm font-medium text-slate-900 hover:text-indigo-600"
                    >
                      {p.name}
                    </Link>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'tasks' && (
        <Card>
          <CardHeader>
            <CardTitle>Assigned Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            {tasksQuery.isLoading ? (
              <LoadingSpinner />
            ) : tasksQuery.error ? (
              <ErrorState error={tasksQuery.error} onRetry={() => tasksQuery.refetch()} />
            ) : (tasksQuery.data?.items ?? []).length === 0 ? (
              <EmptyState title="No assigned tasks" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {tasksQuery.data!.items.map((t) => (
                  <li key={t.id} className="flex items-center justify-between py-3">
                    <Link
                      to={`/tasks/${t.id}`}
                      className="text-sm font-medium text-slate-900 hover:text-indigo-600"
                    >
                      {t.title}
                    </Link>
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

      {activeTab === 'activity' && (
        <Card>
          <CardHeader>
            <CardTitle>Employee Activity</CardTitle>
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

      <FormDialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Employee">
        <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))} className="space-y-4">
          <Input label="Full Name" error={errors.name?.message} {...register('name')} />
          <Input label="Email" error={errors.email?.message} {...register('email')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Job Title" {...register('jobTitle')} />
            <Input label="Phone" {...register('phone')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Department"
              placeholder="Unassigned"
              options={(departmentsQuery.data?.items ?? []).map((d) => ({
                label: d.name,
                value: d.id,
              }))}
              {...register('departmentId')}
            />
            <Select
              label="Role"
              disabled
              options={ALL_ROLES.map((r) => ({ label: r, value: r }))}
              {...register('role')}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={updateMutation.isPending}>
              Save Changes
            </Button>
          </div>
        </form>
      </FormDialog>
    </div>
  )
}
