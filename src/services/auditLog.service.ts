import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { AuditLog } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

export const auditLogService = {
  async getAuditLogs(params?: ListQueryParams): Promise<PaginatedResult<AuditLog>> {
    const res = await api.get('/audit-logs', { params: cleanParams(params) })
    return unwrapPaginated<AuditLog>(res.data, params?.page, params?.limit)
  },

  async getAuditLogById(id: string): Promise<AuditLog> {
    const res = await api.get(`/audit-logs/${id}`)
    return unwrapData<AuditLog>(res.data)
  },

  async getUserAuditLogs(
    userId: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<AuditLog>> {
    const res = await api.get(`/users/${userId}/audit-logs`, {
      params: cleanParams(params),
    })
    return unwrapPaginated<AuditLog>(res.data, params?.page, params?.limit)
  },
}
