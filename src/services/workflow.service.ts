import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { Workflow, WorkflowExecution } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

export const workflowService = {
  async getWorkflows(params?: ListQueryParams): Promise<PaginatedResult<Workflow>> {
    const res = await api.get('/workflows', { params: cleanParams(params) })
    return unwrapPaginated<Workflow>(res.data, params?.page, params?.limit)
  },

  async getWorkflowById(id: string): Promise<Workflow> {
    const res = await api.get(`/workflows/${id}`)
    return unwrapData<Workflow>(res.data)
  },

  async createWorkflow(data: Partial<Workflow>): Promise<Workflow> {
    const res = await api.post('/workflows', data)
    return unwrapData<Workflow>(res.data)
  },

  async updateWorkflow(id: string, data: Partial<Workflow>): Promise<Workflow> {
    const res = await api.patch(`/workflows/${id}`, data)
    return unwrapData<Workflow>(res.data)
  },

  async deleteWorkflow(id: string): Promise<void> {
    await api.delete(`/workflows/${id}`)
  },

  async activateWorkflow(id: string): Promise<Workflow> {
    const res = await api.post(`/workflows/${id}/activate`)
    return unwrapData<Workflow>(res.data)
  },

  async deactivateWorkflow(id: string): Promise<Workflow> {
    const res = await api.post(`/workflows/${id}/deactivate`)
    return unwrapData<Workflow>(res.data)
  },

  async executeWorkflow(
    id: string,
    payload?: Record<string, unknown>,
  ): Promise<WorkflowExecution> {
    const res = await api.post(`/workflows/${id}/execute`, payload ?? {})
    return unwrapData<WorkflowExecution>(res.data)
  },

  async getWorkflowExecutions(
    id: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<WorkflowExecution>> {
    const res = await api.get(`/workflows/${id}/executions`, {
      params: cleanParams(params),
    })
    return unwrapPaginated<WorkflowExecution>(res.data, params?.page, params?.limit)
  },

  async getExecutionDetails(
    id: string,
    executionId: string,
  ): Promise<WorkflowExecution> {
    const res = await api.get(`/workflows/${id}/executions/${executionId}`)
    return unwrapData<WorkflowExecution>(res.data)
  },
}
