import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { Department, DepartmentStatistics, Project, User } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

export interface DepartmentPayload {
  name: string
  code: string
  description?: string
  manager?: string | null
  parentDepartment?: string | null
  status?: string
  location?: string
  budget?: number
}

export const departmentService = {
  async getDepartments(params?: ListQueryParams): Promise<PaginatedResult<Department>> {
    const res = await api.get('/departments', { params: cleanParams(params) })
    return unwrapPaginated<Department>(res.data, params?.page, params?.limit)
  },

  async getDepartmentById(id: string): Promise<Department> {
    const res = await api.get(`/departments/${id}`)
    return unwrapData<Department>(res.data)
  },

  async createDepartment(data: DepartmentPayload): Promise<Department> {
    const res = await api.post('/departments', data)
    return unwrapData<Department>(res.data)
  },

  async updateDepartment(id: string, data: Partial<DepartmentPayload>): Promise<Department> {
    const res = await api.patch(`/departments/${id}`, data)
    return unwrapData<Department>(res.data)
  },

  async deleteDepartment(id: string): Promise<void> {
    await api.delete(`/departments/${id}`)
  },

  async assignManager(id: string, data: { manager: string | null }): Promise<Department> {
    const res = await api.patch(`/departments/${id}/manager`, data)
    return unwrapData<Department>(res.data)
  },

  async getDepartmentEmployees(
    id: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<User>> {
    const res = await api.get(`/departments/${id}/employees`, { params: cleanParams(params) })
    return unwrapPaginated<User>(res.data, params?.page, params?.limit)
  },

  async getDepartmentProjects(
    id: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<Project>> {
    const res = await api.get(`/departments/${id}/projects`, { params: cleanParams(params) })
    return unwrapPaginated<Project>(res.data, params?.page, params?.limit)
  },

  async getDepartmentStatistics(id: string): Promise<DepartmentStatistics> {
    const res = await api.get(`/departments/${id}/statistics`)
    return unwrapData<DepartmentStatistics>(res.data)
  },
}
