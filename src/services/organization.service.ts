import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { Organization, OrganizationSettings } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

function unwrapSettings(payload: unknown): OrganizationSettings {
  const data = unwrapData<{ settings?: OrganizationSettings } & OrganizationSettings>(payload)
  if (data && typeof data === 'object' && 'settings' in data && data.settings) {
    return {
      organizationId: data.organizationId,
      ...data.settings,
    }
  }
  return data
}

export const organizationService = {
  async getOrganizations(params?: ListQueryParams): Promise<PaginatedResult<Organization>> {
    const res = await api.get('/organizations', { params: cleanParams(params) })
    return unwrapPaginated<Organization>(res.data, params?.page, params?.limit)
  },

  async getOrganizationById(id: string): Promise<Organization> {
    const res = await api.get(`/organizations/${id}`)
    return unwrapData<Organization>(res.data)
  },

  async createOrganization(data: Partial<Organization>): Promise<Organization> {
    const res = await api.post('/organizations', data)
    return unwrapData<Organization>(res.data)
  },

  async updateOrganization(id: string, data: Partial<Organization>): Promise<Organization> {
    const res = await api.patch(`/organizations/${id}`, data)
    return unwrapData<Organization>(res.data)
  },

  async deleteOrganization(id: string): Promise<void> {
    await api.delete(`/organizations/${id}`)
  },

  async getOrganizationSettings(id: string): Promise<OrganizationSettings> {
    const res = await api.get(`/organizations/${id}/settings`)
    return unwrapSettings(res.data)
  },

  async updateOrganizationSettings(
    id: string,
    data: Partial<OrganizationSettings>,
  ): Promise<OrganizationSettings> {
    const res = await api.patch(`/organizations/${id}/settings`, data)
    return unwrapSettings(res.data)
  },
}
