import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Network, Plus, Trash2, Users } from 'lucide-react'
import { departmentService } from '@/services/department.service'
import { userService } from '@/services/user.service'
import { departmentSchema } from '@/schemas/domain.schema'
import { PERMISSIONS } from '@/constants/permissions'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useDebounce } from '@/hooks/useDebounce'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput } from '@/components/common/SearchInput'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { ConfirmDialog, FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import type { Department } from '@/types/models'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type DepartmentValues = z.infer<typeof departmentSchema>

export function DepartmentsListPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { hasPermission } = useAuth()
  const canReadUsers = hasPermission(PERMISSIONS.USER_READ)
  const [formError, setFormError] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search)

  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['departments', { page, limit, search: debouncedSearch }],
    queryFn: () =>
      departmentService.getDepartments({ page, limit, search: debouncedSearch }),
  })

  const usersQuery = useQuery({
    queryKey: ['users', 'manager-options'],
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
  } = useForm<DepartmentValues>({
    resolver: zodResolver(departmentSchema),
  })

  const createMutation = useMutation({
    mutationFn: (values: DepartmentValues) =>
      departmentService.createDepartment({
        name: values.name,
        code: values.code,
        description: values.description || undefined,
        manager: values.manager || undefined,
        location: values.location || undefined,
        budget: typeof values.budget === 'number' && !Number.isNaN(values.budget) ? values.budget : undefined,
      }),
    onSuccess: (created) => {
      toast.success('Department created', created.name)
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      setCreateOpen(false)
      setFormError(null)
      reset()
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
      toast.error('Creation failed', normalizeApiError(err).message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => departmentService.deleteDepartment(id),
    onSuccess: () => {
      toast.success('Department deleted')
      queryClient.invalidateQueries({ queryKey: ['departments'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  const columns: ColumnDef<Department>[] = [
    {
      key: 'name',
      header: 'Department',
      render: (dept) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Network className="h-4 w-4" />
          </div>
          <div>
            <Link
              to={`/departments/${dept.id}`}
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-slate-900 hover:text-indigo-600"
            >
              {dept.name}
            </Link>
            {dept.code && <p className="text-xs text-slate-500">{dept.code}</p>}
          </div>
        </div>
      ),
    },
    {
      key: 'manager',
      header: 'Manager',
      render: (dept) => (
        <span className="text-sm text-slate-700">{dept.manager?.name || 'Unassigned'}</span>
      ),
    },
    {
      key: 'employees',
      header: 'Employees',
      render: (dept) => (
        <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
          <Users className="h-3.5 w-3.5 text-slate-400" />
          {dept.employeeCount ?? 0}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (dept) => (
        <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
          <PermissionGuard permission={PERMISSIONS.DEPARTMENT_DELETE}>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Delete department"
              onClick={() => setDeleteTarget(dept)}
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
        title="Departments"
        description="Structure organizational units, managers, and team assignments."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Departments' }]}
        actions={
          <PermissionGuard permission={PERMISSIONS.DEPARTMENT_CREATE}>
            <Button
              onClick={() => {
                setFormError(null)
                setCreateOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              New Department
            </Button>
          </PermissionGuard>
        }
      />

      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v)
          setPage(1)
        }}
        placeholder="Search departments..."
      />

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(d) => d.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        pagination={data?.pagination}
        onPageChange={setPage}
        onLimitChange={(l) => {
          setLimit(l)
          setPage(1)
        }}
        onRowClick={(d) => navigate(`/departments/${d.id}`)}
        mobileCardRender={(dept) => (
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900">{dept.name}</p>
              <p className="text-xs text-slate-500">
                Manager: {dept.manager?.name || 'Unassigned'}
              </p>
            </div>
            <span className="text-xs font-medium text-slate-600">
              {dept.employeeCount ?? 0} staff
            </span>
          </div>
        )}
      />

      <FormDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Create Department">
        <form onSubmit={handleSubmit((v) => createMutation.mutate(v))} className="space-y-4">
          <FormErrorAlert message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Department Name" error={errors.name?.message} {...register('name')} />
            <Input label="Department Code" placeholder="ENG" error={errors.code?.message} {...register('code')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {canReadUsers && (
              <Select
                label="Department Manager"
                placeholder="Select manager (optional)"
                options={(usersQuery.data?.items ?? []).map((u) => ({
                  label: u.name,
                  value: u.id,
                }))}
                {...register('manager')}
              />
            )}
            <Input label="Location" placeholder="Building A" {...register('location')} />
          </div>
          <Textarea label="Description" {...register('description')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Create Department
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Department"
        description={`Delete department "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
