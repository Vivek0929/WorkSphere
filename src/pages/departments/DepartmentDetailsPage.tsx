import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Edit3, FolderKanban, Users } from 'lucide-react'
import { departmentService } from '@/services/department.service'
import { userService } from '@/services/user.service'
import { departmentSchema } from '@/schemas/domain.schema'
import { PERMISSIONS } from '@/constants/permissions'
import { getRoleLabel } from '@/constants/roles'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Tabs } from '@/components/ui/Tabs'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { StatusBadge } from '@/components/common/StatusBadge'
import { UserAvatar } from '@/components/common/UserAvatar'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type DepartmentValues = z.infer<typeof departmentSchema>

export function DepartmentDetailsPage() {
  const { id = '' } = useParams()
  const { hasPermission } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('employees')
  const [editOpen, setEditOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const canReadUsers = hasPermission(PERMISSIONS.USER_READ)
  const canAssignManager = hasPermission(PERMISSIONS.DEPARTMENT_ASSIGN_MANAGER)

  const deptQuery = useQuery({
    queryKey: ['departments', id],
    queryFn: () => departmentService.getDepartmentById(id),
    enabled: Boolean(id),
  })

  const statsQuery = useQuery({
    queryKey: ['departments', id, 'statistics'],
    queryFn: () => departmentService.getDepartmentStatistics(id),
    enabled: Boolean(id),
    retry: false,
  })

  const employeesQuery = useQuery({
    queryKey: ['departments', id, 'employees'],
    queryFn: () => departmentService.getDepartmentEmployees(id),
    enabled: Boolean(id),
  })

  const projectsQuery = useQuery({
    queryKey: ['departments', id, 'projects'],
    queryFn: () => departmentService.getDepartmentProjects(id),
    enabled: Boolean(id),
  })

  const usersQuery = useQuery({
    queryKey: ['users', 'manager-options'],
    queryFn: () => userService.getUsers({ limit: 100 }),
    enabled: canReadUsers && canAssignManager,
    retry: false,
  })

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<DepartmentValues>({
    resolver: zodResolver(departmentSchema),
  })

  useEffect(() => {
    if (deptQuery.data) {
      reset({
        name: deptQuery.data.name,
        code: deptQuery.data.code || '',
        description: deptQuery.data.description || '',
        location: deptQuery.data.location || '',
        budget: typeof deptQuery.data.budget === 'number' ? deptQuery.data.budget : undefined,
        status: (deptQuery.data.status as 'active' | 'inactive') || 'active',
        manager: deptQuery.data.managerId || deptQuery.data.manager?.id || deptQuery.data.manager?._id || '',
      })
    }
  }, [deptQuery.data, reset])

  const updateMutation = useMutation({
    mutationFn: async (values: DepartmentValues) => {
      const updated = await departmentService.updateDepartment(id, {
        name: values.name,
        code: values.code,
        description: values.description,
        location: values.location,
        budget:
          typeof values.budget === 'number' && !Number.isNaN(values.budget)
            ? values.budget
            : undefined,
        status: values.status,
      })
      if (canAssignManager && canReadUsers) {
        await departmentService.assignManager(id, { manager: values.manager || null })
      }
      return updated
    },
    onSuccess: () => {
      toast.success('Department updated')
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      setEditOpen(false)
      setFormError(null)
    },
    onError: (err) => {
      const result = applyServerErrors(err, setError, [
        'name',
        'code',
        'description',
        'manager',
        'location',
        'budget',
        'status',
      ])
      setFormError(result.messages.length > 0 ? result.messages.join(' ') : null)
      toast.error('Update failed', normalizeApiError(err).message)
    },
  })

  if (deptQuery.isLoading) return <LoadingSpinner />
  if (deptQuery.error || !deptQuery.data) {
    return <ErrorState error={deptQuery.error} onRetry={() => deptQuery.refetch()} />
  }

  const dept = deptQuery.data
  const stats = statsQuery.data

  return (
    <div className="space-y-6">
      <PageHeader
        title={dept.name}
        description={dept.description || 'Department overview, staffing, and initiatives'}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Departments', to: '/departments' },
          { label: dept.name },
        ]}
        actions={
          <PermissionGuard permission={PERMISSIONS.DEPARTMENT_UPDATE}>
            <Button
              onClick={() => {
                setFormError(null)
                setEditOpen(true)
              }}
            >
              <Edit3 className="h-4 w-4" />
              Edit Department
            </Button>
          </PermissionGuard>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Employees"
          value={
            stats?.employees?.total ??
            dept.stats?.employees ??
            employeesQuery.data?.pagination.total ??
            dept.employeeCount ??
            0
          }
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          title="Projects"
          value={
            stats?.projects?.total ??
            dept.stats?.projects ??
            projectsQuery.data?.pagination.total ??
            dept.projectCount ??
            0
          }
          icon={<FolderKanban className="h-5 w-5" />}
        />
        <StatCard
          title="Completed Tasks"
          value={stats?.tasks?.byStatus?.done ?? 0}
          subtitle={
            typeof stats?.tasks?.completionRate === 'number'
              ? `${stats.tasks.completionRate}% completion`
              : undefined
          }
        />
        <StatCard
          title="Manager"
          value={dept.manager?.name || 'Unassigned'}
          subtitle={dept.location || undefined}
        />
      </div>

      <Tabs
        tabs={[
          { id: 'employees', label: 'Employees', count: employeesQuery.data?.pagination.total },
          { id: 'projects', label: 'Projects', count: projectsQuery.data?.pagination.total },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'employees' && (
        <Card>
          <CardHeader>
            <CardTitle>Department Employees</CardTitle>
          </CardHeader>
          <CardContent>
            {employeesQuery.isLoading ? (
              <LoadingSpinner />
            ) : employeesQuery.error ? (
              <ErrorState error={employeesQuery.error} onRetry={() => employeesQuery.refetch()} />
            ) : (employeesQuery.data?.items ?? []).length === 0 ? (
              <EmptyState title="No employees assigned to this department" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {employeesQuery.data!.items.map((emp) => (
                  <li key={emp.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar name={emp.name} src={emp.avatar} size="sm" />
                      <div>
                        <Link
                          to={`/employees/${emp.id}`}
                          className="text-sm font-medium text-slate-900 hover:text-indigo-600"
                        >
                          {emp.name}
                        </Link>
                        <p className="text-xs text-slate-500">{getRoleLabel(emp.role)}</p>
                      </div>
                    </div>
                    <StatusBadge status={emp.status || 'active'} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'projects' && (
        <Card>
          <CardHeader>
            <CardTitle>Department Projects</CardTitle>
          </CardHeader>
          <CardContent>
            {projectsQuery.isLoading ? (
              <LoadingSpinner />
            ) : projectsQuery.error ? (
              <ErrorState error={projectsQuery.error} onRetry={() => projectsQuery.refetch()} />
            ) : (projectsQuery.data?.items ?? []).length === 0 ? (
              <EmptyState title="No projects in this department" />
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

      <FormDialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Department">
        <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))} className="space-y-4">
          <FormErrorAlert message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Department Name" error={errors.name?.message} {...register('name')} />
            <Input label="Code" error={errors.code?.message} {...register('code')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Location" error={errors.location?.message} {...register('location')} />
            {canAssignManager && canReadUsers && (
              <Select
                label="Manager"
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Budget"
              type="number"
              min={0}
              error={errors.budget?.message}
              {...register('budget', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
            />
            <Select
              label="Status"
              error={errors.status?.message}
              options={[
                { label: 'Active', value: 'active' },
                { label: 'Inactive', value: 'inactive' },
              ]}
              {...register('status')}
            />
          </div>
          <Textarea label="Description" error={errors.description?.message} {...register('description')} />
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
