import { z } from 'zod'
import { ALL_ROLES, PROJECT_STATUSES, TASK_PRIORITIES, TASK_STATUSES } from '@/constants/roles'

export const organizationSchema = z.object({
  name: z.string().trim().min(2, 'Organization name is required'),
  slug: z.string().trim().optional(),
  email: z.string().trim().email('Valid email required').optional().or(z.literal('')),
  phone: z.string().trim().optional(),
  website: z.string().trim().url('Enter a valid URL').optional().or(z.literal('')),
  industry: z.string().trim().optional(),
  address: z.string().trim().optional(),
  description: z.string().trim().optional(),
  status: z.enum(['active', 'inactive', 'suspended']),
})

export const organizationSettingsSchema = z.object({
  timezone: z.string().trim().min(1, 'Timezone is required'),
  workingHoursStart: z.string().trim().min(1, 'Start time is required'),
  workingHoursEnd: z.string().trim().min(1, 'End time is required'),
  attendanceGraceMinutes: z.number().min(0).max(180),
  allowSelfRegistration: z.boolean(),
  requireEmailVerification: z.boolean(),
  notificationsEnabled: z.boolean(),
})

export const employeeSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').optional().or(z.literal('')),
  role: z.enum(ALL_ROLES as [string, ...string[]]),
  departmentId: z.string().optional(),
  jobTitle: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  status: z.enum(['active', 'inactive', 'suspended']),
})

export const departmentSchema = z.object({
  name: z.string().trim().min(2, 'Department name is required'),
  code: z.string().trim().optional(),
  description: z.string().trim().optional(),
  managerId: z.string().optional(),
})

export const projectSchema = z.object({
  name: z.string().trim().min(2, 'Project name is required'),
  code: z.string().trim().optional(),
  description: z.string().trim().optional(),
  status: z.enum(PROJECT_STATUSES as unknown as [string, ...string[]]),
  priority: z.enum(TASK_PRIORITIES as unknown as [string, ...string[]]),
  departmentId: z.string().optional(),
  managerId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  progress: z.number().min(0).max(100).optional(),
})

export const taskSchema = z.object({
  title: z.string().trim().min(2, 'Task title is required'),
  description: z.string().trim().optional(),
  status: z.enum(TASK_STATUSES as unknown as [string, ...string[]]),
  priority: z.enum(TASK_PRIORITIES as unknown as [string, ...string[]]),
  projectId: z.string().optional(),
  assigneeId: z.string().optional(),
  dueDate: z.string().optional(),
  estimatedHours: z.number().min(0).optional(),
})

export const workflowSchema = z.object({
  name: z.string().trim().min(2, 'Workflow name is required'),
  description: z.string().trim().optional(),
  triggerType: z.string().trim().min(1, 'Trigger type is required'),
  triggerConfigJson: z.string().optional(),
  conditions: z.array(
    z.object({
      field: z.string().trim().min(1, 'Field required'),
      operator: z.string().trim().min(1, 'Operator required'),
      value: z.string().trim(),
    }),
  ),
  actions: z
    .array(
      z.object({
        type: z.string().trim().min(1, 'Action type required'),
        configJson: z.string().optional(),
      }),
    )
    .min(1, 'Add at least one action'),
})
