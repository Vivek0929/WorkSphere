import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Edit3, MessageSquarePlus, Trash2 } from 'lucide-react'
import { taskService } from '@/services/task.service'
import { userService } from '@/services/user.service'
import { taskSchema } from '@/schemas/domain.schema'
import {
  PRIORITY_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
} from '@/constants/roles'
import { PERMISSIONS } from '@/constants/permissions'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { PriorityBadge, StatusBadge } from '@/components/common/StatusBadge'
import { ActivityTimeline } from '@/components/common/ActivityTimeline'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDate, formatDateTime } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'
import { FormErrorAlert } from '@/components/common/FormErrorAlert'

type TaskValues = z.infer<typeof taskSchema>

export function TaskDetailsPage() {
  const { id = '' } = useParams()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { hasPermission } = useAuth()
  const canReadUsers = hasPermission(PERMISSIONS.USER_READ)
  const [formError, setFormError] = useState<string | null>(null)

  const [editOpen, setEditOpen] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingCommentText, setEditingCommentText] = useState('')

  const taskQuery = useQuery({
    queryKey: ['tasks', id],
    queryFn: () => taskService.getTaskById(id),
    enabled: Boolean(id),
  })

  const commentsQuery = useQuery({
    queryKey: ['tasks', id, 'comments'],
    queryFn: () => taskService.getTaskComments(id),
    enabled: Boolean(id),
  })

  const activityQuery = useQuery({
    queryKey: ['tasks', id, 'activity'],
    queryFn: () => taskService.getTaskActivity(id),
    enabled: Boolean(id),
  })

  const usersQuery = useQuery({
    queryKey: ['users', 'options'],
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
  } = useForm<TaskValues>({
    resolver: zodResolver(taskSchema),
  })

  useEffect(() => {
    const t = taskQuery.data
    if (t) {
      reset({
        title: t.title,
        description: t.description || '',
        status: t.status,
        priority: t.priority,
        assignee: t.assignee?.id || t.assignee?._id || '',
        dueDate: t.dueDate ? t.dueDate.slice(0, 10) : '',
        estimatedHours: t.estimatedHours,
        loggedHours: t.loggedHours,
      })
    }
  }, [taskQuery.data, reset])

  const updateMutation = useMutation({
    mutationFn: (values: TaskValues) =>
      taskService.updateTask(id, {
        title: values.title,
        description: values.description,
        status: values.status,
        priority: values.priority,
        dueDate: values.dueDate || null,
        estimatedHours:
          typeof values.estimatedHours === 'number' && !Number.isNaN(values.estimatedHours)
            ? values.estimatedHours
            : undefined,
        loggedHours:
          typeof values.loggedHours === 'number' && !Number.isNaN(values.loggedHours)
            ? values.loggedHours
            : undefined,
      }),
    onSuccess: () => {
      toast.success('Task updated')
      queryClient.invalidateQueries({ queryKey: ['tasks', id] })
      setEditOpen(false)
      setFormError(null)
    },
    onError: (err) => {
      const result = applyServerErrors(err, setError, [
        'title',
        'description',
        'status',
        'priority',
        'assignee',
        'dueDate',
        'estimatedHours',
        'loggedHours',
      ])
      setFormError(result.messages.length > 0 ? result.messages.join(' ') : null)
      toast.error('Update failed', normalizeApiError(err).message)
    },
  })

  const statusMutation = useMutation({
    mutationFn: (status: string) => taskService.updateTaskStatus(id, { status }),
    onSuccess: () => {
      toast.success('Status updated')
      queryClient.invalidateQueries({ queryKey: ['tasks', id] })
    },
    onError: (err) => toast.error('Update failed', normalizeApiError(err).message),
  })

  const priorityMutation = useMutation({
    mutationFn: (priority: string) => taskService.updateTaskPriority(id, { priority }),
    onSuccess: () => {
      toast.success('Priority updated')
      queryClient.invalidateQueries({ queryKey: ['tasks', id] })
    },
    onError: (err) => toast.error('Update failed', normalizeApiError(err).message),
  })

  const assignMutation = useMutation({
    mutationFn: (assignee: string | null) => taskService.assignTask(id, { assignee }),
    onSuccess: () => {
      toast.success('Assignee updated')
      queryClient.invalidateQueries({ queryKey: ['tasks', id] })
    },
    onError: (err) => toast.error('Assignment failed', normalizeApiError(err).message),
  })

  const addCommentMutation = useMutation({
    mutationFn: () => taskService.addTaskComment(id, { content: commentText.trim() }),
    onSuccess: () => {
      setCommentText('')
      queryClient.invalidateQueries({ queryKey: ['tasks', id, 'comments'] })
    },
    onError: (err) => toast.error('Comment failed', normalizeApiError(err).message),
  })

  const updateCommentMutation = useMutation({
    mutationFn: ({ commentId, content }: { commentId: string; content: string }) =>
      taskService.updateTaskComment(id, commentId, { content }),
    onSuccess: () => {
      setEditingCommentId(null)
      queryClient.invalidateQueries({ queryKey: ['tasks', id, 'comments'] })
    },
    onError: (err) => toast.error('Update failed', normalizeApiError(err).message),
  })

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => taskService.deleteTaskComment(id, commentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['tasks', id, 'comments'] }),
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  if (taskQuery.isLoading) return <LoadingSpinner />
  if (taskQuery.error || !taskQuery.data) {
    return <ErrorState error={taskQuery.error} onRetry={() => taskQuery.refetch()} />
  }

  const task = taskQuery.data
  const projectName =
    typeof task.project === 'object' ? task.project?.name : task.project || '—'

  return (
    <div className="space-y-6">
      <PageHeader
        title={task.title}
        description={task.description || 'Task execution and collaboration'}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Tasks', to: '/tasks' },
          { label: task.title },
        ]}
        actions={
          <PermissionGuard permission={PERMISSIONS.TASK_UPDATE}>
            <Button
              onClick={() => {
                setFormError(null)
                setEditOpen(true)
              }}
            >
              <Edit3 className="h-4 w-4" />
              Edit Task
            </Button>
          </PermissionGuard>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Comments</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <PermissionGuard permission={PERMISSIONS.TASK_COMMENT}>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (commentText.trim()) addCommentMutation.mutate()
                  }}
                  className="space-y-2"
                >
                  <Textarea
                    placeholder="Write a comment or status update..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!commentText.trim()}
                      isLoading={addCommentMutation.isPending}
                    >
                      <MessageSquarePlus className="h-4 w-4" />
                      Post Comment
                    </Button>
                  </div>
                </form>
              </PermissionGuard>

              {commentsQuery.isLoading ? (
                <LoadingSpinner />
              ) : (commentsQuery.data?.items ?? []).length === 0 ? (
                <EmptyState title="No comments yet" />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {commentsQuery.data!.items.map((comment) => (
                    <li key={comment.id} className="py-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900">
                          {comment.author?.name || 'Member'}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(comment.createdAt)}
                        </span>
                      </div>

                      {editingCommentId === comment.id ? (
                        <div className="mt-2 space-y-2">
                          <Textarea
                            value={editingCommentText}
                            onChange={(e) => setEditingCommentText(e.target.value)}
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              onClick={() =>
                                updateCommentMutation.mutate({
                                  commentId: comment.id,
                                  content: editingCommentText,
                                })
                              }
                            >
                              Save
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setEditingCommentId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="mt-1 flex items-start justify-between gap-3">
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">
                            {comment.content}
                          </p>
                          <PermissionGuard permission={PERMISSIONS.TASK_COMMENT}>
                            <div className="flex items-center gap-1 shrink-0">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingCommentId(comment.id)
                                  setEditingCommentText(comment.content)
                                }}
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => deleteCommentMutation.mutate(comment.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-600" />
                              </Button>
                            </div>
                          </PermissionGuard>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Activity History</CardTitle>
            </CardHeader>
            <CardContent>
              {activityQuery.isLoading ? (
                <LoadingSpinner />
              ) : (
                <ActivityTimeline items={activityQuery.data?.items ?? []} />
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Task Properties</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="mb-1 text-xs text-slate-500">Status</p>
              <PermissionGuard
                permission={PERMISSIONS.TASK_UPDATE}
                fallback={<StatusBadge status={task.status} />}
              >
                <Select
                  value={task.status}
                  onChange={(e) => statusMutation.mutate(e.target.value)}
                  options={TASK_STATUSES.map((s) => ({
                    label: TASK_STATUS_LABELS[s],
                    value: s,
                  }))}
                />
              </PermissionGuard>
            </div>

            <div>
              <p className="mb-1 text-xs text-slate-500">Priority</p>
              <PermissionGuard
                permission={PERMISSIONS.TASK_ASSIGN}
                fallback={<PriorityBadge priority={task.priority} />}
              >
                <Select
                  value={task.priority}
                  onChange={(e) => priorityMutation.mutate(e.target.value)}
                  options={TASK_PRIORITIES.map((p) => ({
                    label: PRIORITY_LABELS[p],
                    value: p,
                  }))}
                />
              </PermissionGuard>
            </div>

            <div>
              <p className="mb-1 text-xs text-slate-500">Assignee</p>
              <PermissionGuard
                permission={PERMISSIONS.TASK_ASSIGN}
                fallback={<p className="font-medium">{task.assignee?.name || 'Unassigned'}</p>}
              >
                {canReadUsers ? (
                  <Select
                    value={task.assignee?.id || task.assignee?._id || ''}
                    placeholder="Unassigned"
                    onChange={(e) => assignMutation.mutate(e.target.value || null)}
                    options={(usersQuery.data?.items ?? []).map((u) => ({
                      label: u.name,
                      value: u.id,
                    }))}
                  />
                ) : (
                  <p className="font-medium">{task.assignee?.name || 'Unassigned'}</p>
                )}
              </PermissionGuard>
            </div>

            <div>
              <p className="text-xs text-slate-500">Project</p>
              <p className="font-medium text-slate-900">{projectName}</p>
            </div>

            <div>
              <p className="text-xs text-slate-500">Deadline</p>
              <p className="font-medium text-slate-900">{formatDate(task.dueDate)}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-slate-500">Estimated</p>
                <p className="font-medium text-slate-900">{task.estimatedHours ?? 0}h</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Logged</p>
                <p className="font-medium text-slate-900">{task.loggedHours ?? 0}h</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <FormDialog open={editOpen} onClose={() => setEditOpen(false)} title="Edit Task">
        <form onSubmit={handleSubmit((v) => updateMutation.mutate(v))} className="space-y-4">
          <FormErrorAlert message={formError} />
          <Input label="Title" error={errors.title?.message} {...register('title')} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Status"
              options={TASK_STATUSES.map((s) => ({
                label: TASK_STATUS_LABELS[s],
                value: s,
              }))}
              {...register('status')}
            />
            <Select
              label="Priority"
              options={TASK_PRIORITIES.map((p) => ({
                label: PRIORITY_LABELS[p],
                value: p,
              }))}
              {...register('priority')}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input label="Due Date" type="date" {...register('dueDate')} />
            <Input
              label="Estimated (hrs)"
              type="number"
              step="0.5"
              {...register('estimatedHours', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
            />
            <Input
              label="Logged (hrs)"
              type="number"
              step="0.5"
              {...register('loggedHours', { setValueAs: (v) => (v === '' ? undefined : Number(v)) })}
            />
          </div>
          <Textarea label="Description" {...register('description')} />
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
