import { api } from './api'
import type { ListQueryParams } from '@/types/common'
import type {
  DatabaseStatus,
  SystemHealth,
  SystemLogsResponse,
  SystemStatus,
} from '@/types/models'
import { cleanParams, unwrapData } from '@/utils/apiResponse'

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
  async getLogs(params?: ListQueryParams): Promise<SystemLogsResponse> {
    const res = await api.get('/system/logs', { params: cleanParams(params) })
    return unwrapData<SystemLogsResponse>(res.data)
  },
}
