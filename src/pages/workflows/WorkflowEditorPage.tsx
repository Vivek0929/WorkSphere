import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { z } from 'zod'
import { workflowService } from '@/services/workflow.service'
import { workflowSchema } from '@/schemas/domain.schema'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { normalizeApiError } from '@/utils/apiError'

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
    formState: { errors },
  } = useForm<WorkflowFormValues>({
    resolver: zodResolver(workflowSchema),
    defaultValues: {
      name: '',
      description: '',
      triggerType: '',
      triggerConfigJson: '{}',
      conditions: [],
      actions: [{ type: '', configJson: '{}' }],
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
        triggerType: wf.trigger?.type || '',
        triggerConfigJson: wf.trigger?.config ? JSON.stringify(wf.trigger.config, null, 2) : '{}',
        conditions: wf.conditions ?? [],
        actions:
          wf.actions && wf.actions.length > 0
            ? wf.actions.map((a) => ({
                type: a.type,
                configJson: a.config ? JSON.stringify(a.config, null, 2) : '{}',
              }))
            : [{ type: '', configJson: '{}' }],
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
            config: safeParseJson(a.configJson),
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
          config: triggerConfig,
        },
        conditions: values.conditions,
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
    onError: (err) => toast.error('Save failed', normalizeApiError(err).message),
  })

  if (isEditing && existingQuery.isLoading) return <LoadingSpinner />
  if (isEditing && existingQuery.error) {
    return <ErrorState error={existingQuery.error} onRetry={() => existingQuery.refetch()} />
  }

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

      <form
        onSubmit={handleSubmit((v) => saveMutation.mutate(v))}
        className="space-y-6 max-w-4xl"
      >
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
              Specify the exact trigger identifier supported by the WorkSphere backend schema.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="Trigger Type"
              placeholder="e.g. task.created, project.status_changed, manual"
              error={errors.triggerType?.message}
              {...register('triggerType')}
            />
            <Textarea
              label="Trigger Config (JSON)"
              className="font-mono text-xs"
              {...register('triggerConfigJson')}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Conditions</CardTitle>
              <CardDescription>Optional evaluation rules checked before running actions.</CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => conditionFields.append({ field: '', operator: '', value: '' })}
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
                  className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]"
                >
                  <Input
                    placeholder="Field (e.g. priority)"
                    error={errors.conditions?.[index]?.field?.message}
                    {...register(`conditions.${index}.field`)}
                  />
                  <Input
                    placeholder="Operator (e.g. equals)"
                    error={errors.conditions?.[index]?.operator?.message}
                    {...register(`conditions.${index}.operator`)}
                  />
                  <Input
                    placeholder="Value"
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
              <CardDescription>Declarative backend actions executed when conditions pass.</CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => actionFields.append({ type: '', configJson: '{}' })}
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
                    <Input
                      label={`Action #${index + 1} Type`}
                      placeholder="e.g. send_notification, assign_task, update_status"
                      error={errors.actions?.[index]?.type?.message}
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
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => navigate('/workflows')}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saveMutation.isPending}>
            {isEditing ? 'Save Workflow' : 'Create Workflow'}
          </Button>
        </div>
      </form>
    </div>
  )
}
