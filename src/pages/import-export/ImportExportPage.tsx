import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Download, UploadCloud } from 'lucide-react'
import { importService, type ImportTarget } from '@/services/import.service'
import { exportService, type ExportTarget } from '@/services/export.service'
import { PERMISSIONS } from '@/constants/permissions'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { FileUploader } from '@/components/common/FileUploader'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import type { ImportResult } from '@/types/models'
import { normalizeApiError } from '@/utils/apiError'

const CSV_HEADER_HINTS: Record<ImportTarget, string> = {
  employees:
    'firstName, lastName, email, role, department, designation, phone, employeeId, status, date_of_joining, gender, password',
  departments:
    'name, code, description, manager_email, status, location, budget, parent_department',
  projects:
    'name, code, manager_email, department, status, priority, start_date, end_date, budget, member_emails, tags',
  tasks:
    'project_code, title, description, assignee_email, status, priority, start_date, due_date, estimated_hours, logged_hours, tags',
}

export function ImportExportPage() {
  const toast = useToast()
  const [target, setTarget] = useState<ImportTarget>('employees')
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [exportingTarget, setExportingTarget] = useState<ExportTarget | null>(null)

  const importMutation = useMutation({
    mutationFn: () => {
      if (!file) throw new Error('Select a CSV file to import')
      switch (target) {
        case 'departments':
          return importService.importDepartments(file, setProgress)
        case 'projects':
          return importService.importProjects(file, setProgress)
        case 'tasks':
          return importService.importTasks(file, setProgress)
        default:
          return importService.importEmployees(file, setProgress)
      }
    },
    onSuccess: (res) => {
      setResult(res)
      const created = res.created ?? 0
      const failed = res.failed ?? 0
      const skipped = res.skipped ?? 0
      const summary = `Created: ${created}, Skipped: ${skipped}, Failed: ${failed}`
      const rowMessages = (res.errors ?? [])
        .slice(0, 3)
        .map((e) => `${e.row ? `Row ${e.row}: ` : ''}${e.message}`)
        .join(' | ')
      const description = rowMessages ? `${summary}. ${rowMessages}` : summary

      if (created === 0 && failed > 0) {
        toast.error('CSV import failed', description)
      } else if (failed > 0 || skipped > 0) {
        toast.warning('CSV import completed with issues', description)
      } else {
        toast.success('CSV import completed', description)
      }
      setProgress(0)
    },
    onError: (err) => {
      setProgress(0)
      toast.error('Import failed', normalizeApiError(err).message)
    },
  })

  const handleExport = async (exportType: ExportTarget) => {
    setExportingTarget(exportType)
    try {
      if (exportType === 'employees') await exportService.exportEmployees()
      if (exportType === 'departments') await exportService.exportDepartments()
      if (exportType === 'projects') await exportService.exportProjects()
      if (exportType === 'tasks') await exportService.exportTasks()
      if (exportType === 'attendance') await exportService.exportAttendance()
      toast.success('Export ready', `Downloaded ${exportType}.csv`)
    } catch (err) {
      toast.error('Export failed', normalizeApiError(err).message)
    } finally {
      setExportingTarget(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="CSV Import & Export Center"
        description="Bulk import structured CSV records with validation feedback or export enterprise datasets."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Import / Export' }]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PermissionGuard permission={PERMISSIONS.IMPORT_DATA}>
          <Card>
            <CardHeader>
              <CardTitle>CSV Import Center</CardTitle>
              <CardDescription>
                Upload a `.csv` file for Employees, Departments, Projects, or Tasks.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                label="Import Target"
                value={target}
                onChange={(e) => {
                  setTarget(e.target.value as ImportTarget)
                  setResult(null)
                }}
                options={[
                  { label: 'Employees (/import/employees)', value: 'employees' },
                  { label: 'Departments (/import/departments)', value: 'departments' },
                  { label: 'Projects (/import/projects)', value: 'projects' },
                  { label: 'Tasks (/import/tasks)', value: 'tasks' },
                ]}
              />

              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                <p className="font-semibold text-slate-700">Expected CSV columns:</p>
                <p className="mt-1 font-mono text-[11px]">{CSV_HEADER_HINTS[target]}</p>
              </div>

              <FileUploader
                accept=".csv,text/csv"
                file={file}
                onFileSelect={(f) => {
                  setFile(f)
                  setResult(null)
                }}
                progress={progress}
                label="Drop your CSV file here or browse"
                hint="Accepted format: .csv (max 20 MB, UTF-8)"
              />

              <Button
                disabled={!file}
                isLoading={importMutation.isPending}
                onClick={() => importMutation.mutate()}
                className="w-full"
              >
                <UploadCloud className="h-4 w-4" />
                Run CSV Import
              </Button>

              {result && (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>Total Rows: {result.totalRows ?? 0}</Badge>
                    <Badge variant="success">Created: {result.created ?? 0}</Badge>
                    <Badge variant="warning">Skipped: {result.skipped ?? 0}</Badge>
                    <Badge variant={(result.failed ?? 0) > 0 ? 'danger' : 'default'}>
                      Failed: {result.failed ?? 0}
                    </Badge>
                  </div>

                  {result.errors && result.errors.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-red-700">Row Errors</p>
                      <ul className="max-h-40 space-y-1 overflow-y-auto text-xs text-red-600">
                        {result.errors.map((e, i) => (
                          <li key={i}>
                            {e.row ? `Row ${e.row}: ` : ''}
                            {e.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </PermissionGuard>

        <PermissionGuard permission={PERMISSIONS.EXPORT_DATA}>
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>CSV Export Center</CardTitle>
              <CardDescription>Download live organization datasets as CSV files.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {(
                [
                  { id: 'employees', label: 'Export Employees CSV' },
                  { id: 'departments', label: 'Export Departments CSV' },
                  { id: 'projects', label: 'Export Projects CSV' },
                  { id: 'tasks', label: 'Export Tasks CSV' },
                  { id: 'attendance', label: 'Export Attendance CSV' },
                ] as Array<{ id: ExportTarget; label: string }>
              ).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3"
                >
                  <span className="text-sm font-medium text-slate-800">{item.label}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={exportingTarget === item.id}
                    onClick={() => handleExport(item.id)}
                  >
                    <Download className="h-4 w-4" />
                    Download
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </PermissionGuard>
      </div>
    </div>
  )
}
