import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Edit3 } from 'lucide-react'
import { userService } from '@/services/user.service'
import { departmentService } from '@/services/department.service'
import { employeeEditSchema } from '@/schemas/domain.schema'
import { getRoleLabel } from '@/constants/roles'
import { PERMISSIONS } from '@/constants/permissions'
import { useAuth } from '@/context/AuthContext'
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
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type EmployeeEditValues = z.infer<typeof employeeEditSchema>

export function EmployeeDetailsPage() {
  const { id = '' } = useParams()
  const { user: currentUser, hasPermission } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('overview')
  const [editOpen, setEditOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const canReadDepartments = hasPermission(PERMISSIONS.DEPARTMENT_READ)
  const isSelf = currentUser?.id === id
  const canAssignDepartment = hasPermission(PERMISSIONS.USER_ASSIGN_DEPARTMENT) && !isSelf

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
    enabled: canReadDepartments && canAssignDepartment,
    retry: false,
  })

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<EmployeeEditValues>({
    resolver: zodResolver(employeeEditSchema),
  })

  useEffect(() => {
    const u = userQuery.data
    if (u) {
      const deptId =
        u.departmentId ||
        (u.department && typeof u.department === 'object'
          ? u.department.id || u.department._id || ''
          : typeof u.department === 'string'
            ? u.department
            : '')
      reset({
        firstName: u.firstName || '',
        lastName: u.lastName || '',
        email: u.email,
        department: deptId,
        designation: u.designation || u.jobTitle || '',
        employeeId: u.employeeId || '',
        phone: u.phone || '',
      })
    }
  }, [userQuery.data, reset])

  const updateMutation = useMutation({
    mutationFn: async (values: EmployeeEditValues) => {
      const payload = isSelf
        ? {
            firstName: values.firstName,
            lastName: values.lastName,
            designation: values.designation,
            phone: values.phone,
          }
        : {
            firstName: values.firstName,
            lastName: values.lastName,
            email: values.email,
            designation: values.designation,
            employeeId: values.employeeId || undefined,
            phone: values.phone,
          }

      const updated = await userService.updateUser(id, payload)
      if (canAssignDepartment && values.department !== undefined) {
        await userService.updateUserDepartment(id, {
          department: values.department || null,
        })
      }
      return updated
    },
    onSuccess: () => {
      toast.success('Employee updated')
      queryClient.invalidateQueries({ queryKey: ['users', id] })
      setEditOpen(false)
      setFormError(null)
    },
    onError: (err) => {
      const result = applyServerErrors(err, setError, [
        'firstName',
        'lastName',
        'email',
        'department',
        'designation',
        'employeeId',
        'phone',
      ])
      setFormError(result.messages.length > 0 ? result.messages.join(' ') : null)
      toast.error('Update failed', normalizeApiError(err).message)
    },
  })

  if (userQuery.isLoading) return <LoadingSpinner />
  if (userQuery.error || !userQuery.data) {
    return <ErrorState error={userQuery.error} onRetry={() => userQuery.refetch()} />
  }

  const emp = userQuery.data
  const deptName =
    emp.department && typeof emp.department === 'object'
      ? emp.department.name
      : emp.department || 'Unassigned'

  return (
    <div className="space-y-6">
      <PageHeader
        title={emp.name}
        description={emp.designation || emp.jobTitle || emp.email}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Employees', to: '/employees' },
          { label: emp.name },
        ]}
        actions={
          <PermissionGuard permission={PERMISSIONS.USER_UPDATE}>
            <Button
              onClick={() => {
                setFormError(null)
                setEditOpen(true)
              }}
            >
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
                <Badge variant="primary">{getRoleLabel(emp.role)}</Badge>
                <StatusBadge
                  status={emp.status ?? (emp.isActive === false ? 'inactive' : 'active')}
                />
              </div>
            </div>
          </div>
          <div className="text-sm text-slate-600">
            <p>
              <span className="text-slate-400">Department:</span> {deptName}
            </p>
            <p className="mt-1">
              <span className="text-slate-400">Joined:</span>{' '}
              {formatDate(emp.dateOfJoining || emp.createdAt)}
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
              <p className="text-xs text-slate-500">Employee ID</p>
              <p className="font-medium text-slate-900">{emp.employeeId || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Designation</p>
              <p className="font-medium text-slate-900">{emp.designation || emp.jobTitle || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Phone</p>
              <p className="font-medium text-slate-900">{emp.phone || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Role</p>
              <p className="font-medium text-slate-900">{getRoleLabel(emp.role)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Department</p>
              <p className="font-medium text-slate-900">{deptName}</p>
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
          <FormErrorAlert message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="First Name" error={errors.firstName?.message} {...register('firstName')} />
            <Input label="Last Name" error={errors.lastName?.message} {...register('lastName')} />
          </div>
          {!isSelf && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Email" error={errors.email?.message} {...register('email')} />
              <Input label="Employee ID" {...register('employeeId')} />
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Designation" {...register('designation')} />
            <Input label="Phone" {...register('phone')} />
          </div>
          {canAssignDepartment && canReadDepartments && (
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
    </div>
  )
}
