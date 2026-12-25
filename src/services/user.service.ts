import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { ActivityLog, Project, Task, User } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

export interface CreateUserPayload {
  firstName: string
  lastName: string
  email: string
  password: string
  role?: string
  department?: string | null
  manager?: string | null
  status?: string
  employeeId?: string
  designation?: string
  phone?: string
  dateOfJoining?: string
  dateOfBirth?: string
  gender?: string
}

export interface UpdateUserPayload {
  firstName?: string
  lastName?: string
  email?: string
  password?: string
  role?: string
  department?: string | null
  manager?: string | null
  status?: string
  employeeId?: string
  designation?: string
  phone?: string
  dateOfJoining?: string
  dateOfBirth?: string
  gender?: string
  address?: string
  preferences?: User['preferences']
}

export const userService = {
  async getUsers(params?: ListQueryParams): Promise<PaginatedResult<User>> {
    const res = await api.get('/users', { params: cleanParams(params) })
    return unwrapPaginated<User>(res.data, params?.page, params?.limit)
  },

  async getUserById(id: string): Promise<User> {
    const res = await api.get(`/users/${id}`)
    return unwrapData<User>(res.data)
  },

  async createUser(data: CreateUserPayload): Promise<User> {
    const res = await api.post('/users', data)
    return unwrapData<User>(res.data)
  },

  async updateUser(id: string, data: UpdateUserPayload): Promise<User> {
    const res = await api.patch(`/users/${id}`, data)
    return unwrapData<User>(res.data)
  },

  async deleteUser(id: string): Promise<void> {
    await api.delete(`/users/${id}`)
  },

  async updateUserRole(id: string, data: { role: string }): Promise<User> {
    const res = await api.patch(`/users/${id}/role`, data)
    return unwrapData<User>(res.data)
  },

  async updateUserStatus(id: string, data: { status: string }): Promise<User> {
    const res = await api.patch(`/users/${id}/status`, data)
    return unwrapData<User>(res.data)
  },

  async updateUserDepartment(id: string, data: { department: string | null }): Promise<User> {
    const res = await api.patch(`/users/${id}/department`, data)
    return unwrapData<User>(res.data)
  },

  async getUserProjects(id: string, params?: ListQueryParams): Promise<PaginatedResult<Project>> {
    const res = await api.get(`/users/${id}/projects`, { params: cleanParams(params) })
    return unwrapPaginated<Project>(res.data, params?.page, params?.limit)
  },

  async getUserTasks(id: string, params?: ListQueryParams): Promise<PaginatedResult<Task>> {
    const res = await api.get(`/users/${id}/tasks`, { params: cleanParams(params) })
    return unwrapPaginated<Task>(res.data, params?.page, params?.limit)
  },

  async getUserActivity(
    id: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<ActivityLog>> {
    const res = await api.get(`/users/${id}/activity`, { params: cleanParams(params) })
    return unwrapPaginated<ActivityLog>(res.data, params?.page, params?.limit)
  },
}
