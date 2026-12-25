import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { NotificationItem } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

export const notificationService = {
  async createNotification(data: Partial<NotificationItem> & { userId?: string }) {
    const res = await api.post('/notifications', data)
    return unwrapData<NotificationItem>(res.data)
  },

  async getNotifications(
    params?: ListQueryParams,
  ): Promise<PaginatedResult<NotificationItem>> {
    const res = await api.get('/notifications', { params: cleanParams(params) })
    return unwrapPaginated<NotificationItem>(res.data, params?.page, params?.limit)
  },

  async getUnreadNotifications(
    params?: ListQueryParams,
  ): Promise<PaginatedResult<NotificationItem>> {
    const res = await api.get('/notifications/unread', { params: cleanParams(params) })
    return unwrapPaginated<NotificationItem>(res.data, params?.page, params?.limit)
  },

  async getNotificationById(id: string): Promise<NotificationItem> {
    const res = await api.get(`/notifications/${id}`)
    return unwrapData<NotificationItem>(res.data)
  },

  async markAsRead(id: string): Promise<NotificationItem> {
    const res = await api.patch(`/notifications/${id}/read`)
    return unwrapData<NotificationItem>(res.data)
  },

  async markAllAsRead(): Promise<{ message?: string }> {
    const res = await api.patch('/notifications/read-all')
    return unwrapData<{ message?: string }>(res.data)
  },

  async deleteNotification(id: string): Promise<void> {
    await api.delete(`/notifications/${id}`)
  },
}
