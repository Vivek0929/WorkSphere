import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { z } from 'zod'
import { workflowService } from '@/services/workflow.service'
import { workflowSchema } from '@/schemas/domain.schema'
import {
  WORKFLOW_ACTION_TYPES,
  WORKFLOW_CONDITION_OPERATORS,
  WORKFLOW_TRIGGER_TYPES,
} from '@/constants/roles'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type WorkflowFormValues = z.infer<typeof workflowSchema>

function safeParseJson(value?: string): Record<string, unknown> | undefined {
  if (!value || !value.trim()) return undefined
  return JSON.parse(value) as Record<string, unknown>
}

export function WorkflowEditorPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState<string | null>(null)

  const existingQuery = useQuery({
    queryKey: ['workflows', id],
    queryFn: () => workflowService.getWorkflowById(id!),
    enabled: isEditing,
  })

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<WorkflowFormValues>({
    resolver: zodResolver(workflowSchema),
    defaultValues: {
      name: '',
      description: '',
      triggerType: 'task.created',
      triggerConfigJson: '{}',
      conditions: [],
      actions: [{ type: 'log_activity', configJson: '{"description":"Workflow executed"}', stopOnError: false }],
    },
  })

  const conditionFields = useFieldArray({ control, name: 'conditions' })
  const actionFields = useFieldArray({ control, name: 'actions' })

  useEffect(() => {
    const wf = existingQuery.data
    if (wf) {
      reset({
        name: wf.name,
        description: wf.description || '',
        triggerType: (wf.trigger?.type as WorkflowFormValues['triggerType']) || 'task.created',
        triggerConfigJson: wf.trigger?.config ? JSON.stringify(wf.trigger.config, null, 2) : '{}',
        conditions: (wf.trigger?.conditions ?? []).map((c) => ({
          field: c.field,
          operator: c.operator as WorkflowFormValues['conditions'][number]['operator'],
          value:
            c.value === undefined || c.value === null
              ? ''
              : typeof c.value === 'string'
                ? c.value
                : JSON.stringify(c.value),
        })),
        actions:
          wf.actions && wf.actions.length > 0
            ? wf.actions.map((a) => ({
                type: a.type as WorkflowFormValues['actions'][number]['type'],
                configJson: a.config ? JSON.stringify(a.config, null, 2) : '{}',
                stopOnError: Boolean(a.stopOnError),
              }))
            : [{ type: 'log_activity', configJson: '{}', stopOnError: false }],
      })
    }
  }, [existingQuery.data, reset])

  const saveMutation = useMutation({
    mutationFn: (values: WorkflowFormValues) => {
      let triggerConfig: Record<string, unknown> | undefined
      try {
        triggerConfig = safeParseJson(values.triggerConfigJson)
      } catch {
        throw new Error('Trigger config must be valid JSON')
      }

      const actions = values.actions.map((a, idx) => {
        try {
          return {
            type: a.type,
            order: idx,
            config: safeParseJson(a.configJson) || {},
            stopOnError: Boolean(a.stopOnError),
          }
        } catch {
          throw new Error(`Action #${idx + 1} config must be valid JSON`)
        }
      })

      const payload = {
        name: values.name,
        description: values.description || undefined,
        trigger: {
          type: values.triggerType,
          conditions: values.conditions.map((c) => ({
            field: c.field,
            operator: c.operator,
            value: c.value,
          })),
          config: triggerConfig || {},
        },
        actions,
      }

      return isEditing
        ? workflowService.updateWorkflow(id!, payload)
        : workflowService.createWorkflow(payload)
    },
    onSuccess: (saved) => {
      toast.success(isEditing ? 'Workflow updated' : 'Workflow created')
      queryClient.invalidateQueries({ queryKey: ['workflows'] })
      navigate(`/workflows/${saved.id}`)
    },
    onError: (err) => {
      const result = applyServerErrors(err, setError, [
        'name',
        'description',
        'triggerType',
        'triggerConfigJson',
        'conditions',
        'actions',
      ])
      setFormError(result.messages.length > 0 ? result.messages.join(' ') : null)
      toast.error('Save failed', normalizeApiError(err).message)
    },
  })

  if (isEditing && existingQuery.isLoading) return <LoadingSpinner />
  if (isEditing && existingQuery.error) {
    return <ErrorState error={existingQuery.error} onRetry={() => existingQuery.refetch()} />
  }

  const isActiveWorkflow = existingQuery.data?.status === 'active'

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEditing ? 'Edit Workflow' : 'Create Workflow'}
        description="Define backend-supported trigger types, condition rules, and structured actions."
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Workflows', to: '/workflows' },
          { label: isEditing ? 'Edit' : 'New' },
        ]}
      />

      {isActiveWorkflow && (
        <div role="alert" className="max-w-4xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          This workflow is currently <strong>active</strong>. Deactivate it on the workflow details page before saving edits.
        </div>
      )}

      <form
        onSubmit={handleSubmit((v) => saveMutation.mutate(v))}
        className="space-y-6 max-w-4xl"
      >
        <FormErrorAlert message={formError} />
        <Card>
          <CardHeader>
            <CardTitle>General Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input label="Workflow Name" error={errors.name?.message} {...register('name')} />
            <Textarea label="Description" {...register('description')} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Trigger Configuration</CardTitle>
            <CardDescription>
              Select an event trigger supported by the WorkSphere workflow engine.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select
              label="Trigger Type"
              error={errors.triggerType?.message}
              options={WORKFLOW_TRIGGER_TYPES.map((t) => ({ label: t, value: t }))}
              {...register('triggerType')}
            />
            <Textarea
              label="Trigger Config (JSON, e.g. {&quot;cron&quot;:&quot;0 9 * * 1&quot;} for scheduled)"
              className="font-mono text-xs"
              {...register('triggerConfigJson')}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Trigger Conditions</CardTitle>
              <CardDescription>Optional evaluation rules checked before running actions.</CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => conditionFields.append({ field: '', operator: 'eq', value: '' })}
            >
              <Plus className="h-4 w-4" />
              Add Condition
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {conditionFields.fields.length === 0 ? (
              <p className="text-xs text-slate-500">No conditions configured (runs on every matching trigger).</p>
            ) : (
              conditionFields.fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_140px_1fr_auto]"
                >
                  <Input
                    placeholder="Field (e.g. task.priority)"
                    error={errors.conditions?.[index]?.field?.message}
                    {...register(`conditions.${index}.field`)}
                  />
                  <Select
                    error={errors.conditions?.[index]?.operator?.message}
                    options={WORKFLOW_CONDITION_OPERATORS.map((op) => ({ label: op, value: op }))}
                    {...register(`conditions.${index}.operator`)}
                  />
                  <Input
                    placeholder="Value (e.g. urgent)"
                    {...register(`conditions.${index}.value`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => conditionFields.remove(index)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Actions</CardTitle>
              <CardDescription>Whitelisted backend actions executed in order when conditions pass.</CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                actionFields.append({ type: 'log_activity', configJson: '{}', stopOnError: false })
              }
            >
              <Plus className="h-4 w-4" />
              Add Action
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {errors.actions?.message && (
              <p className="text-xs font-medium text-red-600">{errors.actions.message}</p>
            )}
            {actionFields.fields.map((field, index) => (
              <div
                key={field.id}
                className="space-y-3 rounded-lg border border-slate-200 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <Select
                      label={`Action #${index + 1} Type`}
                      error={errors.actions?.[index]?.type?.message}
                      options={WORKFLOW_ACTION_TYPES.map((t) => ({ label: t, value: t }))}
                      {...register(`actions.${index}.type`)}
                    />
                  </div>
                  {actionFields.fields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      className="mt-6"
                      onClick={() => actionFields.remove(index)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  )}
                </div>
                <Textarea
                  label="Action Config (JSON)"
                  className="font-mono text-xs"
                  {...register(`actions.${index}.configJson`)}
                />
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    className="h-3.5 w-3.5 rounded border-slate-300 text-indigo-600"
                    {...register(`actions.${index}.stopOnError`)}
                  />
                  Stop workflow execution if this action fails
                </label>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/workflows')}>
            Cancel
          </Button>
          <Button type="submit" disabled={isActiveWorkflow} isLoading={saveMutation.isPending}>
            {isEditing ? 'Save Workflow' : 'Create Workflow'}
          </Button>
        </div>
      </form>
    </div>
  )
}
