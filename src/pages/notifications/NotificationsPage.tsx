import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, CheckCheck, Plus, Trash2 } from 'lucide-react'
import { notificationService } from '@/services/notification.service'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { Pagination } from '@/components/common/Pagination'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'

export function NotificationsPage() {
  const toast = useToast()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [userId, setUserId] = useState('')

  const query = useQuery({
    queryKey: ['notifications', { page, unreadOnly }],
    queryFn: () =>
      unreadOnly
        ? notificationService.getUnreadNotifications({ page, limit: 15 })
        : notificationService.getNotifications({ page, limit: 15 }),
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => notificationService.markAsRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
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
        title,
        message,
        userId: userId || undefined,
      }),
    onSuccess: () => {
      toast.success('Notification sent')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      setCreateOpen(false)
      setTitle('')
      setMessage('')
      setUserId('')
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
            <PermissionGuard permission={PERMISSIONS.NOTIFICATIONS_CREATE}>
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
                const isRead = Boolean(item.isRead ?? item.read)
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
          <Input
            label="Recipient User ID (optional)"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending}>
              Send
            </Button>
          </div>
        </form>
      </FormDialog>
    </div>
  )
}
