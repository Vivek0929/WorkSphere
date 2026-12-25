import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { DatabaseStatus, SystemHealth, SystemLogEntry, SystemStatus } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

export const systemService = {
  async getHealth(): Promise<SystemHealth> {
    const res = await api.get('/system/health')
    return unwrapData<SystemHealth>(res.data)
  },
  async getStatus(): Promise<SystemStatus> {
    const res = await api.get('/system/status')
    return unwrapData<SystemStatus>(res.data)
  },
  async getDatabaseStatus(): Promise<DatabaseStatus> {
    const res = await api.get('/system/database-status')
    return unwrapData<DatabaseStatus>(res.data)
  },
  async getLogs(params?: ListQueryParams): Promise<PaginatedResult<SystemLogEntry>> {
    const res = await api.get('/system/logs', { params: cleanParams(params) })
    return unwrapPaginated<SystemLogEntry>(res.data, params?.page, params?.limit)
  },
}
