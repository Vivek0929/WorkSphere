export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedResult<T> {
  items: T[]
  pagination: PaginationMeta
}

export interface ListQueryParams {
  page?: number
  limit?: number
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  status?: string
  priority?: string
  role?: string
  departmentId?: string
  projectId?: string
  organizationId?: string
  userId?: string
  fileType?: string
  startDate?: string
  endDate?: string
  unreadOnly?: boolean
  [key: string]: string | number | boolean | undefined
}

export interface ApiFieldError {
  field?: string
  message: string
}

export interface ApiError {
  status: number
  message: string
  code?: string
  errors?: ApiFieldError[]
}

export interface SelectOption {
  label: string
  value: string
}
