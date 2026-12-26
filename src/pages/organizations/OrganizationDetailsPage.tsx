import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Edit3, FolderKanban, Network, Settings, Users } from 'lucide-react'
import { organizationService } from '@/services/organization.service'
import { organizationSchema } from '@/schemas/domain.schema'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { StatusBadge } from '@/components/common/StatusBadge'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type OrgFormValues = z.infer<typeof organizationSchema>

export function OrganizationDetailsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [editOpen, setEditOpen] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const { data: org, isLoading, error, refetch } = useQuery({
    queryKey: ['organizations', id],
    queryFn: () => organizationService.getOrganizationById(id),
    enabled: Boolean(id),
  })

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<OrgFormValues>({
    resolver: zodResolver(organizationSchema),
  })

  useEffect(() => {
    if (org) {
      reset({
        name: org.name,
        slug: org.slug || '',
        email: org.email || '',
        phone: org.phone || '',
        website: org.website || '',
        industry: org.industry || '',
        address: org.address || '',
        city: org.city || '',
        country: org.country || '',
        status: (org.status as 'active' | 'inactive' | 'suspended') || 'active',
      })
    }
  }, [org, reset])

  const updateMutation = useMutation({
    mutationFn: (values: OrgFormValues) =>
      organizationService.updateOrganization(id, {
        ...values,
        slug: values.slug || undefined,
        email: values.email || undefined,
      }),
    onSuccess: () => {
      toast.success('Organization updated')
      queryClient.invalidateQueries({ queryKey: ['organizations'] })
      setEditOpen(false)
      setFormError(null)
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
      toast.error('Update failed', normalizeApiError(err).message)
    },
  })

  if (isLoading) return <LoadingSpinner />
  if (error || !org) return <ErrorState error={error} onRetry={() => refetch()} />

  return (
    <div className="space-y-6">
      <PageHeader
        title={org.name}
        description={org.industry || 'Organization profile and governance details'}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Organizations', to: '/organizations' },
          { label: org.name },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={() => navigate('/organizations')}>
              Back
            </Button>
            <PermissionGuard permission={PERMISSIONS.ORGANIZATION_SETTINGS}>
              <Link to={`/organizations/${org.id}/settings`}>
                <Button variant="outline">
                  <Settings className="h-4 w-4" />
                  Settings
                </Button>
              </Link>
            </PermissionGuard>
            <PermissionGuard permission={PERMISSIONS.ORGANIZATION_UPDATE}>
              <Button
                onClick={() => {
                  setFormError(null)
                  setEditOpen(true)
                }}
              >
                <Edit3 className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGuard>
          </div>
        }
      />

      {org.stats && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Employees" value={org.stats.users ?? 0} icon={<Users className="h-5 w-5" />} />
          <StatCard title="Departments" value={org.stats.departments ?? 0} icon={<Network className="h-5 w-5" />} />
          <StatCard title="Projects" value={org.stats.projects ?? 0} icon={<FolderKanban className="h-5 w-5" />} />
        </div>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Organization Profile</CardTitle>
          <StatusBadge status={org.status || 'active'} />
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Slug</p>
            <p className="font-medium text-slate-900">{org.slug || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Industry</p>
            <p className="font-medium text-slate-900">{org.industry || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Email</p>
            <p className="font-medium text-slate-900">{org.email || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Phone</p>
            <p className="font-medium text-slate-900">{org.phone || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Website</p>
            <p className="font-medium text-slate-900">{org.website || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Created At</p>
            <p className="font-medium text-slate-900">{formatDateTime(org.createdAt)}</p>
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <p className="text-xs text-slate-500">Location</p>
            <p className="font-medium text-slate-900">
              {[org.address, org.city, org.country].filter(Boolean).join(', ') || '—'}
            </p>
          </div>
        </CardContent>
      </Card>

      <FormDialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Organization">
        <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))} className="space-y-4">
          <FormErrorAlert message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Name" error={errors.name?.message} {...register('name')} />
            <Input label="Slug" error={errors.slug?.message} {...register('slug')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Email" error={errors.email?.message} {...register('email')} />
            <Input label="Phone" {...register('phone')} />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Industry" {...register('industry')} />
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
          <Input label="Website" error={errors.website?.message} {...register('website')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="City" {...register('city')} />
            <Input label="Country" {...register('country')} />
          </div>
          <Input label="Address" {...register('address')} />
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
