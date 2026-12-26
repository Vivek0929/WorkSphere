import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { ActivityLog, Project, ProjectMember, Task } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

export interface ProjectPayload {
  name: string
  code: string
  description?: string
  manager?: string | null
  department?: string | null
  members?: string[]
  status?: string
  priority?: string
  startDate?: string | null
  endDate?: string | null
  budget?: number
  progress?: number
  tags?: string[]
  isArchived?: boolean
}

export const projectService = {
  async getProjects(params?: ListQueryParams): Promise<PaginatedResult<Project>> {
    const res = await api.get('/projects', { params: cleanParams(params) })
    return unwrapPaginated<Project>(res.data, params?.page, params?.limit)
  },

  async getProjectById(id: string): Promise<Project> {
    const res = await api.get(`/projects/${id}`)
    return unwrapData<Project>(res.data)
  },

  async createProject(data: ProjectPayload): Promise<Project> {
    const res = await api.post('/projects', data)
    return unwrapData<Project>(res.data)
  },

  async updateProject(id: string, data: Partial<ProjectPayload>): Promise<Project> {
    const res = await api.patch(`/projects/${id}`, data)
    return unwrapData<Project>(res.data)
  },

  async deleteProject(id: string): Promise<void> {
    await api.delete(`/projects/${id}`)
  },

  async updateProjectStatus(id: string, data: { status: string }): Promise<Project> {
    const res = await api.patch(`/projects/${id}/status`, data)
    return unwrapData<Project>(res.data)
  },

  async addProjectMember(
    id: string,
    data: { userId?: string; userIds?: string[] },
  ): Promise<Project> {
    const res = await api.post(`/projects/${id}/members`, data)
    return unwrapData<Project>(res.data)
  },

  async removeProjectMember(id: string, userId: string): Promise<void> {
    await api.delete(`/projects/${id}/members/${userId}`)
  },

  async getProjectMembers(
    id: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<ProjectMember>> {
    const res = await api.get(`/projects/${id}/members`, { params: cleanParams(params) })
    return unwrapPaginated<ProjectMember>(res.data, params?.page, params?.limit)
  },

  async getProjectTasks(id: string, params?: ListQueryParams): Promise<PaginatedResult<Task>> {
    const res = await api.get(`/projects/${id}/tasks`, { params: cleanParams(params) })
    return unwrapPaginated<Task>(res.data, params?.page, params?.limit)
  },

  async getProjectActivity(
    id: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<ActivityLog>> {
    const res = await api.get(`/projects/${id}/activity`, { params: cleanParams(params) })
    return unwrapPaginated<ActivityLog>(res.data, params?.page, params?.limit)
  },
}
