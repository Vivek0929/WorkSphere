import type { ProjectStatus, TaskPriority, TaskStatus, UserRole } from '@/constants/roles'

export interface OrganizationRef {
  id: string
  _id?: string
  name: string
  slug?: string
  status?: string
  settings?: OrganizationSettings
}

export interface User {
  id: string
  _id?: string
  name: string
  fullName?: string
  firstName: string
  lastName: string
  email: string
  role: UserRole | string
  roleLabel?: string
  permissions?: string[]
  status?: 'active' | 'inactive' | 'suspended' | string
  isActive?: boolean
  isEmailVerified?: boolean
  avatar?: string
  avatarUrl?: string
  phone?: string
  designation?: string
  jobTitle?: string
  employeeId?: string
  dateOfJoining?: string
  dateOfBirth?: string
  gender?: 'male' | 'female' | 'other' | ''
  address?: string
  departmentId?: string
  department?: { id?: string; _id?: string; name: string; code?: string } | string | null
  manager?: { id?: string; _id?: string; name?: string; firstName?: string; lastName?: string; email?: string; designation?: string } | string | null
  organizationId?: string
  organization?: OrganizationRef | null
  organizations?: OrganizationRef[]
  preferences?: {
    theme?: 'light' | 'dark' | 'system'
    emailNotifications?: boolean
    inAppNotifications?: boolean
    language?: string
  }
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
  organizationId?: string
  organizationSlug?: string
}

export interface RegisterPayload {
  firstName: string
  lastName: string
  email: string
  password: string
  organizationName?: string
  organizationId?: string
  organizationSlug?: string
  phone?: string
  designation?: string
}

