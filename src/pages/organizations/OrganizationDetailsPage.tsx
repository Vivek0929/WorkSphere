import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Edit3, Settings } from 'lucide-react'
import { organizationService } from '@/services/organization.service'
import { organizationSchema } from '@/schemas/domain.schema'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { StatusBadge } from '@/components/common/StatusBadge'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'

type OrgFormValues = z.infer<typeof organizationSchema>

export function OrganizationDetailsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [editOpen, setEditOpen] = useState(false)

  const { data: org, isLoading, error, refetch } = useQuery({
    queryKey: ['organizations', id],
    queryFn: () => organizationService.getOrganizationById(id),
    enabled: Boolean(id),
  })

  const {
    register,
    handleSubmit,
    reset,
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
        description: org.description || '',
        status: (org.status as 'active' | 'inactive' | 'suspended') || 'active',
      })
    }
  }, [org, reset])

  const updateMutation = useMutation({
    mutationFn: (values: OrgFormValues) => organizationService.updateOrganization(id, values),
    onSuccess: () => {
      toast.success('Organization updated')
      queryClient.invalidateQueries({ queryKey: ['organizations'] })
      setEditOpen(false)
    },
    onError: (err) => toast.error('Update failed', normalizeApiError(err).message),
  })

  if (isLoading) return <LoadingSpinner />
  if (error || !org) return <ErrorState error={error} onRetry={() => refetch()} />

  return (
    <div className="space-y-6">
      <PageHeader
        title={org.name}
        description={org.description || 'Organization profile and governance details'}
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
            <Link to={`/organizations/${org.id}/settings`}>
              <Button variant="outline">
                <Settings className="h-4 w-4" />
                Settings
              </Button>
            </Link>
            <PermissionGuard permission={PERMISSIONS.ORGANIZATIONS_UPDATE}>
              <Button onClick={() => setEditOpen(true)}>
                <Edit3 className="h-4 w-4" />
                Edit
              </Button>
            </PermissionGuard>
          </div>
        }
      />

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
            <p className="text-xs text-slate-500">Address</p>
            <p className="font-medium text-slate-900">{org.address || '—'}</p>
          </div>
        </CardContent>
      </Card>

      <FormDialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Organization">
        <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))} className="space-y-4">
          <Input label="Name" error={errors.name?.message} {...register('name')} />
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
          <Input label="Address" {...register('address')} />
          <Textarea label="Description" {...register('description')} />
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
