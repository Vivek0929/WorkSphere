export const ROLES = {
  SUPER_ADMIN: 'Super Admin',
  ORGANIZATION_ADMIN: 'Organization Admin',
  HR_MANAGER: 'HR Manager',
  PROJECT_MANAGER: 'Project Manager',
  DEPARTMENT_MANAGER: 'Department Manager',
  TEAM_LEADER: 'Team Leader',
  EMPLOYEE: 'Employee',
} as const

export type UserRole = (typeof ROLES)[keyof typeof ROLES]

export const ALL_ROLES: UserRole[] = [
  ROLES.SUPER_ADMIN,
  ROLES.ORGANIZATION_ADMIN,
  ROLES.HR_MANAGER,
  ROLES.PROJECT_MANAGER,
  ROLES.DEPARTMENT_MANAGER,
  ROLES.TEAM_LEADER,
  ROLES.EMPLOYEE,
]

export const TASK_STATUSES = [
  'To Do',
  'In Progress',
  'In Review',
  'Completed',
] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]

export const TASK_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'] as const

export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export const PROJECT_STATUSES = [
  'Planning',
  'Active',
  'On Hold',
  'Completed',
  'Cancelled',
] as const

export type ProjectStatus = (typeof PROJECT_STATUSES)[number]
