import type { PaginatedResult, PaginationMeta } from '@/types/common'

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function getEntityId(item: { id?: string; _id?: string } | null | undefined): string {
  if (!item) return ''
  return item.id || item._id || ''
}

function normalizeNestedValue(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val.map((item) => (isRecord(item) ? normalizeEntityObject(item) : item))
  }
  if (isRecord(val)) {
    return normalizeEntityObject(val)
  }
  return val
}

function normalizeEntityObject<T extends UnknownRecord>(item: T): T {
  const out: UnknownRecord = { ...item }

  if (typeof out._id === 'string' && !out.id) {
    out.id = out._id
  }

  if (
    !out.name &&
    (typeof out.firstName === 'string' || typeof out.lastName === 'string')
  ) {
    const full =
      (typeof out.fullName === 'string' && out.fullName) ||
      `${out.firstName ?? ''} ${out.lastName ?? ''}`.trim()
    if (full) out.name = full
  }

  if (typeof out.avatarUrl === 'string' && out.avatarUrl && !out.avatar) {
    out.avatar = out.avatarUrl
  }

  if (typeof out.designation === 'string' && out.designation && !out.jobTitle) {
    out.jobTitle = out.designation
  }

  const nestedKeys = [
    'user',
    'manager',
    'assignee',
    'reporter',
    'author',
    'uploadedBy',
    'createdBy',
    'updatedBy',
    'triggeredBy',
    'sender',
    'recipient',
    'department',
    'organization',
    'project',
    'task',
    'workflow',
    'parentDepartment',
  ]
  for (const key of nestedKeys) {
    if (out[key] !== undefined && out[key] !== null) {
      out[key] = normalizeNestedValue(out[key])
    }
  }

  if (Array.isArray(out.members)) {
    out.members = normalizeNestedValue(out.members)
  }

  return out as T
}

export function normalizeEntity<T extends { id?: string; _id?: string }>(
  item: T,
): T & { id: string } {
  const normalized = normalizeEntityObject(item as unknown as UnknownRecord)
  return {
    ...(normalized as T),
    id: (normalized.id as string) || (normalized._id as string) || '',
  }
}

export function unwrapData<T>(payload: unknown): T {
  if (isRecord(payload) && 'data' in payload && payload.data !== undefined) {
    const inner = payload.data
    if (Array.isArray(inner)) {
      return inner.map((row) =>
        isRecord(row) ? normalizeEntityObject(row) : row,
      ) as unknown as T
    }
    if (isRecord(inner)) {
      return normalizeEntityObject(inner) as unknown as T
    }
    return inner as T
  }
  if (Array.isArray(payload)) {
    return payload.map((row) =>
      isRecord(row) ? normalizeEntityObject(row) : row,
    ) as unknown as T
  }
  if (isRecord(payload)) {
    return normalizeEntityObject(payload) as unknown as T
  }
  return payload as T
}

export function unwrapPaginated<T>(
  payload: unknown,
  fallbackPage = 1,
  fallbackLimit = 10,
): PaginatedResult<T> {
  const defaultMeta: PaginationMeta = {
    page: fallbackPage,
    limit: fallbackLimit,
    total: 0,
    totalPages: 1,
  }

  if (Array.isArray(payload)) {
    const items = payload.map((item) =>
      isRecord(item) ? (normalizeEntityObject(item) as unknown as T) : (item as T),
    )
    return {
      items,
      pagination: {
        page: 1,
        limit: items.length || fallbackLimit,
        total: items.length,
        totalPages: 1,
      },
    }
  }

  if (!isRecord(payload)) {
    return { items: [], pagination: defaultMeta }
  }

  const root = isRecord(payload.data) && !Array.isArray(payload.data) ? payload.data : payload

  const rawItems =
    (Array.isArray(payload.data) ? payload.data : undefined) ??
    (Array.isArray(root.items) ? root.items : undefined) ??
    (Array.isArray(root.results) ? root.results : undefined) ??
    (Array.isArray(root.records) ? root.records : undefined) ??
    (Array.isArray(root.docs) ? root.docs : undefined) ??
    (Array.isArray(root.members) ? root.members : undefined) ??
    (Array.isArray(root.entries) ? root.entries : undefined) ??
    []

  const items = rawItems.map((item) =>
    isRecord(item) ? (normalizeEntityObject(item) as unknown as T) : (item as T),
  )

  const rawMeta = (isRecord(payload.meta)
    ? payload.meta
    : isRecord(payload.pagination)
      ? payload.pagination
      : isRecord(root.meta)
        ? root.meta
        : isRecord(root.pagination)
          ? root.pagination
          : root) as UnknownRecord

  const page = Number(rawMeta.page ?? fallbackPage) || fallbackPage
  const limit = Number(rawMeta.limit ?? rawMeta.perPage ?? fallbackLimit) || fallbackLimit
  const total = Number(rawMeta.total ?? rawMeta.totalDocs ?? rawMeta.count ?? items.length)
  const totalPages =
    Number(rawMeta.totalPages ?? rawMeta.pages) || Math.max(1, Math.ceil(total / limit))

  const pagination: PaginationMeta = { page, limit, total, totalPages }
  if (typeof rawMeta.unreadCount === 'number') {
    pagination.unreadCount = rawMeta.unreadCount
  }
  if (typeof rawMeta.overdueCount === 'number') {
    pagination.overdueCount = rawMeta.overdueCount
  }

  return {
    items,
    pagination,
  }
}

export function cleanParams(params?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!params) return undefined
  const cleaned: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleaned[key] = value
    }
  }
  return cleaned
}
