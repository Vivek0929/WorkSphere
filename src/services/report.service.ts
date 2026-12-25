import { api } from './api'
import type { ListQueryParams } from '@/types/common'
import type { ReportResult } from '@/types/models'
import { cleanParams, unwrapData } from '@/utils/apiResponse'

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
}
