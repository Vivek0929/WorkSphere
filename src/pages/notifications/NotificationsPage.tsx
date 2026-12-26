import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCheck, Plus, Trash2 } from 'lucide-react'
import { notificationService } from '@/services/notification.service'
import { userService } from '@/services/user.service'
import { PERMISSIONS } from '@/constants/permissions'
import { NOTIFICATION_PRIORITIES, NOTIFICATION_TYPES } from '@/constants/roles'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Input'
import { Pagination } from '@/components/common/Pagination'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'

export function NotificationsPage() {
  const { hasPermission } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [recipient, setRecipient] = useState('')
  const [type, setType] = useState('info')
  const [priority, setPriority] = useState('normal')

  const query = useQuery({
    queryKey: ['notifications', { page, unreadOnly }],
    queryFn: () =>
      unreadOnly
        ? notificationService.getUnreadNotifications({ page, limit: 15 })
        : notificationService.getNotifications({ page, limit: 15 }),
  })

  const usersQuery = useQuery({
    queryKey: ['users', 'options'],
    queryFn: () => userService.getUsers({ limit: 100 }),
    enabled: hasPermission(PERMISSIONS.USER_READ) && hasPermission(PERMISSIONS.NOTIFICATION_CREATE),
    retry: false,
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    onError: (err) => toast.error('Action failed', normalizeApiError(err).message),
  })

  const markAllMutation = useMutation({
    mutationFn: () => notificationService.markAllAsRead(),
    onSuccess: () => {
      toast.success('All notifications marked as read')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (err) => toast.error('Action failed', normalizeApiError(err).message),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => notificationService.deleteNotification(id),
    onSuccess: () => {
      toast.success('Notification removed')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  const createMutation = useMutation({
    mutationFn: () =>
      notificationService.createNotification({
        recipient,
        title,
        message,
        type,
        priority,
      }),
    onSuccess: () => {
      toast.success('Notification sent')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      setCreateOpen(false)
      setTitle('')
      setMessage('')
      setRecipient('')
    },
    onError: (err) => toast.error('Send failed', normalizeApiError(err).message),
  })

  const items = query.data?.items ?? []

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Center"
        description="Stay informed on assignments, workflow triggers, and workspace alerts."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Notifications' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={unreadOnly ? 'primary' : 'outline'}
              size="sm"
              onClick={() => {
                setUnreadOnly((v) => !v)
                setPage(1)
              }}
            >
              Unread Only
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllMutation.mutate()}
              isLoading={markAllMutation.isPending}
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </Button>
            <PermissionGuard permission={PERMISSIONS.NOTIFICATION_CREATE}>
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Send Notification
              </Button>
            </PermissionGuard>
          </div>
        }
      />

      {query.isLoading ? (
        <LoadingSpinner />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No notifications"
          description={unreadOnly ? 'All notifications are read.' : 'Your inbox is empty.'}
          icon={<Bell className="h-6 w-6" />}
        />
      ) : (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <ul className="divide-y divide-slate-100">
              {items.map((item) => {
                const isRead = Boolean(item.isRead)
                return (
                  <li
                    key={item.id}
                    className={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${
                      !isRead ? 'bg-indigo-50/40' : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/notifications/${item.id}`}
                          className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {item.title}
                        </Link>
                        {!isRead && <Badge variant="primary">Unread</Badge>}
                        {item.type && <Badge>{item.type}</Badge>}
                      </div>
                      <p className="text-sm text-slate-600">{item.message}</p>
                      <p className="text-xs text-slate-400">{formatDateTime(item.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!isRead && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => markReadMutation.mutate(item.id)}
                        >
                          Mark read
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Delete notification"
                        onClick={() => deleteMutation.mutate(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
            {query.data?.pagination && (
              <Pagination pagination={query.data.pagination} onPageChange={setPage} />
            )}
          </CardContent>
        </Card>
      )}

      <FormDialog open={createOpen} onClose={() => setCreateOpen(false)} title="Send Notification">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            createMutation.mutate()
          }}
          className="space-y-4"
        >
          {(usersQuery.data?.items?.length ?? 0) > 0 ? (
            <Select
              label="Recipient"
              placeholder="Select recipient"
              required
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              options={(usersQuery.data?.items ?? []).map((u) => ({
                label: `${u.name} (${u.email})`,
                value: u.id,
              }))}
            />
          ) : (
            <Input
              label="Recipient User ID"
              required
              placeholder="24-char user ObjectId"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
            />
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              options={NOTIFICATION_TYPES.map((t) => ({
                label: t.charAt(0).toUpperCase() + t.slice(1),
                value: t,
              }))}
            />
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              options={NOTIFICATION_PRIORITIES.map((p) => ({
                label: p.charAt(0).toUpperCase() + p.slice(1),
                value: p,
              }))}
            />
          </div>
          <Input
            label="Title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            label="Message"
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!recipient} isLoading={createMutation.isPending}>
              Send
            </Button>
          </div>
        </form>
      </FormDialog>
    </div>
  )
}
