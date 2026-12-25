export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  unreadCount?: number
  overdueCount?: number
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
  department?: string
  project?: string
  assignee?: string
  manager?: string
  user?: string
  category?: string
  visibility?: string
  triggerType?: string
  organizationId?: string
  startDate?: string
  endDate?: string
  isRead?: boolean | string
  format?: 'json' | 'csv'
  level?: 'app' | 'error' | 'emails'
  lines?: number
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
