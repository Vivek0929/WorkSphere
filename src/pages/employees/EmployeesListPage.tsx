import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Shield, Trash2, UserCheck, UserX } from 'lucide-react'
import { userService } from '@/services/user.service'
import { departmentService } from '@/services/department.service'
import { employeeCreateSchema } from '@/schemas/domain.schema'
import { ALL_ROLES, ROLES, getRoleLabel } from '@/constants/roles'
import { PERMISSIONS } from '@/constants/permissions'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useDebounce } from '@/hooks/useDebounce'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput } from '@/components/common/SearchInput'
import { FilterDropdown } from '@/components/common/FilterDropdown'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { UserAvatar } from '@/components/common/UserAvatar'
import { ConfirmDialog, FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import type { User } from '@/types/models'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type EmployeeValues = z.infer<typeof employeeCreateSchema>

export function EmployeesListPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { hasPermission } = useAuth()
  const canReadDepartments = hasPermission(PERMISSIONS.DEPARTMENT_READ)
  const [formError, setFormError] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const debouncedSearch = useDebounce(search)

  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null)
  const [statusConfirm, setStatusConfirm] = useState<{ user: User; nextStatus: string } | null>(
    null,
  )
  const [roleModalUser, setRoleModalUser] = useState<User | null>(null)
  const [selectedRole, setSelectedRole] = useState('')

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: [
      'users',
      { page, limit, search: debouncedSearch, role: roleFilter, status: statusFilter },
    ],
    queryFn: () =>
      userService.getUsers({
        page,
        limit,
        search: debouncedSearch,
        role: roleFilter,
        status: statusFilter,
      }),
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
  } = useForm<EmployeeValues>({
    resolver: zodResolver(employeeCreateSchema),
    defaultValues: { role: ROLES.EMPLOYEE, status: 'active' },
  })

  const createMutation = useMutation({
    mutationFn: (values: EmployeeValues) =>
      userService.createUser({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        role: values.role,
        department: values.department || undefined,
        designation: values.designation || undefined,
        employeeId: values.employeeId || undefined,
        phone: values.phone || undefined,
        status: values.status,
      }),
    onSuccess: (created) => {
      toast.success('Employee added', `${created.name} has been added to the directory.`)
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setCreateOpen(false)
      setFormError(null)
      reset({ role: ROLES.EMPLOYEE, status: 'active' })
    },
    onError: (err) => {
      const result = applyServerErrors(err, setError, [
        'firstName',
        'lastName',
        'email',
        'password',
        'role',
        'department',
        'designation',
        'employeeId',
        'phone',
        'status',
      ])
      setFormError(result.messages.length > 0 ? result.messages.join(' ') : null)
      toast.error('Creation failed', normalizeApiError(err).message)
    },
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      userService.updateUserStatus(id, { status }),
    onSuccess: () => {
      toast.success('Account status updated')
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setStatusConfirm(null)
    },
    onError: (err) => toast.error('Status update failed', normalizeApiError(err).message),
  })

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) =>
      userService.updateUserRole(id, { role }),
    onSuccess: () => {
      toast.success('User role updated')
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setRoleModalUser(null)
    },
    onError: (err) => toast.error('Role update failed', normalizeApiError(err).message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => userService.deleteUser(id),
    onSuccess: () => {
      toast.success('Employee removed')
      queryClient.invalidateQueries({ queryKey: ['users'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  const columns: ColumnDef<User>[] = [
    {
      key: 'name',
      header: 'Employee',
      render: (emp) => (
        <div className="flex items-center gap-3">
          <UserAvatar name={emp.name} src={emp.avatar} size="sm" />
          <div className="min-w-0">
            <Link
              to={`/employees/${emp.id}`}
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-slate-900 hover:text-indigo-600"
            >
              {emp.name}
            </Link>
            <p className="truncate text-xs text-slate-500">{emp.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (emp) => <Badge variant="primary">{getRoleLabel(emp.role)}</Badge>,
    },
    {
      key: 'department',
      header: 'Department',
      render: (emp) => (
        <span className="text-xs text-slate-600">
          {typeof emp.department === 'object' ? emp.department?.name : emp.department || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (emp) => (
        <StatusBadge status={emp.status ?? (emp.isActive === false ? 'inactive' : 'active')} />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (emp) => {
        const isActive = (emp.status || (emp.isActive === false ? 'inactive' : 'active')) === 'active'
        return (
          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
            <PermissionGuard permission={PERMISSIONS.USER_ASSIGN_ROLE}>
              <Button
                size="sm"
                variant="ghost"
                title="Change role"
                onClick={() => {
                  setRoleModalUser(emp)
                  setSelectedRole(emp.role)
                }}
              >
                <Shield className="h-4 w-4 text-indigo-600" />
              </Button>
            </PermissionGuard>
            <PermissionGuard permission={PERMISSIONS.USER_UPDATE}>
              <Button
                size="sm"
                variant="ghost"
                title={isActive ? 'Deactivate user' : 'Activate user'}
                onClick={() =>
                  setStatusConfirm({
                    user: emp,
                    nextStatus: isActive ? 'inactive' : 'active',
                  })
                }
              >
                {isActive ? (
                  <UserX className="h-4 w-4 text-amber-600" />
                ) : (
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                )}
              </Button>
            </PermissionGuard>
            <PermissionGuard permission={PERMISSIONS.USER_DELETE}>
              <Button
                size="sm"
                variant="ghost"
                title="Delete employee"
                onClick={() => setDeleteTarget(emp)}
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
        title="Employees"
        description="Manage employee directory, roles, departments, and account status."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Employees' }]}
        actions={
          <PermissionGuard permission={PERMISSIONS.USER_CREATE}>
            <Button
              onClick={() => {
                setFormError(null)
                setCreateOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              Add Employee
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
          placeholder="Search name, email, employee ID..."
        />
        <div className="flex flex-wrap items-center gap-3">
          <FilterDropdown
            label="Role"
            value={roleFilter}
            onChange={(v) => {
              setRoleFilter(v)
              setPage(1)
            }}
            options={ALL_ROLES.map((r) => ({ label: getRoleLabel(r), value: r }))}
          />
          <FilterDropdown
            label="Status"
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v)
              setPage(1)
            }}
            options={[
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
              { label: 'Suspended', value: 'suspended' },
            ]}
          />
        </div>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(u) => u.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        pagination={data?.pagination}
        onPageChange={setPage}
        onLimitChange={(l) => {
          setLimit(l)
          setPage(1)
        }}
        onRowClick={(u) => navigate(`/employees/${u.id}`)}
        mobileCardRender={(emp) => (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <UserAvatar name={emp.name} src={emp.avatar} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">{emp.name}</p>
                <p className="truncate text-xs text-slate-500">{getRoleLabel(emp.role)}</p>
              </div>
            </div>
            <StatusBadge status={emp.status ?? 'active'} />
          </div>
        )}
      />

      <FormDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Employee"
        description="Create a new user account and assign role and department."
      >
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
          <FormErrorAlert message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="First Name" error={errors.firstName?.message} {...register('firstName')} />
            <Input label="Last Name" error={errors.lastName?.message} {...register('lastName')} />
          </div>
          <Input label="Email Address" type="email" error={errors.email?.message} {...register('email')} />
          <Input
            label="Initial Password"
            type="password"
            placeholder="Min 8 chars with letter & number"
            error={errors.password?.message}
            {...register('password')}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Role"
              options={ALL_ROLES.map((r) => ({ label: getRoleLabel(r), value: r }))}
              error={errors.role?.message}
              {...register('role')}
            />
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
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input label="Employee ID" placeholder="EMP-001" {...register('employeeId')} />
            <Input label="Designation" placeholder="Software Engineer" {...register('designation')} />
            <Input label="Phone" {...register('phone')} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Create Employee
            </Button>
          </div>
        </form>
      </FormDialog>

      <FormDialog
        open={Boolean(roleModalUser)}
        onClose={() => setRoleModalUser(null)}
        title="Change User Role"
        description={`Confirm role update for ${roleModalUser?.name || ''}.`}
        size="sm"
      >
        <div className="space-y-4">
          <Select
            label="Select Role"
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            options={ALL_ROLES.map((r) => ({ label: getRoleLabel(r), value: r }))}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRoleModalUser(null)}>
              Cancel
            </Button>
            <Button
              isLoading={roleMutation.isPending}
              onClick={() =>
                roleModalUser &&
                roleMutation.mutate({ id: roleModalUser.id, role: selectedRole })
              }
            >
              Confirm Role Change
            </Button>
          </div>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(statusConfirm)}
        onClose={() => setStatusConfirm(null)}
        onConfirm={() =>
          statusConfirm &&
          statusMutation.mutate({
            id: statusConfirm.user.id,
            status: statusConfirm.nextStatus,
          })
        }
        title={
          statusConfirm?.nextStatus === 'active' ? 'Activate Account' : 'Deactivate Account'
        }
        description={`Confirm changing ${statusConfirm?.user.name}'s account status to "${statusConfirm?.nextStatus}"?`}
        confirmLabel="Confirm"
        variant={statusConfirm?.nextStatus === 'active' ? 'primary' : 'danger'}
        isLoading={statusMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Employee"
        description={`Permanently remove "${deleteTarget?.name}" from WorkSphere?`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
