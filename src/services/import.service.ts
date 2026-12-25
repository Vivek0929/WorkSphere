import { api } from './api'
import { env } from '@/config/env'
import type { ImportResult } from '@/types/models'
import { unwrapData } from '@/utils/apiResponse'

export type ImportTarget = 'employees' | 'departments' | 'projects' | 'tasks'

async function uploadCsv(
  target: ImportTarget,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<ImportResult> {
  const formData = new FormData()
  formData.append(env.uploadFieldName, file)
  const res = await api.post(`/import/${target}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded * 100) / event.total))
      }
    },
  })
  return unwrapData<ImportResult>(res.data)
}

export const importService = {
  importEmployees: (file: File, onProgress?: (p: number) => void) =>
    uploadCsv('employees', file, onProgress),
  importDepartments: (file: File, onProgress?: (p: number) => void) =>
    uploadCsv('departments', file, onProgress),
  importProjects: (file: File, onProgress?: (p: number) => void) =>
    uploadCsv('projects', file, onProgress),
  importTasks: (file: File, onProgress?: (p: number) => void) =>
    uploadCsv('tasks', file, onProgress),
}