export interface Organization {
  id: string
  _id?: string
  name: string
  slug?: string
  email?: string
  phone?: string
  website?: string
  logoUrl?: string
  address?: string
  city?: string
  state?: string
  country?: string
  postalCode?: string
  industry?: string
  status?: 'active' | 'inactive' | 'suspended' | string
  settings?: OrganizationSettings
  stats?: {
    users?: number
    departments?: number
    projects?: number
  }
  employeeCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface OrganizationSettings {
  organizationId?: string
  timezone?: string
  workingHours?: {
    start?: string
    end?: string
  }
  workingDays?: number[]
  lateGraceMinutes?: number
  halfDayMinutes?: number
  currency?: string
  dateFormat?: string
  allowSelfRegistration?: boolean
  notifications?: {
    email?: boolean
    inApp?: boolean
  }
  features?: {
    attendance?: boolean
    workflows?: boolean
    documents?: boolean
  }
  maxUsers?: number
  [key: string]: unknown
}

export interface Department {
  id: string
  _id?: string
  name: string
  code: string
  description?: string
  organization?: string
  managerId?: string
  manager?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email' | 'designation' | 'avatar'> | null
  parentDepartment?: { id?: string; _id?: string; name: string; code?: string } | string | null
  location?: string
  budget?: number
  employeeCount?: number
  projectCount?: number
  stats?: {
    employees?: number
    projects?: number
    tasks?: number
  }
  status?: 'active' | 'inactive' | string
  createdAt?: string
  updatedAt?: string
}

export interface DepartmentStatistics {
  departmentId?: string
  departmentName?: string
  employees?: {
    total: number
    byRole?: Record<string, number>
    byStatus?: Record<string, number>
  }
  projects?: {
    total: number
    byStatus?: Record<string, number>
    averageProgress?: number
    totalBudget?: number
  }
  tasks?: {
    total: number
    byStatus?: Record<string, number>
    completionRate?: number
  }
  attendanceToday?: {
    date?: string
    byStatus?: Record<string, number>
    present?: number
  }
  [key: string]: unknown
}

export interface ProjectMember {
  id?: string
  _id?: string
  userId?: string
  user?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email' | 'role' | 'designation' | 'avatar'>
  name?: string
  firstName?: string
  lastName?: string
  email?: string
  role?: string
  designation?: string
  status?: string
  joinedAt?: string
}

export interface Project {
  id: string
  _id?: string
  name: string
  code: string
  description?: string
  status: ProjectStatus | string
  priority?: TaskPriority | string
  progress?: number
  startDate?: string
  endDate?: string
  budget?: number
  tags?: string[]
  isArchived?: boolean
  organization?: string
  department?: { id?: string; _id?: string; name: string; code?: string } | string | null
  manager?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email' | 'designation' | 'avatar'> | null
  members?: Array<ProjectMember | User>
  memberCount?: number
  taskCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface TaskComment {
  id: string
  _id?: string
  task?: string
  content: string
  author?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email' | 'role' | 'avatar'>
  isEdited?: boolean
  editedAt?: string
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
  startDate?: string
  dueDate?: string
  completedAt?: string
  isOverdue?: boolean
  project?: { id?: string; _id?: string; name: string; code?: string; status?: string } | string
  assignee?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email' | 'designation' | 'avatar'> | null
  reporter?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email'> | null
  department?: { id?: string; _id?: string; name: string; code?: string } | string | null
  tags?: string[]
  estimatedHours?: number
  loggedHours?: number
  commentCount?: number
  createdAt?: string
  updatedAt?: string
}

export interface DocumentItem {
  id: string
  _id?: string
  title: string
  originalName: string
  storedName?: string
  description?: string
  mimeType: string
  size: number
  category?: 'general' | 'contract' | 'invoice' | 'report' | 'specification' | 'image' | 'other' | string
  visibility?: 'organization' | 'project' | 'private' | string
  status?: 'active' | 'archived' | string
  version?: number
  downloadCount?: number
  project?: { id?: string; _id?: string; name: string; code?: string; status?: string } | string | null
  task?: { id?: string; _id?: string; title: string; status?: string } | string | null
  uploadedBy?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email' | 'designation'> | null
  createdAt?: string
  updatedAt?: string
}

export interface AttendanceRecord {
  id: string
  _id?: string
  user?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email' | 'designation' | 'department'>
  date?: string
  dateKey?: string
  checkIn?: string
  checkOut?: string
  workedMinutes?: number
  overtimeMinutes?: number
  lateMinutes?: number
  status?: 'present' | 'late' | 'half_day' | 'absent' | 'on_leave' | string
  location?: string
  notes?: string
  isRegularized?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface AttendanceDailyReport {
  date: string
  summary: {
    totalRecords: number
    present: number
    late: number
    halfDay: number
    absent: number
    onLeave: number
    totalWorkedMinutes: number
    averageWorkedMinutes: number
    totalWorkedHours: number
  }
  records: AttendanceRecord[]
}

export interface AttendanceMonthlyReport {
  period: {
    label: string
    startDate: string
    endDate: string
  }
  summary: {
    employees: number
    totalDays: number
    presentDays: number
    lateDays: number
    halfDays: number
    absentDays: number
    onLeaveDays: number
    totalWorkedMinutes: number
    totalOvertimeMinutes: number
    totalWorkedHours: number
    totalOvertimeHours: number
  }
  employees: Array<{
    userId: string
    firstName?: string
    lastName?: string
    email?: string
    designation?: string
    totalDays: number
    presentDays: number
    lateDays: number
    halfDays: number
    absentDays: number
    onLeaveDays: number
    totalWorkedHours: number
    totalOvertimeHours: number
  }>
}

export interface NotificationItem {
  id: string
  _id?: string
  title: string
  message: string
  type?: string
  priority?: string
  isRead?: boolean
  readAt?: string
  relatedModel?: string | null
  relatedId?: string | null
  actionUrl?: string
  sender?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email'> | null
  recipient?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email'> | string
  createdAt?: string
}

export interface WorkflowCondition {
  field: string
  operator: string
  value: unknown
}

export interface WorkflowAction {
  type: string
  order?: number
  config?: Record<string, unknown>
  stopOnError?: boolean
}

export interface Workflow {
  id: string
  _id?: string
  name: string
  description?: string
  status?: 'draft' | 'active' | 'inactive' | string
  trigger: {
    type: string
    conditions?: WorkflowCondition[]
    config?: Record<string, unknown>
  }
  actions: WorkflowAction[]
  executionCount?: number
  successCount?: number
  failureCount?: number
  lastExecutedAt?: string
  lastExecutionStatus?: string
  createdBy?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email'> | null
  createdAt?: string
  updatedAt?: string
}

export interface WorkflowExecutionStep {
  actionType: string
  order: number
  status: 'pending' | 'success' | 'failed' | 'skipped' | string
  message?: string
  result?: unknown
  startedAt?: string
  completedAt?: string
}

export interface WorkflowExecution {
  id: string
  _id?: string
  workflow?: { id?: string; _id?: string; name?: string; status?: string; trigger?: { type: string } } | string
  triggerType?: string
  triggeredBy?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email'> | string | null
  entityType?: string | null
  entityId?: string | null
  status: 'pending' | 'running' | 'success' | 'failed' | 'partial' | string
  startedAt?: string
  completedAt?: string
  durationMs?: number
  error?: string
  steps?: WorkflowExecutionStep[]
  input?: Record<string, unknown>
  createdAt?: string
}

export interface DashboardAnalytics {
  organizationId: string | null
  generatedAt: string
  employees: {
    total: number
    active: number
    inactive: number
    suspended: number
    byStatus: Record<string, number>
    byRole: Record<string, number>
  }
  departments: { total: number }
  projects: {
    total: number
    byStatus: Record<string, number>
    averageProgress: number
    totalBudget: number
  }
  tasks: {
    total: number
    byStatus: Record<string, number>
    completed: number
    overdue: number
    upcomingDeadlines: number
    completionRate: number
  }
  attendanceToday: {
    date: string
    byStatus: Record<string, number>
    totalRecords: number
    totalWorkedHours: number
  }
  workflows: {
    total: number
    active: number
    byStatus: Record<string, number>
  }
  recentActivity: ActivityLog[]
}

export type AnalyticsResponse = Record<string, unknown>

export interface ReportResult {
  title: string
  generatedAt: string
  filters?: Record<string, unknown>
  period?: { startDate?: string; endDate?: string }
  summary: Record<string, unknown>
  records: Array<Record<string, unknown>>
  meta?: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface ImportResult {
  entity?: string
  totalRows?: number
  created?: number
  skipped?: number
  failed?: number
  errors?: Array<{
    row?: number
    message: string
  }>
}

export interface AuditLog {
  id: string
  _id?: string
  action: string
  resource?: string
  resourceId?: string
  method?: string
  path?: string
  statusCode?: number
  success?: boolean
  message?: string
  user?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email' | 'role'> | null
  userEmail?: string
  userRole?: string
  ipAddress?: string
  userAgent?: string
  changes?: Record<string, unknown> | null
  createdAt?: string
}

export interface ActivityLog {
  id: string
  _id?: string
  action: string
  description?: string
  entityType?: string
  entityId?: string
  metadata?: Record<string, unknown>
  user?: Pick<User, 'id' | '_id' | 'name' | 'firstName' | 'lastName' | 'email' | 'role' | 'avatar'> | null
  createdAt?: string
}

export interface SystemHealth {
  status: 'healthy' | 'unhealthy' | string
  uptimeSeconds?: number
  database?: string
  timestamp?: string
}

export interface SystemStatus {
  application?: {
    name?: string
    version?: string
    environment?: string
    nodeVersion?: string
    startedAt?: string
    uptimeSeconds?: number
    pid?: number
    platform?: string
    hostname?: string
  }
  database?: {
    connected?: boolean
    state?: number
    name?: string | null
    latencyMs?: number | null
  }
  memory?: {
    rssMb?: number
    heapUsedMb?: number
    heapTotalMb?: number
  }
  system?: {
    cpus?: number
    totalMemoryMb?: number
    freeMemoryMb?: number
    loadAverage?: number[]
  }
  cron?: {
    enabled?: boolean
  }
}

export interface DatabaseStatus {
  connected: boolean
  readyState: number
  databaseName?: string | null
  host?: string | null
  latencyMs?: number | null
  collections?: string[]
  transactionSupport?: boolean
}

export interface SystemLogsResponse {
  level: 'app' | 'error' | 'emails' | string
  file: string
  date: string
  count: number
  entries: Array<{
    level?: string
    message?: string
    timestamp?: string
    raw?: string
    [key: string]: unknown
  }>
}
