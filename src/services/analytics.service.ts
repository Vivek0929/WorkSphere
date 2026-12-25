import { api } from './api'
import type { ListQueryParams } from '@/types/common'
import type { AnalyticsSummary } from '@/types/models'
import { cleanParams, unwrapData } from '@/utils/apiResponse'

export const analyticsService = {
  async getDashboard(params?: ListQueryParams): Promise<AnalyticsSummary> {
    const res = await api.get('/analytics/dashboard', { params: cleanParams(params) })
    return unwrapData<AnalyticsSummary>(res.data)
  },
  async getEmployees(params?: ListQueryParams): Promise<AnalyticsSummary> {
    const res = await api.get('/analytics/employees', { params: cleanParams(params) })
    return unwrapData<AnalyticsSummary>(res.data)
  },
  async getDepartments(params?: ListQueryParams): Promise<AnalyticsSummary> {
    const res = await api.get('/analytics/departments', { params: cleanParams(params) })
    return unwrapData<AnalyticsSummary>(res.data)
  },
  async getProjects(params?: ListQueryParams): Promise<AnalyticsSummary> {
    const res = await api.get('/analytics/projects', { params: cleanParams(params) })
    return unwrapData<AnalyticsSummary>(res.data)
  },
  async getTasks(params?: ListQueryParams): Promise<AnalyticsSummary> {
    const res = await api.get('/analytics/tasks', { params: cleanParams(params) })
    return unwrapData<AnalyticsSummary>(res.data)
  },
  async getAttendance(params?: ListQueryParams): Promise<AnalyticsSummary> {
    const res = await api.get('/analytics/attendance', { params: cleanParams(params) })
    return unwrapData<AnalyticsSummary>(res.data)
  },
  async getWorkflows(params?: ListQueryParams): Promise<AnalyticsSummary> {
    const res = await api.get('/analytics/workflows', { params: cleanParams(params) })
    return unwrapData<AnalyticsSummary>(res.data)
  },
}
