import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { eachDayOfInterval, endOfMonth, format, startOfMonth } from 'date-fns'
import { AlertTriangle, CalendarCheck2, Clock, Edit3 } from 'lucide-react'
import { attendanceService } from '@/services/attendance.service'
import { userService } from '@/services/user.service'
import { PERMISSIONS } from '@/constants/permissions'
import { ATTENDANCE_STATUSES, ATTENDANCE_STATUS_LABELS } from '@/constants/roles'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { DateRangePicker } from '@/components/common/DateRangePicker'
import { FilterDropdown } from '@/components/common/FilterDropdown'
import { DataTable, type ColumnDef } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { FormDialog } from '@/components/common/ConfirmDialog'
import { PermissionGuard } from '@/components/guards/PermissionGuard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Tabs } from '@/components/ui/Tabs'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Input'
import { ErrorState, LoadingSpinner } from '@/components/common/StateFeedback'
import type { AttendanceRecord } from '@/types/models'
import { formatDate, formatDateTime, formatDurationHours } from '@/utils/format'
import { normalizeApiError } from '@/utils/apiError'
import { findPreviousOpenRecord, getRecordDateKey, isOpenRecord } from '@/utils/attendance'

export function AttendancePage() {
  const { hasPermission } = useAuth()
  const toast = useToast()
  const queryClient = useQueryClient()

  const canReadAll = hasPermission(PERMISSIONS.ATTENDANCE_READ)
  const canReports = hasPermission(PERMISSIONS.ATTENDANCE_REPORT)
  const canCheckIn = hasPermission(PERMISSIONS.ATTENDANCE_CHECKIN)
  const canReadUsers = hasPermission(PERMISSIONS.USER_READ)

  const [activeTab, setActiveTab] = useState<'my' | 'all' | 'calendar' | 'reports'>('my')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(15)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [selectedUserId, setSelectedUserId] = useState('')
  const [today] = useState(() => new Date())
  const [reportDate, setReportDate] = useState(() => format(new Date(), 'yyyy-MM-dd'))
  const [reportMonth, setReportMonth] = useState(() => format(new Date(), 'yyyy-MM'))

  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null)
  const [editStatus, setEditStatus] = useState('present')
  const [editNotes, setEditNotes] = useState('')

  const myQuery = useQuery({
    queryKey: ['attendance', 'me', { page, limit, startDate, endDate }],
    queryFn: () => attendanceService.getMyAttendance({ page, limit, startDate, endDate }),
  })

  const allQuery = useQuery({
    queryKey: ['attendance', 'all', { page, limit, startDate, endDate, selectedUserId }],
    queryFn: () => {
      if (selectedUserId) {
        return attendanceService.getEmployeeAttendance(selectedUserId, {
          page,
          limit,
          startDate,
          endDate,
        })
      }
      return attendanceService.getAttendance({ page, limit, startDate, endDate })
    },
    enabled: canReadAll && activeTab === 'all',
  })

  const dailyReportQuery = useQuery({
    queryKey: ['attendance', 'reports', 'daily', reportDate],
    queryFn: () => attendanceService.getDailyReport({ date: reportDate }),
    enabled: canReports && activeTab === 'reports',
  })

  const monthlyReportQuery = useQuery({
    queryKey: ['attendance', 'reports', 'monthly', reportMonth],
    queryFn: () => attendanceService.getMonthlyReport({ month: reportMonth }),
    enabled: canReports && activeTab === 'reports',
  })

  const todayQuery = useQuery({
    queryKey: ['attendance', 'today'],
    queryFn: () => attendanceService.getTodayAttendance(),
    enabled: canCheckIn,
    retry: false,
  })

  const usersQuery = useQuery({
    queryKey: ['users', 'options'],
    queryFn: () => userService.getUsers({ limit: 100 }),
    enabled: canReadAll && canReadUsers,
    retry: false,
  })

  const checkInMutation = useMutation({
    mutationFn: () => attendanceService.checkIn(),
    onSuccess: () => {
      toast.success('Checked in successfully')
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
      queryClient.invalidateQueries({ queryKey: ['attendance', 'today'] })
    },
    onError: (err) => toast.error('Check-in failed', normalizeApiError(err).message),
  })

  const checkOutMutation = useMutation({
    mutationFn: () => attendanceService.checkOut(),
    onSuccess: () => {
      toast.success('Checked out successfully')
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
      queryClient.invalidateQueries({ queryKey: ['attendance', 'today'] })
    },
    onError: (err) => toast.error('Check-out failed', normalizeApiError(err).message),
  })

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!editingRecord) throw new Error('No record selected')
      return attendanceService.updateAttendance(editingRecord.id, {
        status: editStatus,
        notes: editNotes,
        isRegularized: true,
      })
    },
    onSuccess: () => {
      toast.success('Attendance updated')
      queryClient.invalidateQueries({ queryKey: ['attendance'] })
      setEditingRecord(null)
    },
    onError: (err) => toast.error('Update failed', normalizeApiError(err).message),
  })

  const myRecords = myQuery.data?.items ?? []
  const latestRecord = myRecords[0]
  const todayRecord = todayQuery.data ?? null
  const isCheckedIn = isOpenRecord(todayRecord)
  const previousOpenRecord = findPreviousOpenRecord(myRecords)

  const columns: ColumnDef<AttendanceRecord>[] = [
    ...(activeTab === 'all'
      ? [
          {
            key: 'employee',
            header: 'Employee',
            render: (r: AttendanceRecord) => (
              <span className="font-medium text-slate-900">{r.user?.name || 'Employee'}</span>
            ),
          },
        ]
      : []),
    {
      key: 'date',
      header: 'Date',
      render: (r) => <span className="text-sm">{formatDate(r.date || r.checkIn)}</span>,
    },
    {
      key: 'checkIn',
      header: 'Check In',
      render: (r) => <span className="text-xs text-slate-600">{formatDateTime(r.checkIn)}</span>,
    },
    {
      key: 'checkOut',
      header: 'Check Out',
      render: (r) => <span className="text-xs text-slate-600">{formatDateTime(r.checkOut)}</span>,
    },
    {
      key: 'hours',
      header: 'Working Hours',
      render: (r) => (
        <span className="text-xs font-medium text-slate-700">
          {formatDurationHours(undefined, r.workedMinutes)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status || 'present'} />,
    },
    ...(hasPermission(PERMISSIONS.ATTENDANCE_UPDATE)
      ? [
          {
            key: 'actions',
            header: 'Actions',
            className: 'text-right',
            render: (r: AttendanceRecord) => (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setEditingRecord(r)
                  setEditStatus(r.status || 'present')
                  setEditNotes(r.notes || '')
                }}
              >
                <Edit3 className="h-4 w-4" />
              </Button>
            ),
          },
        ]
      : []),
  ]

  const calendarDays = eachDayOfInterval({
    start: startOfMonth(today),
    end: endOfMonth(today),
  })

  const dailySummary = dailyReportQuery.data?.summary
  const monthlySummary = monthlyReportQuery.data?.summary

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description="Track check-ins, working hours, attendance history, and daily/monthly reports."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Attendance' }]}
        actions={
          <PermissionGuard permission={PERMISSIONS.ATTENDANCE_CHECKIN}>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                disabled={isCheckedIn || todayQuery.isLoading || checkInMutation.isPending || checkOutMutation.isPending}
                isLoading={checkInMutation.isPending}
                onClick={() => checkInMutation.mutate()}
              >
                <Clock className="h-4 w-4 text-emerald-600" />
                Check In
              </Button>
              <Button
                disabled={!isCheckedIn || checkOutMutation.isPending || checkInMutation.isPending}
                isLoading={checkOutMutation.isPending}
                onClick={() => checkOutMutation.mutate()}
              >
                <CalendarCheck2 className="h-4 w-4" />
                Check Out
              </Button>
            </div>
          </PermissionGuard>
        }
      />

      {previousOpenRecord && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p>
            You didn&apos;t check out on {getRecordDateKey(previousOpenRecord) || 'a previous day'}. Ask HR
            to regularize it.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Current Status"
          value={isCheckedIn ? 'Checked In' : todayRecord?.status || 'Not Checked In'}
          subtitle={todayRecord?.checkIn ? `Since ${formatDateTime(todayRecord.checkIn)}` : undefined}
        />
        <StatCard
          title="Latest Working Hours"
          value={formatDurationHours(undefined, latestRecord?.workedMinutes)}
        />
        <StatCard
          title="Recorded Sessions"
          value={myQuery.data?.pagination.total ?? myRecords.length}
        />
      </div>

      <Tabs
        tabs={[
          { id: 'my', label: 'My Attendance' },
          ...(canReadAll ? [{ id: 'all', label: 'Employee Attendance' }] : []),
          { id: 'calendar', label: 'Attendance Calendar' },
          ...(canReports ? [{ id: 'reports', label: 'Daily & Monthly Reports' }] : []),
        ]}
        activeTab={activeTab}
        onChange={(id) => {
          setActiveTab(id as typeof activeTab)
          setPage(1)
        }}
      />

      {(activeTab === 'my' || activeTab === 'all') && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <DateRangePicker
              startDate={startDate}
              endDate={endDate}
              onChange={(r) => {
                setStartDate(r.startDate)
                setEndDate(r.endDate)
                setPage(1)
              }}
            />
            {activeTab === 'all' && canReadUsers && (
              <FilterDropdown
                label="Employee"
                value={selectedUserId}
                onChange={(v) => {
                  setSelectedUserId(v)
                  setPage(1)
                }}
                options={(usersQuery.data?.items ?? []).map((u) => ({
                  label: u.name,
                  value: u.id,
                }))}
              />
            )}
          </div>

          <DataTable
            data={(activeTab === 'my' ? myQuery.data?.items : allQuery.data?.items) ?? []}
            columns={columns}
            keyExtractor={(r) => r.id}
            isLoading={activeTab === 'my' ? myQuery.isLoading : allQuery.isLoading}
            error={activeTab === 'my' ? myQuery.error : allQuery.error}
            onRetry={() => (activeTab === 'my' ? myQuery.refetch() : allQuery.refetch())}
            pagination={activeTab === 'my' ? myQuery.data?.pagination : allQuery.data?.pagination}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        </div>
      )}

      {activeTab === 'calendar' && (
        <Card>
          <CardHeader>
            <CardTitle>{format(today, 'MMMM yyyy')} Attendance Calendar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-7">
              {calendarDays.map((day) => {
                const iso = format(day, 'yyyy-MM-dd')
                const record = myRecords.find(
                  (r) =>
                    r.dateKey === iso || (r.date || r.checkIn || '').startsWith(iso),
                )
                return (
                  <div
                    key={iso}
                    className="flex min-h-[76px] flex-col justify-between rounded-lg border border-slate-200 p-2.5"
                  >
                    <span className="text-xs font-semibold text-slate-700">
                      {format(day, 'd EEE')}
                    </span>
                    {record ? (
                      <StatusBadge status={record.status || 'present'} />
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'reports' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle>Daily Report</CardTitle>
              <input
                type="date"
                value={reportDate}
                onChange={(e) => setReportDate(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 px-2 text-xs"
              />
            </CardHeader>
            <CardContent>
              {dailyReportQuery.isLoading ? (
                <LoadingSpinner />
              ) : dailyReportQuery.error ? (
                <ErrorState
                  error={dailyReportQuery.error}
                  onRetry={() => dailyReportQuery.refetch()}
                />
              ) : (
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Present</p>
                    <p className="text-lg font-bold">{dailySummary?.present ?? 0}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Absent</p>
                    <p className="text-lg font-bold">{dailySummary?.absent ?? 0}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Late</p>
                    <p className="text-lg font-bold">{dailySummary?.late ?? 0}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Total Hours</p>
                    <p className="text-lg font-bold">{dailySummary?.totalWorkedHours ?? 0} hrs</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle>Monthly Report</CardTitle>
              <input
                type="month"
                value={reportMonth}
                onChange={(e) => setReportMonth(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 px-2 text-xs"
              />
            </CardHeader>
            <CardContent>
              {monthlyReportQuery.isLoading ? (
                <LoadingSpinner />
              ) : monthlyReportQuery.error ? (
                <ErrorState
                  error={monthlyReportQuery.error}
                  onRetry={() => monthlyReportQuery.refetch()}
                />
              ) : (
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Employees Tracked</p>
                    <p className="text-lg font-bold">{monthlySummary?.employees ?? 0}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Present Days</p>
                    <p className="text-lg font-bold">{monthlySummary?.presentDays ?? 0}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Late Arrivals</p>
                    <p className="text-lg font-bold">{monthlySummary?.lateDays ?? 0}</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Total Worked</p>
                    <p className="text-lg font-bold">{monthlySummary?.totalWorkedHours ?? 0} hrs</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <FormDialog
        open={Boolean(editingRecord)}
        onClose={() => setEditingRecord(null)}
        title="Regularize Attendance Record"
        size="sm"
      >
        <div className="space-y-4">
          <Select
            label="Status"
            value={editStatus}
            onChange={(e) => setEditStatus(e.target.value)}
            options={ATTENDANCE_STATUSES.map((s) => ({
              label: ATTENDANCE_STATUS_LABELS[s],
              value: s,
            }))}
          />
          <Input label="Notes" value={editNotes} onChange={(e) => setEditNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingRecord(null)}>
              Cancel
            </Button>
            <Button isLoading={updateMutation.isPending} onClick={() => updateMutation.mutate()}>
              Save
            </Button>
          </div>
        </div>
      </FormDialog>
    </div>
  )
}
