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
      toast.success('CSV import completed', res.message || 'Import summary ready.')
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
        <PermissionGuard permission={PERMISSIONS.IMPORT_EXECUTE}>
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

              <FileUploader
                accept=".csv,text/csv"
                file={file}
                onFileSelect={(f) => {
                  setFile(f)
                  setResult(null)
                }}
                progress={progress}
                label="Drop your CSV file here or browse"
                hint="Accepted format: .csv (UTF-8)"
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
                    <Badge variant="success">
                      Imported: {result.imported ?? result.created ?? 0}
                    </Badge>
                    {typeof result.failed === 'number' && (
                      <Badge variant={result.failed > 0 ? 'danger' : 'default'}>
                        Failed: {result.failed}
                      </Badge>
                    )}
                    {result.duplicates && (
                      <Badge variant="warning">Duplicates: {result.duplicates.length}</Badge>
                    )}
                  </div>

                  {result.errors && result.errors.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-red-700">Validation Errors</p>
                      <ul className="max-h-40 space-y-1 overflow-y-auto text-xs text-red-600">
                        {result.errors.map((e, i) => (
                          <li key={i}>
                            {e.row ? `Row ${e.row}: ` : ''}
                            {e.field ? `[${e.field}] ` : ''}
                            {e.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {result.duplicates && result.duplicates.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-amber-700">Duplicate Records</p>
                      <pre className="max-h-32 overflow-auto rounded bg-white p-2 text-[11px] text-slate-700">
                        {JSON.stringify(result.duplicates, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </PermissionGuard>

        <PermissionGuard permission={PERMISSIONS.EXPORT_EXECUTE}>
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
