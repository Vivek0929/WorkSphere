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

const CHART_COLORS = ['#4f46e5', '#16a34a', '#f59e0b', '#dc2626', '#0ea5e9']

export function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('dashboard')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const query = useQuery({
    queryKey: ['analytics', activeTab, { startDate, endDate }],
    queryFn: () => {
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
          return analyticsService.getDashboard(params)
      }
    },
  })

  const data = query.data
  const summaryEntries = data?.summary ? Object.entries(data.summary) : []
  const kpis = data?.kpis ?? []
  const chartEntries = data?.charts ? Object.entries(data.charts) : []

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
      ) : !data ? (
        <EmptyState title="No analytics data available" />
      ) : (
        <div className="space-y-6">
          {(kpis.length > 0 || summaryEntries.length > 0) && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {kpis.length > 0
                ? kpis.map((kpi, idx) => (
                    <StatCard
                      key={kpi.key || kpi.label || idx}
                      title={kpi.label}
                      value={kpi.value}
                      trend={typeof kpi.change === 'number' ? { value: kpi.change } : undefined}
                    />
                  ))
                : summaryEntries.map(([key, val]) => (
                    <StatCard
                      key={key}
                      title={key.replace(/([A-Z])/g, ' $1').trim()}
                      value={val}
                    />
                  ))}
            </div>
          )}

          {chartEntries.length === 0 ? (
            <EmptyState
              title="No chart series returned"
              description="Charts render automatically once the backend analytics endpoint returns series data."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {chartEntries.map(([chartName, rows], chartIdx) => {
                if (!Array.isArray(rows) || rows.length === 0) return null
                const sample = rows[0]
                const labelKey =
                  Object.keys(sample).find((k) => typeof sample[k] === 'string') ||
                  Object.keys(sample)[0]
                const numericKeys = Object.keys(sample).filter(
                  (k) => typeof sample[k] === 'number',
                )
                const title = chartName.replace(/([A-Z])/g, ' $1').trim()

                return (
                  <ChartCard key={chartName} title={title}>
                    <ResponsiveContainer width="100%" height="100%">
                      {chartIdx % 3 === 1 && numericKeys.length === 1 ? (
                        <PieChart>
                          <Pie
                            data={rows}
                            dataKey={numericKeys[0]}
                            nameKey={labelKey}
                            cx="50%"
                            cy="50%"
                            outerRadius={88}
                            label
                          >
                            {rows.map((_, idx) => (
                              <Cell
                                key={idx}
                                fill={CHART_COLORS[idx % CHART_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      ) : chartIdx % 3 === 2 ? (
                        <LineChart data={rows}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey={labelKey} tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip />
                          {numericKeys.map((k, idx) => (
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
                        <BarChart data={rows}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey={labelKey} tick={{ fontSize: 12 }} />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip />
                          {numericKeys.map((k, idx) => (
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
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
