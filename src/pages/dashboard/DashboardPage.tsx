import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertTriangle,
  CalendarCheck2,
  CheckSquare,
  Clock,
  FolderKanban,
  GitBranch,
  Server,
  Users,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { PERMISSIONS } from '@/constants/permissions'
import { ROLES, TASK_STATUS_LABELS, type TaskStatus } from '@/constants/roles'
import { analyticsService } from '@/services/analytics.service'
import { attendanceService } from '@/services/attendance.service'
import { projectService } from '@/services/project.service'
import { taskService } from '@/services/task.service'
import { activityLogService } from '@/services/activityLog.service'
import { systemService } from '@/services/system.service'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { ChartCard } from '@/components/charts/ChartCard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { StatusBadge, PriorityBadge } from '@/components/common/StatusBadge'
import { ActivityTimeline } from '@/components/common/ActivityTimeline'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { formatDate, formatDurationHours } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'
import { findPreviousOpenRecord, getRecordDateKey, isOpenRecord } from '@/utils/attendance'

export function DashboardPage() {
  const { user, hasPermission } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const canAnalytics = hasPermission(PERMISSIONS.ANALYTICS_READ)
  const canProjects = hasPermission(PERMISSIONS.PROJECT_READ)
  const canTasks = hasPermission(PERMISSIONS.TASK_READ)
  const canActivity = hasPermission(PERMISSIONS.AUDIT_READ)
  const canSystem = hasPermission(PERMISSIONS.SYSTEM_READ)
  const canAttendance =
    hasPermission(PERMISSIONS.ATTENDANCE_CHECKIN) ||
    hasPermission(PERMISSIONS.ATTENDANCE_READ)

  const dashboardQuery = useQuery({
    queryKey: ['analytics', 'dashboard'],
    queryFn: () => analyticsService.getDashboard(),
    enabled: canAnalytics,
    retry: false,
  })

  const projectsQuery = useQuery({
    queryKey: ['projects', 'dashboard-preview'],
    queryFn: () => projectService.getProjects({ limit: 5 }),
    enabled: canProjects,
    retry: false,
  })

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'dashboard-preview'],
    queryFn: () => taskService.getTasks({ limit: 5 }),
    enabled: canTasks,
    retry: false,
  })

  const myAttendanceQuery = useQuery({
    queryKey: ['attendance', 'me', 'dashboard'],
    queryFn: () => attendanceService.getMyAttendance({ limit: 5 }),
    enabled: canAttendance,
    retry: false,
  })

  const todayAttendanceQuery = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: () => attendanceService.getTodayAttendance(),
    enabled: hasPermission(PERMISSIONS.ATTENDANCE_CHECKIN),
    retry: false,
  })

  const activityQuery = useQuery({
    queryKey: ['activity-logs', 'dashboard'],
    queryFn: () => activityLogService.getActivityLogs({ limit: 6 }),
    enabled: canActivity,
    retry: false,
  })

  const healthQuery = useQuery({
    queryKey: ['system', 'health', 'dashboard'],
    queryFn: () => systemService.getHealth(),
    enabled: canSystem,
    retry: false,
  })

  const checkInMutation = useMutation({
    mutationFn: () => attendanceService.checkIn(),
    onSuccess: () => {
      toast.success('Checked in', 'Your attendance check-in has been recorded.')
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
      queryClient.invalidateQueries({ queryKey: ['attendance', 'today'] })
      queryClient.invalidateQueries({ queryKey: ['analytics', 'dashboard'] })
    },
    onError: (err) => toast.error('Check-in failed', normalizeApiError(err).message),
  })

  const checkOutMutation = useMutation({
    mutationFn: () => attendanceService.checkOut(),
    onSuccess: () => {
      toast.success('Checked out', 'Your attendance check-out has been recorded.')
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
      queryClient.invalidateQueries({ queryKey: ['attendance', 'today'] })
      queryClient.invalidateQueries({ queryKey: ['analytics', 'dashboard'] })
    },
    onError: (err) => toast.error('Check-out failed', normalizeApiError(err).message),
  })

  const analytics = dashboardQuery.data
  const taskChartData = analytics?.tasks?.byStatus
    ? Object.entries(analytics.tasks.byStatus).map(([status, count]) => ({
        status: TASK_STATUS_LABELS[status as TaskStatus] || status,
        count,
      }))
    : []

  const recentAttendance = myAttendanceQuery.data?.items ?? []
  const latestAttendance = todayAttendanceQuery.data ?? null
  const isCheckedInToday = isOpenRecord(latestAttendance)
  const previousOpenRecord = findPreviousOpenRecord(recentAttendance)

  const roleSubtitle: Record<string, string> = {
    [ROLES.SUPER_ADMIN]: 'Platform-wide operations, organizations, and system health overview.',
    [ROLES.ORG_ADMIN]: 'Organization workforce, projects, workflows, and compliance overview.',
    [ROLES.HR_MANAGER]: 'Workforce directory, attendance metrics, and employee operations.',
    [ROLES.PROJECT_MANAGER]: 'Assigned projects, delivery progress, and team task execution.',
    [ROLES.DEPARTMENT_MANAGER]: 'Department workforce, initiatives, and operational metrics.',
    [ROLES.TEAM_LEADER]: 'Team deliverables, task status, and daily coordination.',
    [ROLES.EMPLOYEE]: 'Your personal tasks, projects, attendance, and recent activity.',
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name || 'Workspace Member'}`}
        description={
          (user?.role && roleSubtitle[user.role]) ||
          'WorkSphere Enterprise Resource & Workflow Overview.'
        }
        actions={
          canAttendance ? (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => checkInMutation.mutate()}
                isLoading={checkInMutation.isPending}
                disabled={isCheckedInToday || todayAttendanceQuery.isLoading || checkOutMutation.isPending}
              >
                <Clock className="h-4 w-4 text-emerald-600" />
                Check In
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => checkOutMutation.mutate()}
                isLoading={checkOutMutation.isPending}
                disabled={!isCheckedInToday || checkInMutation.isPending}
              >
                <CalendarCheck2 className="h-4 w-4 text-indigo-600" />
                Check Out
              </Button>
            </div>
          ) : undefined
        }
      />

      {previousOpenRecord && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            You didn&apos;t check out on {getRecordDateKey(previousOpenRecord) || 'a previous day'}. Ask HR
            to regularize it.
          </p>
        </div>
      )}

      {canAnalytics && dashboardQuery.isLoading ? (
        <LoadingSpinner label="Loading dashboard metrics..." />
      ) : canAnalytics && dashboardQuery.error ? (
        <ErrorState
          error={dashboardQuery.error}
          title="Analytics overview unavailable"
          onRetry={() => dashboardQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {canProjects && (
            <StatCard
              title="Projects"
              value={analytics?.projects?.total ?? projectsQuery.data?.pagination.total ?? 0}
              subtitle={
                analytics?.projects
                  ? `Avg progress: ${analytics.projects.averageProgress}%`
                  : 'Accessible projects'
              }
              icon={<FolderKanban className="h-5 w-5" />}
            />
          )}
          {canTasks && (
            <StatCard
              title="Tasks"
              value={analytics?.tasks?.total ?? tasksQuery.data?.pagination.total ?? 0}
              subtitle={
                analytics?.tasks
                  ? `${analytics.tasks.completionRate}% completed · ${analytics.tasks.overdue} overdue`
                  : 'Active tracked tasks'
              }
              icon={<CheckSquare className="h-5 w-5" />}
            />
          )}
          {hasPermission(PERMISSIONS.USER_READ) && (
            <StatCard
              title="Employees"
              value={analytics?.employees?.total ?? '—'}
              subtitle={
                analytics?.employees
                  ? `${analytics.employees.active} active · ${analytics.departments?.total ?? 0} depts`
                  : 'Workforce headcount'
              }
              icon={<Users className="h-5 w-5" />}
            />
          )}
          {hasPermission(PERMISSIONS.WORKFLOW_READ) && (
            <StatCard
              title="Active Workflows"
              value={analytics?.workflows?.active ?? 0}
              subtitle={
                analytics?.workflows
                  ? `${analytics.workflows.total} total configured`
                  : 'Automation rules'
              }
              icon={<GitBranch className="h-5 w-5" />}
            />
          )}
          {canSystem && (
            <StatCard
              title="System Health"
              value={healthQuery.data?.status || 'Checking...'}
              subtitle={
                typeof healthQuery.data?.uptimeSeconds === 'number'
                  ? `Uptime: ${Math.floor(healthQuery.data.uptimeSeconds / 60)}m`
                  : 'Monitoring endpoint'
              }
              icon={<Server className="h-5 w-5" />}
            />
          )}
          {canAttendance && (
            <StatCard
              title="Latest Attendance"
              value={isCheckedInToday ? 'Checked In' : latestAttendance?.status || 'Not checked in'}
              subtitle={
                latestAttendance?.checkIn
                  ? `Since ${formatDate(latestAttendance.checkIn)}`
                  : latestAttendance
                    ? formatDurationHours(undefined, latestAttendance.workedMinutes)
                    : 'Check in to start tracking'
              }
              icon={<Clock className="h-5 w-5" />}
            />
          )}
        </div>
      )}

      {canAnalytics && taskChartData.length > 0 && (
        <ChartCard
          title="Task Distribution by Status"
          description="Live analytics feed from WorkSphere API"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={taskChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="status" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#4f46e5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {canTasks && (
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Recent Tasks</CardTitle>
              <Link to="/tasks" className="text-xs font-medium text-indigo-600 hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {tasksQuery.isLoading ? (
                <LoadingSpinner />
              ) : tasksQuery.error ? (
                <ErrorState error={tasksQuery.error} onRetry={() => tasksQuery.refetch()} />
              ) : (tasksQuery.data?.items ?? []).length === 0 ? (
                <EmptyState title="No tasks assigned" description="Tasks will appear here." />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {tasksQuery.data!.items.map((task) => (
                    <li key={task.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <Link
                          to={`/tasks/${task.id}`}
                          className="truncate text-sm font-medium text-slate-900 hover:text-indigo-600 block"
                        >
                          {task.title}
                        </Link>
                        <p className="text-xs text-slate-500">
                          Due {formatDate(task.dueDate)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <PriorityBadge priority={task.priority} />
                        <StatusBadge status={task.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}

        {canProjects && (
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle>Projects</CardTitle>
              <Link to="/projects" className="text-xs font-medium text-indigo-600 hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent>
              {projectsQuery.isLoading ? (
                <LoadingSpinner />
              ) : projectsQuery.error ? (
                <ErrorState error={projectsQuery.error} onRetry={() => projectsQuery.refetch()} />
              ) : (projectsQuery.data?.items ?? []).length === 0 ? (
                <EmptyState title="No projects yet" description="Assigned projects appear here." />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {projectsQuery.data!.items.map((project) => (
                    <li key={project.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <Link
                          to={`/projects/${project.id}`}
                          className="truncate text-sm font-medium text-slate-900 hover:text-indigo-600 block"
                        >
                          {project.name}
                        </Link>
                        <p className="text-xs text-slate-500">
                          Target {formatDate(project.endDate)}
                        </p>
                      </div>
                      <StatusBadge status={project.status} />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {(canActivity || (analytics?.recentActivity && analytics.recentActivity.length > 0)) && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            {canActivity && (
              <Link
                to="/activity-logs"
                className="text-xs font-medium text-indigo-600 hover:underline"
              >
                View activity log
              </Link>
            )}
          </CardHeader>
          <CardContent>
            {canActivity && activityQuery.isLoading ? (
              <LoadingSpinner />
            ) : canActivity && activityQuery.error ? (
              <ErrorState error={activityQuery.error} onRetry={() => activityQuery.refetch()} />
            ) : (
              <ActivityTimeline
                items={
                  canActivity
                    ? activityQuery.data?.items ?? []
                    : analytics?.recentActivity ?? []
                }
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
