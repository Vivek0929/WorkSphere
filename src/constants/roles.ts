export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ORG_ADMIN: 'org_admin',
  ORGANIZATION_ADMIN: 'org_admin',
  HR_MANAGER: 'hr_manager',
  PROJECT_MANAGER: 'project_manager',
  DEPARTMENT_MANAGER: 'department_manager',
  TEAM_LEADER: 'team_leader',
  EMPLOYEE: 'employee',
} as const

export type UserRole =
  | 'super_admin'
  | 'org_admin'
  | 'hr_manager'
  | 'project_manager'
  | 'department_manager'
  | 'team_leader'
  | 'employee'

export const ALL_ROLES: UserRole[] = [
  ROLES.SUPER_ADMIN,
  ROLES.ORG_ADMIN,
  ROLES.HR_MANAGER,
  ROLES.PROJECT_MANAGER,
  ROLES.DEPARTMENT_MANAGER,
  ROLES.TEAM_LEADER,
  ROLES.EMPLOYEE,
]

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  org_admin: 'Organization Admin',
  hr_manager: 'HR Manager',
  project_manager: 'Project Manager',
  department_manager: 'Department Manager',
  team_leader: 'Team Leader',
  employee: 'Employee',
}

export function getRoleLabel(role?: string): string {
  if (!role) return 'Member'
  return ROLE_LABELS[role as UserRole] || role
}

export const TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'done'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  in_review: 'In Review',
  done: 'Done',
}

export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

export const PROJECT_STATUSES = [
  'planning',
  'active',
  'on_hold',
  'completed',
  'cancelled',
] as const
export type ProjectStatus = (typeof PROJECT_STATUSES)[number]

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: 'Planning',
  active: 'Active',
  on_hold: 'On Hold',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const ATTENDANCE_STATUSES = [
  'present',
  'late',
  'half_day',
  'absent',
  'on_leave',
] as const
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number]

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: 'Present',
  late: 'Late',
  half_day: 'Half Day',
  absent: 'Absent',
  on_leave: 'On Leave',
}

export const DOCUMENT_CATEGORIES = [
  'general',
  'contract',
  'invoice',
  'report',
  'specification',
  'image',
  'other',
] as const

export const DOCUMENT_VISIBILITIES = ['organization', 'project', 'private'] as const

export const NOTIFICATION_TYPES = [
  'info',
  'success',
  'warning',
  'error',
  'task',
  'project',
  'attendance',
  'workflow',
  'system',
] as const

export const NOTIFICATION_PRIORITIES = ['low', 'normal', 'high'] as const

export const WORKFLOW_TRIGGER_TYPES = [
  'task.created',
  'task.assigned',
  'task.status_changed',
  'task.completed',
  'task.overdue',
  'project.created',
  'project.status_changed',
  'project.completed',
  'project.member_added',
  'attendance.checked_in',
  'attendance.checked_out',
  'user.created',
  'document.uploaded',
  'manual',
  'scheduled',
] as const

export const WORKFLOW_ACTION_TYPES = [
  'send_notification',
  'send_email',
  'assign_task',
  'update_task_status',
  'update_task_priority',
  'update_project_status',
  'log_activity',
] as const

export const WORKFLOW_CONDITION_OPERATORS = [
  'eq',
  'ne',
  'gt',
  'gte',
  'lt',
  'lte',
  'in',
  'contains',
  'exists',
] as const
