import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { ActivityLog, Task, TaskComment } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

export interface CreateTaskPayload {
  project: string
  title: string
  description?: string
  assignee?: string | null
  department?: string | null
  status?: string
  priority?: string
  startDate?: string | null
  dueDate?: string | null
  estimatedHours?: number
  loggedHours?: number
  tags?: string[]
  parentTask?: string | null
  position?: number
}

export type UpdateTaskPayload = Partial<Omit<CreateTaskPayload, 'project'>>

export const taskService = {
  async getTasks(params?: ListQueryParams): Promise<PaginatedResult<Task>> {
    const res = await api.get('/tasks', { params: cleanParams(params) })
    return unwrapPaginated<Task>(res.data, params?.page, params?.limit)
  },

  async getTaskById(id: string): Promise<Task> {
    const res = await api.get(`/tasks/${id}`)
    return unwrapData<Task>(res.data)
  },

  async createTask(data: CreateTaskPayload): Promise<Task> {
    const res = await api.post('/tasks', data)
    return unwrapData<Task>(res.data)
  },

  async updateTask(id: string, data: UpdateTaskPayload): Promise<Task> {
    const res = await api.patch(`/tasks/${id}`, data)
    return unwrapData<Task>(res.data)
  },

  async deleteTask(id: string): Promise<void> {
    await api.delete(`/tasks/${id}`)
  },

  async updateTaskStatus(id: string, data: { status: string }): Promise<Task> {
    const res = await api.patch(`/tasks/${id}/status`, data)
    return unwrapData<Task>(res.data)
  },

  async assignTask(id: string, data: { assignee: string | null }): Promise<Task> {
    const res = await api.patch(`/tasks/${id}/assign`, data)
    return unwrapData<Task>(res.data)
  },

  async updateTaskPriority(id: string, data: { priority: string }): Promise<Task> {
    const res = await api.patch(`/tasks/${id}/priority`, data)
    return unwrapData<Task>(res.data)
  },

  async getTaskComments(
    id: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<TaskComment>> {
    const res = await api.get(`/tasks/${id}/comments`, { params: cleanParams(params) })
    return unwrapPaginated<TaskComment>(res.data, params?.page, params?.limit)
  },

  async addTaskComment(id: string, data: { content: string }): Promise<TaskComment> {
    const res = await api.post(`/tasks/${id}/comments`, data)
    return unwrapData<TaskComment>(res.data)
  },

  async updateTaskComment(
    id: string,
    commentId: string,
    data: { content: string },
  ): Promise<TaskComment> {
    const res = await api.patch(`/tasks/${id}/comments/${commentId}`, data)
    return unwrapData<TaskComment>(res.data)
  },

  async deleteTaskComment(id: string, commentId: string): Promise<void> {
    await api.delete(`/tasks/${id}/comments/${commentId}`)
  },

  async getTaskActivity(
    id: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<ActivityLog>> {
    const res = await api.get(`/tasks/${id}/activity`, { params: cleanParams(params) })
    return unwrapPaginated<ActivityLog>(res.data, params?.page, params?.limit)
  },
}
