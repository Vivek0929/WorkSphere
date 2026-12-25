import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { organizationService } from '@/services/organization.service'
import { organizationSettingsSchema } from '@/schemas/domain.schema'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { normalizeApiError } from '@/utils/apiError'

type SettingsValues = z.infer<typeof organizationSettingsSchema>

export function OrganizationSettingsPage() {
  const { id = '' } = useParams()
  const toast = useToast()
  const queryClient = useQueryClient()

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['organizations', id, 'settings'],
    queryFn: () => organizationService.getOrganizationSettings(id),
    enabled: Boolean(id),
  })

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SettingsValues>({
    resolver: zodResolver(organizationSettingsSchema),
    defaultValues: {
      timezone: 'UTC',
      workingHoursStart: '09:00',
      workingHoursEnd: '17:00',
      attendanceGraceMinutes: 15,
      allowSelfRegistration: false,
      requireEmailVerification: true,
      notificationsEnabled: true,
    },
  })

  useEffect(() => {
    if (data) {
      reset({
        timezone: data.timezone || 'UTC',
        workingHoursStart: data.workingHoursStart || '09:00',
        workingHoursEnd: data.workingHoursEnd || '17:00',
        attendanceGraceMinutes: Number(data.attendanceGraceMinutes ?? 15),
        allowSelfRegistration: Boolean(data.allowSelfRegistration),
        requireEmailVerification: Boolean(data.requireEmailVerification ?? true),
        notificationsEnabled: Boolean(data.notificationsEnabled ?? true),
      })
    }
  }, [data, reset])

  const saveMutation = useMutation({
    mutationFn: (values: SettingsValues) =>
      organizationService.updateOrganizationSettings(id, values),
    onSuccess: () => {
      toast.success('Settings saved', 'Organization preferences have been updated.')
      queryClient.invalidateQueries({ queryKey: ['organizations', id, 'settings'] })
    },
    onError: (err) => toast.error('Save failed', normalizeApiError(err).message),
  })

  if (isLoading) return <LoadingSpinner />
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization Settings"
        description="Configure working hours, attendance rules, and workspace security."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Organizations', to: '/organizations' },
          { label: 'Organization', to: `/organizations/${id}` },
          { label: 'Settings' },
        ]}
      />

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Workspace Configuration</CardTitle>
          <CardDescription>Changes apply across this organization.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit((v) => saveMutation.mutate(v))} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Timezone" error={errors.timezone?.message} {...register('timezone')} />
              <Input
                label="Attendance Grace Period (minutes)"
                type="number"
                error={errors.attendanceGraceMinutes?.message}
                {...register('attendanceGraceMinutes', { valueAsNumber: true })}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Working Hours Start"
                type="time"
                error={errors.workingHoursStart?.message}
                {...register('workingHoursStart')}
              />
              <Input
                label="Working Hours End"
                type="time"
                error={errors.workingHoursEnd?.message}
                {...register('workingHoursEnd')}
              />
            </div>

            <div className="space-y-2.5 pt-2">
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  {...register('allowSelfRegistration')}
                />
                Allow self-registration for workspace members
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  {...register('requireEmailVerification')}
                />
                Require email verification before login
              </label>
              <label className="flex items-center gap-2.5 text-sm text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  {...register('notificationsEnabled')}
                />
                Enable organization notifications
              </label>
            </div>

            <div className="flex justify-end pt-3">
              <Button type="submit" isLoading={saveMutation.isPending}>
                Save Settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
