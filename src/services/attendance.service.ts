import { api } from './api'
import type { ListQueryParams, PaginatedResult } from '@/types/common'
import type { AttendanceRecord, AttendanceReportSummary } from '@/types/models'
import { cleanParams, unwrapData, unwrapPaginated } from '@/utils/apiResponse'

export const attendanceService = {
  async checkIn(data?: { notes?: string }): Promise<AttendanceRecord> {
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
    departmentId?: string
  }): Promise<AttendanceReportSummary> {
    const res = await api.get('/attendance/reports/daily', {
      params: cleanParams(params),
    })
    return unwrapData<AttendanceReportSummary>(res.data)
  },

  async getMonthlyReport(params?: {
    month?: string
    year?: string
    departmentId?: string
  }): Promise<AttendanceReportSummary> {
    const res = await api.get('/attendance/reports/monthly', {
      params: cleanParams(params),
    })
    return unwrapData<AttendanceReportSummary>(res.data)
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
