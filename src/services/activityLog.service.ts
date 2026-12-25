import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { ActivityLog } from '@/types/models'
import { cleanParams, unwrapPaginated } from '@/utils/apiResponse'

export const activityLogService = {
  async getActivityLogs(params?: ListQueryParams): Promise<PaginatedResult<ActivityLog>> {
    const res = await api.get('/activity-logs', { params: cleanParams(params) })
    return unwrapPaginated<ActivityLog>(res.data, params?.page, params?.limit)
  },
}
