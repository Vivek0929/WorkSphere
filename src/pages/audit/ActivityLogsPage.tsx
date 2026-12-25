import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { activityLogService } from '@/services/activityLog.service'
import { useDebounce } from '@/hooks/useDebounce'
import { PageHeader } from '@/components/common/PageHeader'
import { SearchInput } from '@/components/common/SearchInput'
import { DateRangePicker } from '@/components/common/DateRangePicker'
import { Card, CardContent } from '@/components/ui/Card'
import { ActivityTimeline } from '@/components/common/ActivityTimeline'
import { Pagination } from '@/components/common/Pagination'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'

export function ActivityLogsPage() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const debouncedSearch = useDebounce(search)

  const query = useQuery({
    queryKey: ['activity-logs', { page, search: debouncedSearch, startDate, endDate }],
    queryFn: () =>
      activityLogService.getActivityLogs({
        page,
        limit: 20,
        search: debouncedSearch,
        startDate,
        endDate,
      }),
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Activity Logs"
        description="Read-only operational timeline across workspaces, projects, and tasks."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Activity Logs' }]}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v)
            setPage(1)
          }}
          placeholder="Search activity..."
        />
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

      {query.isLoading ? (
        <LoadingSpinner />
      ) : query.error ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <Card>
          <CardContent className="p-6">
            <ActivityTimeline items={query.data?.items ?? []} />
            {query.data?.pagination && (
              <div className="mt-6">
                <Pagination pagination={query.data.pagination} onPageChange={setPage} />
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
