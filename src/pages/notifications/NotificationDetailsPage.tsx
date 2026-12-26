import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Check, Trash2 } from 'lucide-react'
import { notificationService } from '@/services/notification.service'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDateTime } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'

function resolveResourceLink(relatedModel?: string | null, relatedId?: string | null): string | null {
  if (!relatedModel || !relatedId) return null
  const key = relatedModel.toLowerCase()
  if (key.includes('task')) return `/tasks/${relatedId}`
  if (key.includes('project')) return `/projects/${relatedId}`
  if (key.includes('document')) return `/documents/${relatedId}`
  if (key.includes('workflow')) return `/workflows/${relatedId}`
  if (key.includes('attendance')) return '/attendance'
  if (key.includes('user')) return `/employees/${relatedId}`
  return null
}

export function NotificationDetailsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['notifications', id],
    queryFn: () => notificationService.getNotificationById(id),
    enabled: Boolean(id),
  })

  const markReadMutation = useMutation({
    mutationFn: () => notificationService.markAsRead(id),
    onSuccess: () => {
      toast.success('Marked as read')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (err) => toast.error('Action failed', normalizeApiError(err).message),
  })

  const deleteMutation = useMutation({
    mutationFn: () => notificationService.deleteNotification(id),
    onSuccess: () => {
      toast.success('Notification deleted')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      navigate('/notifications', { replace: true })
    },
    onError: (err) => toast.error('Delete failed', normalizeApiError(err).message),
  })

  if (query.isLoading) return <LoadingSpinner />
  if (query.error || !query.data) {
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  }

  const notif = query.data
  const isRead = Boolean(notif.isRead)
  const targetLink =
    notif.actionUrl || resolveResourceLink(notif.relatedModel, notif.relatedId)

  return (
    <div className="space-y-6">
      <PageHeader
        title={notif.title}
        breadcrumbs={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'Notifications', to: '/notifications' },
          { label: 'Details' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {!isRead && (
              <Button variant="outline" onClick={() => markReadMutation.mutate()}>
                <Check className="h-4 w-4" />
                Mark Read
              </Button>
            )}
            <Button variant="danger" onClick={() => deleteMutation.mutate()}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        }
      />

      <Card className="max-w-2xl">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>{notif.title}</CardTitle>
          <div className="flex items-center gap-2">
            {notif.type && <Badge>{notif.type}</Badge>}
            <Badge variant={isRead ? 'default' : 'primary'}>{isRead ? 'Read' : 'Unread'}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-700 whitespace-pre-wrap">{notif.message}</p>
          <p className="text-xs text-slate-400">Received {formatDateTime(notif.createdAt)}</p>
          {targetLink && (
            <Link to={targetLink}>
              <Button variant="outline" size="sm">
                Open Related Resource
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
