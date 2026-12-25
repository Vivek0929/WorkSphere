import type { ProjectStatus, TaskPriority, TaskStatus, UserRole } from '@/constants/roles'

export interface OrganizationRef {
  id: string
  _id?: string
  name: string
  slug?: string
}

export interface User {
  id: string
  _id?: string
  name: string
  firstName?: string
  lastName?: string
  email: string
  role: UserRole | string
  permissions?: string[]
  status?: 'active' | 'inactive' | 'suspended' | string
  isActive?: boolean
  isEmailVerified?: boolean
  avatar?: string
  phone?: string
  jobTitle?: string
  departmentId?: string
  department?: { id: string; name: string } | string
  organizationId?: string
  organization?: OrganizationRef
  organizations?: OrganizationRef[]
  createdAt?: string
  updatedAt?: string
}

export interface AuthTokens {
  accessToken?: string
  refreshToken?: string
  token?: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
  organizationName?: string
}

export interface Organization {
  id: string
  _id?: string
  name: string
  slug?: string
  description?: string
  email?: string
  phone?: string
  website?: string
  address?: string
  industry?: string
  status?: 'active' | 'inactive' | 'suspended' | string
  employeeCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface OrganizationSettings {
  organizationId?: string
  timezone?: string
  workingHoursStart?: string
  workingHoursEnd?: string
  workingDays?: string[]
  allowSelfRegistration?: boolean
  requireEmailVerification?: boolean
  attendanceGraceMinutes?: number
  notificationsEnabled?: boolean
  [key: string]: unknown
}

export interface Department {
  id: string
  _id?: string
  name: string
  code?: string
  description?: string
  organizationId?: string
  managerId?: string
  manager?: Pick<User, 'id' | 'name' | 'email' | 'avatar'>
  employeeCount?: number
  projectCount?: number
  status?: string
  createdAt?: string
  updatedAt?: string
}

export interface DepartmentStatistics {
  employeeCount?: number
  activeEmployees?: number
  projectCount?: number
  activeProjects?: number
  completedTasks?: number
  pendingTasks?: number
  attendanceRate?: number
  [key: string]: unknown
}

export interface ProjectMember {
  id?: string
  userId?: string
  user?: Pick<User, 'id' | 'name' | 'email' | 'role' | 'avatar'>
  name?: string
  email?: string
  role?: string
  joinedAt?: string
}

export interface Project {
  id: string
  _id?: string
  name: string
  code?: string
  description?: string
  status: ProjectStatus | string
  priority?: TaskPriority | string
  progress?: number
  startDate?: string
  endDate?: string
  organizationId?: string
  departmentId?: string
  department?: { id: string; name: string }
  managerId?: string
  manager?: Pick<User, 'id' | 'name' | 'email' | 'avatar'>
  members?: ProjectMember[]
  memberCount?: number
  taskCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface TaskComment {
  id: string
  _id?: string
  taskId?: string
  content: string
  authorId?: string
  author?: Pick<User, 'id' | 'name' | 'email' | 'avatar'>
  createdAt?: string
  updatedAt?: string
}

export interface Task {
  id: string
  _id?: string
  title: string
  description?: string
  status: TaskStatus | string
  priority: TaskPriority | string
  dueDate?: string
  projectId?: string
  project?: { id: string; name: string }
  assigneeId?: string
  assignee?: Pick<User, 'id' | 'name' | 'email' | 'avatar'>
  createdById?: string
  createdBy?: Pick<User, 'id' | 'name' | 'email'>
  tags?: string[]
  estimatedHours?: number
  createdAt?: string
  updatedAt?: string
}

export interface DocumentItem {
  id: string
  _id?: string
  title?: string
  name: string
  fileName?: string
  description?: string
  fileType?: string
  mimeType?: string
  size?: number
  url?: string
  projectId?: string
  project?: { id: string; name: string }
  uploadedById?: string
  uploadedBy?: Pick<User, 'id' | 'name' | 'email'>
  tags?: string[]
  createdAt?: string
  updatedAt?: string
}

export interface AttendanceRecord {
  id: string
  _id?: string
  userId?: string
  user?: Pick<User, 'id' | 'name' | 'email' | 'department'>
  date?: string
  checkIn?: string
  checkOut?: string
  workingHours?: number
  durationMinutes?: number
  status?: 'Present' | 'Absent' | 'Late' | 'Half Day' | 'Checked In' | string
  notes?: string
  createdAt?: string
  updatedAt?: string
}

export interface AttendanceReportSummary {
  date?: string
  month?: string
  totalEmployees?: number
  presentCount?: number
  absentCount?: number
  lateCount?: number
  averageHours?: number
  records?: AttendanceRecord[]
  [key: string]: unknown
}

export interface NotificationItem {
  id: string
  _id?: string
  title: string
  message: string
  type?: string
  isRead?: boolean
  read?: boolean
  resourceType?: string
  resourceId?: string
  link?: string
  createdAt?: string
}

export interface WorkflowCondition {
  field: string
  operator: string
  value: string
}

export interface WorkflowAction {
  type: string
  config?: Record<string, unknown>
}

export interface Workflow {
  id: string
  _id?: string
  name: string
  description?: string
  isActive?: boolean
  status?: 'active' | 'inactive' | string
  trigger?: {
    type: string
    config?: Record<string, unknown>
  }
  conditions?: WorkflowCondition[]
  actions?: WorkflowAction[]
  executionCount?: number
  lastExecutedAt?: string
  createdAt?: string
  updatedAt?: string
}

export interface WorkflowExecution {
  id: string
  _id?: string
  workflowId?: string
  status: 'pending' | 'running' | 'completed' | 'failed' | string
  startedAt?: string
  completedAt?: string
  durationMs?: number
  triggeredBy?: string
  error?: string
  logs?: Array<{
    timestamp?: string
    level?: string
    message: string
    step?: string
  }>
  input?: Record<string, unknown>
  output?: Record<string, unknown>
  createdAt?: string
}

export interface AnalyticsSummary {
  kpis?: Array<{
    label: string
    value: string | number
    change?: number
    key?: string
  }>
  charts?: Record<string, Array<Record<string, unknown>>>
  summary?: Record<string, string | number>
  [key: string]: unknown
}

export interface ReportResult {
  title?: string
  generatedAt?: string
  summary?: Record<string, string | number>
  rows?: Array<Record<string, unknown>>
  [key: string]: unknown
}

export interface ImportResult {
  total?: number
  imported?: number
  created?: number
  updated?: number
  failed?: number
  duplicates?: Array<Record<string, unknown>>
  errors?: Array<{
    row?: number
    field?: string
    message: string
  }>
  message?: string
  [key: string]: unknown
}

export interface AuditLog {
  id: string
  _id?: string
  action: string
  resource?: string
  resourceType?: string
  resourceId?: string
  actorId?: string
  actor?: Pick<User, 'id' | 'name' | 'email' | 'role'>
  userId?: string
  user?: Pick<User, 'id' | 'name' | 'email'>
  ipAddress?: string
  userAgent?: string
  changes?: Record<string, unknown>
  metadata?: Record<string, unknown>
  createdAt?: string
  timestamp?: string
}

export interface ActivityLog {
  id: string
  _id?: string
  action: string
  description?: string
  resourceType?: string
  resourceId?: string
  actorId?: string
  actor?: Pick<User, 'id' | 'name' | 'email' | 'avatar'>
  user?: Pick<User, 'id' | 'name' | 'email' | 'avatar'>
  createdAt?: string
  timestamp?: string
}

export interface SystemHealth {
  status: 'ok' | 'healthy' | 'degraded' | 'down' | string
  uptime?: number
  timestamp?: string
  version?: string
  environment?: string
  [key: string]: unknown
}

export interface SystemStatus {
  status?: string
  uptime?: number
  memory?: Record<string, number | string>
  cpu?: Record<string, number | string>
  services?: Array<{ name: string; status: string; latencyMs?: number }>
  [key: string]: unknown
}

export interface DatabaseStatus {
  status?: string
  connected?: boolean
  name?: string
  latencyMs?: number
  collections?: number
  [key: string]: unknown
}

export interface SystemLogEntry {
  id?: string
  level?: string
  message: string
  timestamp?: string
  service?: string
  [key: string]: unknown
}
