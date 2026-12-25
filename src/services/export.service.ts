import { api } from './api'
import type { ListQueryParams } from '@/types/common'
import { cleanParams } from '@/utils/apiResponse'
import { extractFilenameFromDisposition, triggerBlobDownload } from '@/utils/download'

export type ExportTarget =
  | 'employees'
  | 'departments'
  | 'projects'
  | 'tasks'
  | 'attendance'

async function downloadCsv(target: ExportTarget, params?: ListQueryParams): Promise<void> {
  const res = await api.get(`/export/${target}`, {
    params: cleanParams(params),
    responseType: 'blob',
  })
  const filename = extractFilenameFromDisposition(
    res.headers['content-disposition'],
    `worksphere-${target}.csv`,
  )
  triggerBlobDownload(res.data as Blob, filename)
}

export const exportService = {
  exportEmployees: (params?: ListQueryParams) => downloadCsv('employees', params),
  exportDepartments: (params?: ListQueryParams) => downloadCsv('departments', params),
  exportProjects: (params?: ListQueryParams) => downloadCsv('projects', params),
  exportTasks: (params?: ListQueryParams) => downloadCsv('tasks', params),
  exportAttendance: (params?: ListQueryParams) => downloadCsv('attendance', params),
}
