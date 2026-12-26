import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { auditLogService } from '@/services/auditLog.service'
import { userService } from '@/services/user.service'
import { useDebounce } from '@/hooks/useDebounce'
import { useAuth } from '@/context/AuthContext'
import { PERMISSIONS } from '@/constants/permissions'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput } from '@/components/common/SearchInput'
import { DateRangePicker } from '@/components/common/DateRangePicker'
import { FilterDropdown } from '@/components/common/FilterDropdown'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { Badge } from '@/components/ui/Badge'
import type { AuditLog } from '@/types/models'
import { formatDateTime } from '@/utils/format'

export function AuditLogsPage() {
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const canReadUsers = hasPermission(PERMISSIONS.USER_READ)
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState('')
  const [userId, setUserId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const debouncedSearch = useDebounce(search)

  const query = useQuery({
    queryKey: ['audit-logs', { page, limit, search: debouncedSearch, userId, startDate, endDate }],
    queryFn: () => {
      if (userId) {
        return auditLogService.getUserAuditLogs(userId, {
          page,
          limit,
          startDate,
          endDate,
        })
      }
      return auditLogService.getAuditLogs({
        page,
        limit,
        search: debouncedSearch,
        startDate,
        endDate,
      })
    },
  })

  const usersQuery = useQuery({
    queryKey: ['users', 'options'],
    queryFn: () => userService.getUsers({ limit: 100 }),
    enabled: canReadUsers,
    retry: false,
  })

  const columns: ColumnDef<AuditLog>[] = [
    {
      key: 'actor',
      header: 'User',
      render: (log) => (
        <div>
          <p className="font-medium text-slate-900">
            {log.user?.name || log.userEmail || 'System'}
          </p>
          <p className="text-xs text-slate-500">{log.user?.email || log.userEmail || ''}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (log) => (
        <div className="flex items-center gap-1.5">
          <Badge variant={log.success === false ? 'danger' : 'primary'}>{log.action}</Badge>
        </div>
      ),
    },
    {
      key: 'resource',
      header: 'Resource / Details',
      render: (log) => (
        <div>
          <span className="text-xs font-medium text-slate-700">
            {log.resource || '—'} {log.resourceId ? `#${log.resourceId}` : ''}
          </span>
          {log.message && <p className="text-xs text-slate-500 truncate max-w-xs">{log.message}</p>}
        </div>
      ),
    },
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (log) => (
        <Link
          to={`/audit-logs/${log.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-xs text-indigo-600 hover:underline"
        >
          {formatDateTime(log.createdAt)}
        </Link>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Read-only compliance trail of security and resource mutations."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Audit Logs' }]}
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
          placeholder="Search action, email, message..."
        />
        <div className="flex flex-wrap items-center gap-3">
          {canReadUsers && (
            <FilterDropdown
              label="User"
              value={userId}
              onChange={(v) => {
                setUserId(v)
                setPage(1)
              }}
              options={(usersQuery.data?.items ?? []).map((u) => ({
                label: u.name,
                value: u.id,
              }))}
            />
          )}
          <DateRangePicker
            startDate={startDate}
            endDate={endDate}
            onChange={(r) => {
              setStartDate(r.startDate)
              setEndDate(r.endDate)
              setPage(1)
            }}
          />
        </div>
      </div>

      <DataTable
        data={query.data?.items ?? []}
        columns={columns}
        keyExtractor={(l) => l.id}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        pagination={query.data?.pagination}
        onPageChange={setPage}
        onLimitChange={(l) => {
          setLimit(l)
          setPage(1)
        }}
        onRowClick={(log) => navigate(`/audit-logs/${log.id}`)}
      />
    </div>
  )
}
