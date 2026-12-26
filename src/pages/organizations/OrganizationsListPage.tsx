import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Building2, Plus, Settings, Trash2 } from 'lucide-react'
import { organizationService } from '@/services/organization.service'
import { organizationSchema } from '@/schemas/domain.schema'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { PERMISSIONS } from '@/constants/permissions'
import { ROLES } from '@/constants/roles'
import { useDebounce } from '@/hooks/useDebounce'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput } from '@/components/common/SearchInput'
import { FilterDropdown } from '@/components/common/FilterDropdown'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { ConfirmDialog, FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import type { Organization } from '@/types/models'
import { formatDate } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type OrgFormValues = z.infer<typeof organizationSchema>

export function OrganizationsListPage() {
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { user, setOrganizationId, activeOrganizationId } = useAuth()

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const debouncedSearch = useDebounce(search)

  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Organization | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['organizations', { page, limit, search: debouncedSearch, status }],
    queryFn: () =>
      organizationService.getOrganizations({
        page,
        limit,
        search: debouncedSearch,
        status,
      }),
  })

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<OrgFormValues>({
    resolver: zodResolver(organizationSchema),
    defaultValues: { status: 'active' },
  })

  const createMutation = useMutation({
    mutationFn: (values: OrgFormValues) =>
      organizationService.createOrganization({
        ...values,
        slug: values.slug || undefined,
        email: values.email || undefined,
      }),
    onSuccess: (created) => {
      toast.success('Organization created', `${created.name} is ready.`)
      queryClient.invalidateQueries({ queryKey: ['organizations'] })
      setCreateOpen(false)
      setFormError(null)
      reset({ status: 'active' })
    },
    onError: (err) => {
      const result = applyServerErrors(err, setError, [
        'name',
        'slug',
        'email',
        'phone',
        'website',
        'industry',
        'address',
        'city',
        'country',
        'status',
      ])
      setFormError(result.messages.length > 0 ? result.messages.join(' ') : null)
      toast.error('Creation failed', normalizeApiError(err).message)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => organizationService.deleteOrganization(id),
    onSuccess: () => {
      toast.success('Organization deleted')
      queryClient.invalidateQueries({ queryKey: ['organizations'] })
      setDeleteTarget(null)
    },
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  const columns: ColumnDef<Organization>[] = [
    {
      key: 'name',
      header: 'Organization',
      render: (org) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <Link
              to={`/organizations/${org.id}`}
              onClick={(e) => e.stopPropagation()}
              className="font-semibold text-slate-900 hover:text-indigo-600"
            >
              {org.name}
            </Link>
            <p className="text-xs text-slate-500">
              {org.slug ? `${org.slug} · ` : ''}
              {org.industry || org.email || 'Enterprise'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (org) => <StatusBadge status={org.status || 'active'} />,
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (org) => <span className="text-xs text-slate-500">{formatDate(org.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (org) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          {isSuperAdmin && (
            <Button
              size="sm"
              variant={activeOrganizationId === org.id ? 'secondary' : 'outline'}
              onClick={() => {
                setOrganizationId(activeOrganizationId === org.id ? null : org.id)
                toast.info(
                  activeOrganizationId === org.id
                    ? 'Switched to global scope'
                    : 'Active organization switched',
                  activeOrganizationId === org.id ? 'All organizations' : org.name,
                )
              }}
            >
              {activeOrganizationId === org.id ? 'Active' : 'Switch'}
            </Button>
          )}
          <PermissionGuard permission={PERMISSIONS.ORGANIZATION_SETTINGS}>
            <Link to={`/organizations/${org.id}/settings`}>
              <Button size="sm" variant="ghost" aria-label="Organization settings">
                <Settings className="h-4 w-4" />
              </Button>
            </Link>
          </PermissionGuard>
          <PermissionGuard permission={PERMISSIONS.ORGANIZATION_DELETE}>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Delete organization"
              onClick={() => setDeleteTarget(org)}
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
        title="Organizations"
        description="Manage tenant organizations, status, and workspace settings."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Organizations' }]}
        actions={
          <PermissionGuard permission={PERMISSIONS.ORGANIZATION_CREATE}>
            <Button
              onClick={() => {
                setFormError(null)
                setCreateOpen(true)
              }}
            >
              <Plus className="h-4 w-4" />
              New Organization
            </Button>
          </PermissionGuard>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
          placeholder="Search organizations..."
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
            { label: 'Suspended', value: 'suspended' },
          ]}
        />
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(o) => o.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => refetch()}
        pagination={data?.pagination}
        onPageChange={setPage}
        onLimitChange={(l) => {
          setLimit(l)
          setPage(1)
        }}
        onRowClick={(org) => navigate(`/organizations/${org.id}`)}
        mobileCardRender={(org) => (
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-900">{org.name}</p>
              <p className="text-xs text-slate-500">{org.industry || org.email || 'Enterprise'}</p>
            </div>
            <StatusBadge status={org.status || 'active'} />
          </div>
        )}
      />

      <FormDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Organization"
        description="Register a new enterprise workspace."
      >
        <form
          onSubmit={handleSubmit((values) => createMutation.mutate(values))}
          className="space-y-4"
        >
          <FormErrorAlert message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Organization Name" error={errors.name?.message} {...register('name')} />
            <Input label="Slug (optional)" placeholder="acme-corp" error={errors.slug?.message} {...register('slug')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Contact Email" error={errors.email?.message} {...register('email')} />
            <Input label="Phone" error={errors.phone?.message} {...register('phone')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Industry" error={errors.industry?.message} {...register('industry')} />
            <Select
              label="Status"
              options={[
                { label: 'Active', value: 'active' },
                { label: 'Inactive', value: 'inactive' },
                { label: 'Suspended', value: 'suspended' },
              ]}
              {...register('status')}
            />
          </div>
          <Input label="Website" placeholder="https://..." error={errors.website?.message} {...register('website')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="City" {...register('city')} />
            <Input label="Country" {...register('country')} />
          </div>
          <Input label="Address" {...register('address')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Create Organization
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        title="Delete Organization"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </div>
  )
}
