import type { PaginatedResult, PaginationMeta } from '@/types/common'

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function getEntityId(item: { id?: string; _id?: string } | null | undefined): string {
  if (!item) return ''
  return item.id || item._id || ''
}

export function normalizeEntity<T extends { id?: string; _id?: string }>(item: T): T & { id: string } {
  return {
    ...item,
    id: item.id || item._id || '',
  }
}

export function unwrapData<T>(payload: unknown): T {
  if (isRecord(payload) && 'data' in payload && payload.data !== undefined) {
    const inner = payload.data
    if (Array.isArray(inner)) {
      return inner.map((row) =>
        isRecord(row) && ('_id' in row || 'id' in row)
          ? normalizeEntity(row as { id?: string; _id?: string })
          : row,
      ) as unknown as T
    }
    if (isRecord(inner) && ('_id' in inner || 'id' in inner)) {
      return normalizeEntity(inner as { id?: string; _id?: string }) as unknown as T
    }
    return inner as T
  }
  if (Array.isArray(payload)) {
    return payload.map((row) =>
      isRecord(row) && ('_id' in row || 'id' in row)
        ? normalizeEntity(row as { id?: string; _id?: string })
        : row,
    ) as unknown as T
  }
  if (isRecord(payload) && ('_id' in payload || 'id' in payload)) {
    return normalizeEntity(payload as { id?: string; _id?: string }) as unknown as T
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
      isRecord(item) ? (normalizeEntity(item as { id?: string; _id?: string }) as unknown as T) : (item as T),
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
    (Array.isArray(root.users) ? root.users : undefined) ??
    (Array.isArray(root.organizations) ? root.organizations : undefined) ??
    (Array.isArray(root.departments) ? root.departments : undefined) ??
    (Array.isArray(root.projects) ? root.projects : undefined) ??
    (Array.isArray(root.tasks) ? root.tasks : undefined) ??
    (Array.isArray(root.documents) ? root.documents : undefined) ??
    (Array.isArray(root.attendance) ? root.attendance : undefined) ??
    (Array.isArray(root.notifications) ? root.notifications : undefined) ??
    (Array.isArray(root.workflows) ? root.workflows : undefined) ??
    (Array.isArray(root.executions) ? root.executions : undefined) ??
    (Array.isArray(root.logs) ? root.logs : undefined) ??
    []

  const items = rawItems.map((item) =>
    isRecord(item) ? (normalizeEntity(item as { id?: string; _id?: string }) as unknown as T) : (item as T),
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

  return {
    items,
    pagination: { page, limit, total, totalPages },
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
