import React from 'react'
import { Card } from '@/components/ui/Card'
import { Pagination } from '@/components/common/Pagination'
import { EmptyState, ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import type { PaginationMeta } from '@/types/common'
import { cn } from '@/utils/cn'

export interface ColumnDef<T> {
  key: string
  header: string
  className?: string
  render: (row: T) => React.ReactNode
}

interface DataTableProps<T> {
  data: T[]
  columns: ColumnDef<T>[]
  keyExtractor: (row: T, index: number) => string
  isLoading?: boolean
  error?: unknown
  onRetry?: () => void
  emptyTitle?: string
  emptyDescription?: string
  pagination?: PaginationMeta
  onPageChange?: (page: number) => void
  onLimitChange?: (limit: number) => void
  onRowClick?: (row: T) => void
  mobileCardRender?: (row: T) => React.ReactNode
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  isLoading,
  error,
  onRetry,
  emptyTitle,
  emptyDescription,
  pagination,
  onPageChange,
  onLimitChange,
  onRowClick,
  mobileCardRender,
}: DataTableProps<T>) {
  if (isLoading) {
    return (
      <Card>
        <LoadingSpinner />
      </Card>
    )
  }

  if (error) {
    return <ErrorState error={error} onRetry={onRetry} />
  }

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />
  }

  return (
    <Card className="overflow-hidden">
      {mobileCardRender && (
        <div className="divide-y divide-slate-100 md:hidden">
          {data.map((row, index) => (
            <div
              key={keyExtractor(row, index)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn('p-4', onRowClick && 'cursor-pointer hover:bg-slate-50')}
            >
              {mobileCardRender(row)}
            </div>
          ))}
        </div>
      )}

      <div className={cn('overflow-x-auto', mobileCardRender && 'hidden md:block')}>
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    'px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap',
                    col.className,
                  )}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {data.map((row, index) => (
              <tr
                key={keyExtractor(row, index)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'transition-colors hover:bg-slate-50/80',
                  onRowClick && 'cursor-pointer',
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn('px-4 py-3 text-slate-700 align-middle', col.className)}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && onPageChange && (
        <Pagination
          pagination={pagination}
          onPageChange={onPageChange}
          onLimitChange={onLimitChange}
        />
      )}
    </Card>
  )
}
