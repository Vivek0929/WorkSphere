import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Controller, useForm } from 'react-hook-form'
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
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type SettingsValues = z.infer<typeof organizationSettingsSchema>

const WEEKDAYS = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
]

export function OrganizationSettingsPage() {
  const { id = '' } = useParams()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState<string | null>(null)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['organizations', id, 'settings'],
    queryFn: () => organizationService.getOrganizationSettings(id),
    enabled: Boolean(id),
  })

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<SettingsValues>({
    resolver: zodResolver(organizationSettingsSchema),
    defaultValues: {
      timezone: 'UTC',
      workingHoursStart: '09:00',
      workingHoursEnd: '18:00',
      workingDays: [1, 2, 3, 4, 5],
      lateGraceMinutes: 15,
      halfDayMinutes: 240,
      currency: 'USD',
      dateFormat: 'YYYY-MM-DD',
      allowSelfRegistration: false,
      notificationsEmail: true,
      notificationsInApp: true,
      featureAttendance: true,
      featureWorkflows: true,
      featureDocuments: true,
      maxUsers: 0,
    },
  })

  useEffect(() => {
    if (data) {
      reset({
        timezone: data.timezone || 'UTC',
        workingHoursStart: data.workingHours?.start || '09:00',
        workingHoursEnd: data.workingHours?.end || '18:00',
        workingDays:
          Array.isArray(data.workingDays) && data.workingDays.length > 0
            ? data.workingDays
            : [1, 2, 3, 4, 5],
        lateGraceMinutes: Number(data.lateGraceMinutes ?? 15),
        halfDayMinutes: Number(data.halfDayMinutes ?? 240),
        currency: data.currency || 'USD',
        dateFormat: data.dateFormat || 'YYYY-MM-DD',
        allowSelfRegistration: Boolean(data.allowSelfRegistration),
        notificationsEmail: Boolean(data.notifications?.email ?? true),
        notificationsInApp: Boolean(data.notifications?.inApp ?? true),
        featureAttendance: Boolean(data.features?.attendance ?? true),
        featureWorkflows: Boolean(data.features?.workflows ?? true),
        featureDocuments: Boolean(data.features?.documents ?? true),
        maxUsers: Number(data.maxUsers ?? 0),
      })
    }
  }, [data, reset])

  const saveMutation = useMutation({
    mutationFn: (values: SettingsValues) =>
      organizationService.updateOrganizationSettings(id, {
        timezone: values.timezone,
        workingHours: {
          start: values.workingHoursStart,
          end: values.workingHoursEnd,
        },
        workingDays: values.workingDays,
        lateGraceMinutes: values.lateGraceMinutes,
        halfDayMinutes: values.halfDayMinutes,
        currency: values.currency.toUpperCase(),
        dateFormat: values.dateFormat,
        allowSelfRegistration: values.allowSelfRegistration,
        notifications: {
          email: values.notificationsEmail,
          inApp: values.notificationsInApp,
        },
        features: {
          attendance: values.featureAttendance,
          workflows: values.featureWorkflows,
          documents: values.featureDocuments,
        },
        maxUsers: values.maxUsers,
      }),
    onSuccess: () => {
      toast.success('Settings saved', 'Organization preferences have been updated.')
      queryClient.invalidateQueries({ queryKey: ['organizations', id, 'settings'] })
      setFormError(null)
    },
    onError: (err) => {
      const result = applyServerErrors(err, setError, [
        'timezone',
        'workingHoursStart',
        'workingHoursEnd',
        'workingDays',
        'lateGraceMinutes',
        'halfDayMinutes',
        'currency',
        'dateFormat',
        'allowSelfRegistration',
        'notificationsEmail',
        'notificationsInApp',
        'featureAttendance',
        'featureWorkflows',
        'featureDocuments',
        'maxUsers',
      ])
      setFormError(result.messages.length > 0 ? result.messages.join(' ') : null)
      toast.error('Save failed', normalizeApiError(err).message)
    },
  })

  if (isLoading) return <LoadingSpinner />
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization Settings"
        description="Configure working hours, attendance rules, feature flags, and registration policies."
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
          <form onSubmit={handleSubmit((v) => saveMutation.mutate(v))} className="space-y-5">
            <FormErrorAlert message={formError} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label="Timezone" error={errors.timezone?.message} {...register('timezone')} />
              <Input
                label="Currency (ISO 3-letter)"
                maxLength={3}
                error={errors.currency?.message}
                {...register('currency')}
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

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-slate-700">Working Days</legend>
              <Controller
                control={control}
                name="workingDays"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-2">
                    {WEEKDAYS.map((day) => {
                      const checked = field.value.includes(day.value)
                      return (
                        <label
                          key={day.value}
                          className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                            checked
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 bg-white text-slate-600'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="h-3.5 w-3.5"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                field.onChange([...field.value, day.value].sort((a, b) => a - b))
                              } else {
                                field.onChange(field.value.filter((d) => d !== day.value))
                              }
                            }}
                          />
                          {day.label}
                        </label>
                      )
                    })}
                  </div>
                )}
              />
              {errors.workingDays?.message && (
                <p className="text-xs font-medium text-red-600">{errors.workingDays.message}</p>
              )}
            </fieldset>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input
                label="Late Grace (mins)"
                type="number"
                error={errors.lateGraceMinutes?.message}
                {...register('lateGraceMinutes', { valueAsNumber: true })}
              />
              <Input
                label="Half-Day Threshold (mins)"
                type="number"
                error={errors.halfDayMinutes?.message}
                {...register('halfDayMinutes', { valueAsNumber: true })}
              />
              <Input
                label="Max Users (0 = unlimited)"
                type="number"
                error={errors.maxUsers?.message}
                {...register('maxUsers', { valueAsNumber: true })}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <fieldset className="space-y-2.5 pt-1">
                <legend className="text-sm font-medium text-slate-700">Policies &amp; Notifications</legend>
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    {...register('allowSelfRegistration')}
                  />
                  Allow self-registration via slug
                </label>
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    {...register('notificationsEmail')}
                  />
                  Email notifications
                </label>
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    {...register('notificationsInApp')}
                  />
                  In-app notifications
                </label>
              </fieldset>

              <fieldset className="space-y-2.5 pt-1">
                <legend className="text-sm font-medium text-slate-700">Enabled Modules</legend>
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    {...register('featureAttendance')}
                  />
                  Attendance tracking
                </label>
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    {...register('featureWorkflows')}
                  />
                  Workflow automation
                </label>
                <label className="flex items-center gap-2.5 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                    {...register('featureDocuments')}
                  />
                  Document library
                </label>
              </fieldset>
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
