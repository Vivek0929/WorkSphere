import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { analyticsService } from '@/services/analytics.service'
import { PageHeader } from '@/components/common/PageHeader'
import { DateRangePicker } from '@/components/common/DateRangePicker'
import { StatCard } from '@/components/common/StatCard'
import { ChartCard } from '@/components/charts/ChartCard'
import { Tabs } from '@/components/ui/Tabs'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'

type AnalyticsTab =
  | 'dashboard'
  | 'employees'
  | 'departments'
  | 'projects'
  | 'tasks'
  | 'attendance'
  | 'workflows'

const CHART_COLORS = ['#4f46e5', '#16a34a', '#f59e0b', '#dc2626', '#0ea5e9', '#8b5cf6']

interface NormalizedChart {
  title: string
  type: 'bar' | 'pie' | 'line'
  labelKey: string
  dataKeys: string[]
  rows: Array<Record<string, unknown>>
}

function mapToRows(map: unknown, labelName = 'category'): Array<Record<string, unknown>> {
  if (!map || typeof map !== 'object' || Array.isArray(map)) return []
  return Object.entries(map as Record<string, unknown>)
    .filter(([, val]) => typeof val === 'number')
    .map(([key, val]) => ({
      [labelName]: key.replace(/_/g, ' '),
      count: val as number,
    }))
}

function aggRows(rows: unknown, labelName = 'category'): Array<Record<string, unknown>> {
  if (!Array.isArray(rows)) return []
  return rows.map((row) => {
    const r = row as Record<string, unknown>
    return {
      ...r,
      [labelName]: String(r._id ?? r.departmentName ?? r.projectName ?? r.name ?? 'unknown').replace(
        /_/g,
        ' ',
      ),
    }
  })
}

function extractAnalyticsView(
  tab: AnalyticsTab,
  data: Record<string, unknown> | undefined,
): {
  kpis: Array<{ label: string; value: string | number }>
  charts: NormalizedChart[]
} {
  if (!data) return { kpis: [], charts: [] }
  const kpis: Array<{ label: string; value: string | number }> = []
  const charts: NormalizedChart[] = []

  if (tab === 'dashboard') {
    const emp = (data.employees || {}) as Record<string, unknown>
    const proj = (data.projects || {}) as Record<string, unknown>
    const tasks = (data.tasks || {}) as Record<string, unknown>
    const att = (data.attendanceToday || {}) as Record<string, unknown>
    const wf = (data.workflows || {}) as Record<string, unknown>

    kpis.push(
      { label: 'Total Employees', value: Number(emp.total ?? 0) },
      { label: 'Total Projects', value: Number(proj.total ?? 0) },
      { label: 'Task Completion Rate', value: `${Number(tasks.completionRate ?? 0)}%` },
      { label: 'Today Attendance Records', value: Number(att.totalRecords ?? 0) },
      { label: 'Overdue Tasks', value: Number(tasks.overdue ?? 0) },
      { label: 'Active Workflows', value: Number(wf.active ?? 0) },
    )

    const projRows = mapToRows(proj.byStatus)
    if (projRows.length) {
      charts.push({ title: 'Projects by Status', type: 'pie', labelKey: 'category', dataKeys: ['count'], rows: projRows })
    }
    const taskRows = mapToRows(tasks.byStatus)
    if (taskRows.length) {
      charts.push({ title: 'Tasks by Status', type: 'bar', labelKey: 'category', dataKeys: ['count'], rows: taskRows })
    }
    const roleRows = mapToRows(emp.byRole)
    if (roleRows.length) {
      charts.push({ title: 'Employees by Role', type: 'bar', labelKey: 'category', dataKeys: ['count'], rows: roleRows })
    }
    return { kpis, charts }
  }

  const summary = (data.summary || {}) as Record<string, unknown>
  for (const [key, val] of Object.entries(summary)) {
    if (typeof val === 'number' || typeof val === 'string') {
      kpis.push({
        label: key.replace(/([A-Z])/g, ' $1').trim(),
        value: val,
      })
    }
  }

  if (tab === 'employees') {
    const byRole = aggRows(data.byRole)
    if (byRole.length) {
      charts.push({ title: 'Employees by Role', type: 'bar', labelKey: 'category', dataKeys: ['count'], rows: byRole })
    }
    const byDept = aggRows(data.byDepartment, 'departmentName')
    if (byDept.length) {
      charts.push({ title: 'Employees by Department', type: 'pie', labelKey: 'departmentName', dataKeys: ['count'], rows: byDept })
    }
    const joinings = aggRows(data.joiningsByMonth, 'month')
    if (joinings.length) {
      charts.push({ title: 'Joinings by Month', type: 'line', labelKey: 'month', dataKeys: ['count'], rows: joinings })
    }
  } else if (tab === 'departments') {
    const depts = aggRows(data.departments, 'name')
    if (depts.length) {
      charts.push({
        title: 'Department Headcount & Projects',
        type: 'bar',
        labelKey: 'name',
        dataKeys: ['employeeCount', 'projectCount'],
        rows: depts,
      })
      charts.push({
        title: 'Department Tasks (Total vs Completed)',
        type: 'bar',
        labelKey: 'name',
        dataKeys: ['totalTasks', 'completedTasks'],
        rows: depts,
      })
    }
  } else if (tab === 'projects') {
    const byStatus = aggRows(data.byStatus)
    if (byStatus.length) {
      charts.push({ title: 'Projects by Status', type: 'pie', labelKey: 'category', dataKeys: ['count'], rows: byStatus })
    }
    const byPriority = aggRows(data.byPriority)
    if (byPriority.length) {
      charts.push({ title: 'Projects by Priority', type: 'bar', labelKey: 'category', dataKeys: ['count'], rows: byPriority })
    }
  } else if (tab === 'tasks') {
    const byStatus = aggRows(data.byStatus)
    if (byStatus.length) {
      charts.push({ title: 'Tasks by Status', type: 'pie', labelKey: 'category', dataKeys: ['count'], rows: byStatus })
    }
    const byPriority = aggRows(data.byPriority)
    if (byPriority.length) {
      charts.push({ title: 'Tasks by Priority', type: 'bar', labelKey: 'category', dataKeys: ['count'], rows: byPriority })
    }
    const trend = aggRows(data.trend, 'day')
    if (trend.length) {
      charts.push({ title: '14-Day Task Activity Trend', type: 'line', labelKey: 'day', dataKeys: ['events'], rows: trend })
    }
  } else if (tab === 'attendance') {
    const byStatus = aggRows(data.byStatus)
    if (byStatus.length) {
      charts.push({ title: 'Attendance by Status', type: 'pie', labelKey: 'category', dataKeys: ['count'], rows: byStatus })
    }
    const dailyTrend = aggRows(data.dailyTrend, 'date')
    if (dailyTrend.length) {
      charts.push({
        title: 'Daily Attendance Trend',
        type: 'line',
        labelKey: 'date',
        dataKeys: ['present', 'late', 'absent'],
        rows: dailyTrend,
      })
    }
  } else if (tab === 'workflows') {
    const byStatus = aggRows(data.byStatus)
    if (byStatus.length) {
      charts.push({ title: 'Workflows by Status', type: 'pie', labelKey: 'category', dataKeys: ['count'], rows: byStatus })
    }
    const execByStatus = aggRows(data.executionsByStatus)
    if (execByStatus.length) {
      charts.push({ title: 'Executions by Status', type: 'bar', labelKey: 'category', dataKeys: ['count'], rows: execByStatus })
    }
  }

  return { kpis, charts }
}

