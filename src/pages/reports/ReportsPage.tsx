import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download, Printer } from 'lucide-react'
import { reportService } from '@/services/report.service'
import { exportService } from '@/services/export.service'
import { departmentService } from '@/services/department.service'
import { projectService } from '@/services/project.service'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { DateRangePicker } from '@/components/common/DateRangePicker'
import { FilterDropdown } from '@/components/common/FilterDropdown'
import { StatCard } from '@/components/common/StatCard'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Tabs } from '@/components/ui/Tabs'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import { normalizeApiError } from '@/utils/apiError'

type ReportTab =
  | 'employees'
  | 'departments'
  | 'projects'
  | 'tasks'
  | 'attendance'
  | 'workflows'

export function ReportsPage() {
  const toast = useToast()
  const [activeTab, setActiveTab] = useState<ReportTab>('employees')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [departmentId, setDepartmentId] = useState('')
  const [projectId, setProjectId] = useState('')
  const [exporting, setExporting] = useState(false)

  const departmentsQuery = useQuery({
    queryKey: ['departments', 'options'],
    queryFn: () => departmentService.getDepartments({ limit: 100 }),
    retry: false,
  })

  const projectsQuery = useQuery({
    queryKey: ['projects', 'options'],
    queryFn: () => projectService.getProjects({ limit: 100 }),
    retry: false,
  })

  const query = useQuery({
    queryKey: ['reports', activeTab, { startDate, endDate, departmentId, projectId }],
    queryFn: () => {
      const params = { startDate, endDate, departmentId, projectId }
      switch (activeTab) {
        case 'departments':
          return reportService.getDepartmentReports(params)
        case 'projects':
          return reportService.getProjectReports(params)
        case 'tasks':
          return reportService.getTaskReports(params)
        case 'attendance':
          return reportService.getAttendanceReports(params)
        case 'workflows':
          return reportService.getWorkflowReports(params)
        default:
          return reportService.getEmployeeReports(params)
      }
    },
  })

  const handleExportCsv = async () => {
    if (activeTab === 'workflows') return
    setExporting(true)
    try {
      const params = { startDate, endDate, departmentId, projectId }
      if (activeTab === 'employees') await exportService.exportEmployees(params)
      if (activeTab === 'departments') await exportService.exportDepartments(params)
      if (activeTab === 'projects') await exportService.exportProjects(params)
      if (activeTab === 'tasks') await exportService.exportTasks(params)
      if (activeTab === 'attendance') await exportService.exportAttendance(params)
      toast.success('Report exported', 'CSV download started.')
    } catch (err) {
      toast.error('Export failed', normalizeApiError(err).message)
    } finally {
      setExporting(false)
    }
  }

  const rows = query.data?.rows ?? []
  const summaryEntries = query.data?.summary ? Object.entries(query.data.summary) : []
  const keys = rows.length > 0 ? Object.keys(rows[0]).slice(0, 7) : []

  const columns: ColumnDef<Record<string, unknown>>[] = keys.map((key) => ({
    key,
    header: key.replace(/([A-Z])/g, ' $1').trim(),
    render: (row) => {
      const val = row[key]
      if (val === null || val === undefined) return '—'
      if (typeof val === 'object') return JSON.stringify(val)
      return String(val)
    },
  }))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Generate filtered operational reports, print summaries, or export CSV datasets."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Reports' }]}
        actions={
          <div className="flex flex-wrap items-center gap-2 no-print">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4" />
              Print Report
            </Button>
            {activeTab !== 'workflows' && (
              <PermissionGuard permission={PERMISSIONS.EXPORT_EXECUTE}>
                <Button onClick={handleExportCsv} isLoading={exporting}>
                  <Download className="h-4 w-4" />
                  Export CSV
                </Button>
              </PermissionGuard>
            )}
          </div>
        }
      />

      <div className="no-print space-y-4">
        <Tabs
          tabs={[
            { id: 'employees', label: 'Employees' },
            { id: 'departments', label: 'Departments' },
            { id: 'projects', label: 'Projects' },
            { id: 'tasks', label: 'Tasks' },
            { id: 'attendance', label: 'Attendance' },
            { id: 'workflows', label: 'Workflows' },
          ]}
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as ReportTab)}
        />

        <div className="flex flex-wrap items-center gap-3">
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            onChange={(r) => {
              setStartDate(r.startDate)
              setEndDate(r.endDate)
            }}
          />
          <FilterDropdown
            label="Department"
            value={departmentId}
            onChange={setDepartmentId}
            options={(departmentsQuery.data?.items ?? []).map((d) => ({
              label: d.name,
              value: d.id,
            }))}
          />
          <FilterDropdown
            label="Project"
            value={projectId}
            onChange={setProjectId}
            options={(projectsQuery.data?.items ?? []).map((p) => ({
              label: p.name,
              value: p.id,
            }))}
          />
        </div>
      </div>

      {query.isLoading ? (
        <LoadingSpinner label="Generating report..." />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <div className="space-y-6">
          {summaryEntries.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {summaryEntries.map(([key, val]) => (
                <StatCard
                  key={key}
                  title={key.replace(/([A-Z])/g, ' $1').trim()}
                  value={val}
                />
              ))}
            </div>
          )}

          {rows.length === 0 ? (
            <EmptyState
              title="No report rows matched your filters"
              description="Adjust the date range or filters to generate report records."
            />
          ) : (
            <DataTable
              data={rows}
              columns={columns}
              keyExtractor={(_, idx) => String(idx)}
            />
          )}
        </div>
      )}
    </div>
  )
}
