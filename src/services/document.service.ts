import { api } from './api'
import { env } from '@/config/env'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { DocumentItem } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'
import { extractFilenameFromDisposition, triggerBlobDownload } from '@/utils/download'

export const documentService = {
  async getDocuments(params?: ListQueryParams): Promise<PaginatedResult<DocumentItem>> {
    const res = await api.get('/documents', { params: cleanParams(params) })
    return unwrapPaginated<DocumentItem>(res.data, params?.page, params?.limit)
  },

  async getProjectDocuments(
    projectId: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<DocumentItem>> {
    const res = await api.get(`/projects/${projectId}/documents`, {
      params: cleanParams(params),
    })
    return unwrapPaginated<DocumentItem>(res.data, params?.page, params?.limit)
  },

  async getDocumentById(id: string): Promise<DocumentItem> {
    const res = await api.get(`/documents/${id}`)
    return unwrapData<DocumentItem>(res.data)
  },

  async uploadDocument(
    payload: {
      file: File
      title?: string
      description?: string
      category?: string
      visibility?: string
      project?: string
      task?: string
    },
    onProgress?: (percent: number) => void,
  ): Promise<DocumentItem> {
    const formData = new FormData()
    formData.append(env.uploadFieldName, payload.file)
    if (payload.title) formData.append('title', payload.title)
    if (payload.description) formData.append('description', payload.description)
    if (payload.category) formData.append('category', payload.category)
    if (payload.visibility) formData.append('visibility', payload.visibility)
    if (payload.project) formData.append('project', payload.project)
    if (payload.task) formData.append('task', payload.task)

    const res = await api.post('/documents/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded * 100) / event.total))
        }
      },
    })
    return unwrapData<DocumentItem>(res.data)
  },

  async updateDocument(
    id: string,
    data: {
      title?: string
      description?: string
      category?: string
      visibility?: string
      status?: string
      project?: string | null
    },
  ): Promise<DocumentItem> {
    const res = await api.patch(`/documents/${id}`, data)
    return unwrapData<DocumentItem>(res.data)
  },

  async deleteDocument(id: string): Promise<void> {
    await api.delete(`/documents/${id}`)
  },

  async downloadDocument(id: string, fallbackName = 'document'): Promise<void> {
    const res = await api.get(`/documents/${id}/download`, {
      responseType: 'blob',
    })
    const filename = extractFilenameFromDisposition(
      res.headers['content-disposition'],
      fallbackName,
    )
    triggerBlobDownload(res.data as Blob, filename)
  },

  async fetchPreviewBlobUrl(id: string): Promise<string> {
    const res = await api.get(`/documents/${id}/download`, {
      responseType: 'blob',
    })
    return URL.createObjectURL(res.data as Blob)
  },
}
