import { format } from 'date-fns'
import type { AttendanceRecord } from '@/types/models'

export function getTodayDateKey(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

/** Best-effort local date key for a record. */
export function getRecordDateKey(record: AttendanceRecord): string {
  if (record.dateKey) return record.dateKey.slice(0, 10)
  const source = record.date || record.checkIn
  if (!source) return ''
  const parsed = new Date(source)
  if (Number.isNaN(parsed.getTime())) return source.slice(0, 10)
  return format(parsed, 'yyyy-MM-dd')
}

export function isOpenRecord(record: AttendanceRecord | null | undefined): boolean {
  return Boolean(record?.checkIn && !record?.checkOut)
}

export function isTodayRecord(record: AttendanceRecord | null | undefined): boolean {
  if (!record) return false
  return getRecordDateKey(record) === getTodayDateKey()
}

export function findTodayRecord(records: AttendanceRecord[]): AttendanceRecord | null {
  return records.find((r) => isTodayRecord(r)) ?? null
}

/** An open (no check-out) record from a previous day. */
export function findPreviousOpenRecord(records: AttendanceRecord[]): AttendanceRecord | null {
  const todayKey = getTodayDateKey()
  return (
    records.find((r) => isOpenRecord(r) && getRecordDateKey(r) && getRecordDateKey(r) < todayKey) ??
    null
  )
}
