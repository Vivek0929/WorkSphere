import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type {
  AttendanceDailyReport,
  AttendanceMonthlyReport,
  AttendanceRecord,
} from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'
import { getRecordDateKey, getTodayDateKey } from '@/utils/attendance'

export const attendanceService = {
  /**
   * Today's attendance for the current user.
   * Uses GET /attendance/today when the backend supports it.
   * Falls back to today's records from GET /attendance/me otherwise.
   */
  async getTodayAttendance(): Promise<AttendanceRecord | null> {
    try {
      const res = await api.get('/attendance/today')
      const data = unwrapData<AttendanceRecord | null>(res.data)
      if (data && (data.id || data._id || data.checkIn || data.dateKey)) {
        return data
      }
      if (data === null) return null
    } catch {
      // Endpoint not deployed yet: use the fallback below.
    }

    const todayKey = getTodayDateKey()
    try {
      const res = await api.get('/attendance/me', {
        params: { startDate: todayKey, endDate: todayKey, limit: 10 },
      })
      const result = unwrapPaginated<AttendanceRecord>(res.data, 1, 10)
      return result.items.find((r) => getRecordDateKey(r) === todayKey) ?? null
    } catch {
      return null
    }
  },

  async checkIn(data?: { location?: string; notes?: string }): Promise<AttendanceRecord> {
    const res = await api.post('/attendance/check-in', data ?? {})
    return unwrapData<AttendanceRecord>(res.data)
  },

  async checkOut(data?: { notes?: string }): Promise<AttendanceRecord> {
    const res = await api.post('/attendance/check-out', data ?? {})
    return unwrapData<AttendanceRecord>(res.data)
  },

  async getAttendance(params?: ListQueryParams): Promise<PaginatedResult<AttendanceRecord>> {
    const res = await api.get('/attendance', { params: cleanParams(params) })
    return unwrapPaginated<AttendanceRecord>(res.data, params?.page, params?.limit)
  },

  async getMyAttendance(params?: ListQueryParams): Promise<PaginatedResult<AttendanceRecord>> {
    const res = await api.get('/attendance/me', { params: cleanParams(params) })
    return unwrapPaginated<AttendanceRecord>(res.data, params?.page, params?.limit)
  },

  async getAttendanceById(id: string): Promise<AttendanceRecord> {
    const res = await api.get(`/attendance/${id}`)
    return unwrapData<AttendanceRecord>(res.data)
  },

  async updateAttendance(
    id: string,
    data: Partial<AttendanceRecord>,
  ): Promise<AttendanceRecord> {
    const res = await api.patch(`/attendance/${id}`, data)
    return unwrapData<AttendanceRecord>(res.data)
  },

  async getDailyReport(params?: {
    date?: string
    department?: string
  }): Promise<AttendanceDailyReport> {
    const res = await api.get('/attendance/reports/daily', {
      params: cleanParams(params),
    })
    return unwrapData<AttendanceDailyReport>(res.data)
  },

  async getMonthlyReport(params?: {
    month?: string
    year?: number | string
    user?: string
    department?: string
  }): Promise<AttendanceMonthlyReport> {
    const res = await api.get('/attendance/reports/monthly', {
      params: cleanParams(params),
    })
    return unwrapData<AttendanceMonthlyReport>(res.data)
  },

  async getEmployeeAttendance(
    userId: string,
    params?: ListQueryParams,
  ): Promise<PaginatedResult<AttendanceRecord>> {
    const res = await api.get(`/attendance/employee/${userId}`, {
      params: cleanParams(params),
    })
    return unwrapPaginated<AttendanceRecord>(res.data, params?.page, params?.limit)
  },
}