export function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('dashboard')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const query = useQuery<Record<string, unknown>>({
    queryKey: ['analytics', activeTab, { startDate, endDate }],
    queryFn: async () => {
      const params = { startDate, endDate }
      switch (activeTab) {
        case 'employees':
          return analyticsService.getEmployees(params)
        case 'departments':
          return analyticsService.getDepartments(params)
        case 'projects':
          return analyticsService.getProjects(params)
        case 'tasks':
          return analyticsService.getTasks(params)
        case 'attendance':
          return analyticsService.getAttendance(params)
        case 'workflows':
          return analyticsService.getWorkflows(params)
        default:
          return (await analyticsService.getDashboard(params)) as unknown as Record<string, unknown>
      }
    },
  })

  const { kpis, charts } = extractAnalyticsView(
    activeTab,
    query.data as Record<string, unknown> | undefined,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Live operational metrics and visual breakdowns across WorkSphere modules."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Analytics' }]}
        actions={
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            onChange={(r) => {
              setStartDate(r.startDate)
              setEndDate(r.endDate)
            }}
          />
        }
      />

      <Tabs
        tabs={[
          { id: 'dashboard', label: 'Overview' },
          { id: 'employees', label: 'Employees' },
          { id: 'departments', label: 'Departments' },
          { id: 'projects', label: 'Projects' },
          { id: 'tasks', label: 'Tasks' },
          { id: 'attendance', label: 'Attendance' },
          { id: 'workflows', label: 'Workflows' },
        ]}
        activeTab={activeTab}
        onChange={(id) => setActiveTab(id as AnalyticsTab)}
      />

      {query.isLoading ? (
        <LoadingSpinner label="Loading analytics data..." />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : !query.data ? (
        <EmptyState title="No analytics data available" />
      ) : (
        <div className="space-y-6">
          {kpis.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {kpis.map((kpi) => (
                <StatCard key={kpi.label} title={kpi.label} value={kpi.value} />
              ))}
            </div>
          )}

          {charts.length === 0 ? (
            <EmptyState
              title="No chart series returned"
              description="Charts render automatically once records exist for the selected period."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {charts.map((chart) => (
                <ChartCard key={chart.title} title={chart.title}>
                  <ResponsiveContainer width="100%" height="100%">
                    {chart.type === 'pie' ? (
                      <PieChart>
                        <Pie
                          data={chart.rows}
                          dataKey={chart.dataKeys[0]}
                          nameKey={chart.labelKey}
                          cx="50%"
                          cy="50%"
                          outerRadius={88}
                          label
                        >
                          {chart.rows.map((_, idx) => (
                            <Cell
                              key={idx}
                              fill={CHART_COLORS[idx % CHART_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    ) : chart.type === 'line' ? (
                      <LineChart data={chart.rows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey={chart.labelKey} tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        {chart.dataKeys.map((k, idx) => (
                          <Line
                            key={k}
                            type="monotone"
                            dataKey={k}
                            stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                            strokeWidth={2}
                          />
                        ))}
                      </LineChart>
                    ) : (
                      <BarChart data={chart.rows}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey={chart.labelKey} tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        {chart.dataKeys.map((k, idx) => (
                          <Bar
                            key={k}
                            dataKey={k}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                            radius={[4, 4, 0, 0]}
                          />
                        ))}
                      </BarChart>
                    )}
                  </ResponsiveContainer>
                </ChartCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
