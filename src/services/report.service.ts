import { api } from './api'
import type { ListQueryParams } from '@/types/common'
import type { ReportResult } from '@/types/models'
import { cleanParams, unwrapData } from '@/utils/apiResponse'
import { extractFilenameFromDisposition, triggerBlobDownload } from '@/utils/download'

export type ReportType =
  | 'employees'
  | 'departments'
  | 'projects'
  | 'tasks'
  | 'attendance'
  | 'workflows'

export const reportService = {
  async getEmployeeReports(params?: ListQueryParams): Promise<ReportResult> {
    const res = await api.get('/reports/employees', { params: cleanParams(params) })
    return unwrapData<ReportResult>(res.data)
  },
  async getDepartmentReports(params?: ListQueryParams): Promise<ReportResult> {
    const res = await api.get('/reports/departments', { params: cleanParams(params) })
    return unwrapData<ReportResult>(res.data)
  },
  async getProjectReports(params?: ListQueryParams): Promise<ReportResult> {
    const res = await api.get('/reports/projects', { params: cleanParams(params) })
    return unwrapData<ReportResult>(res.data)
  },
  async getTaskReports(params?: ListQueryParams): Promise<ReportResult> {
    const res = await api.get('/reports/tasks', { params: cleanParams(params) })
    return unwrapData<ReportResult>(res.data)
  },
  async getAttendanceReports(params?: ListQueryParams): Promise<ReportResult> {
    const res = await api.get('/reports/attendance', { params: cleanParams(params) })
    return unwrapData<ReportResult>(res.data)
  },
  async getWorkflowReports(params?: ListQueryParams): Promise<ReportResult> {
    const res = await api.get('/reports/workflows', { params: cleanParams(params) })
    return unwrapData<ReportResult>(res.data)
  },
  async downloadReportCsv(type: ReportType, params?: ListQueryParams): Promise<void> {
    const res = await api.get(`/reports/${type}`, {
      params: cleanParams({ ...params, format: 'csv' }),
      responseType: 'blob',
    })
    const filename = extractFilenameFromDisposition(
      res.headers['content-disposition'],
      `${type}-report.csv`,
    )
    triggerBlobDownload(res.data as Blob, filename)
  },
}
