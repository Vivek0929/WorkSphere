import { z } from 'zod'
import {
  ALL_ROLES,
  PROJECT_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  WORKFLOW_ACTION_TYPES,
  WORKFLOW_CONDITION_OPERATORS,
  WORKFLOW_TRIGGER_TYPES,
} from '@/constants/roles'

export const organizationSchema = z.object({
  name: z.string().trim().min(2, 'Organization name is required').max(150),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]+$/, 'Lowercase letters, numbers, and hyphens only')
    .min(2)
    .max(100)
    .optional()
    .or(z.literal('')),
  email: z.string().trim().email('Valid email required').optional().or(z.literal('')),
  phone: z.string().trim().max(30).optional(),
  website: z.string().trim().max(200).optional(),
  industry: z.string().trim().max(100).optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  status: z.enum(['active', 'inactive', 'suspended']),
})

export const organizationSettingsSchema = z.object({
  timezone: z.string().trim().min(1, 'Timezone is required').max(60),
  workingHoursStart: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be HH:MM'),
  workingHoursEnd: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must be HH:MM'),
  workingDays: z.array(z.number().int().min(0).max(6)).min(1, 'Select at least one working day'),
  lateGraceMinutes: z.number().int().min(0).max(180),
  halfDayMinutes: z.number().int().min(0).max(720),
  currency: z.string().trim().length(3, 'Use 3-letter ISO currency (e.g. USD)'),
  dateFormat: z.string().trim().min(1).max(30),
  allowSelfRegistration: z.boolean(),
  notificationsEmail: z.boolean(),
  notificationsInApp: z.boolean(),
  featureAttendance: z.boolean(),
  featureWorkflows: z.boolean(),
  featureDocuments: z.boolean(),
  maxUsers: z.number().int().min(0),
})

export const employeeCreateSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
  email: z.string().trim().email('Valid email is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Za-z]/, 'Include at least one letter')
    .regex(/[0-9]/, 'Include at least one number'),
  role: z.enum(ALL_ROLES as [string, ...string[]]),
  department: z.string().optional(),
  designation: z.string().trim().max(120).optional(),
  employeeId: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(30).optional(),
  status: z.enum(['active', 'inactive', 'suspended']),
})

export const employeeEditSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
  email: z.string().trim().email('Valid email is required'),
  department: z.string().optional(),
  designation: z.string().trim().max(120).optional(),
  employeeId: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(30).optional(),
})

export const departmentSchema = z.object({
  name: z.string().trim().min(2, 'Department name is required').max(120),
  code: z.string().trim().min(1, 'Department code is required').max(20),
  description: z.string().trim().max(1000).optional(),
  manager: z.string().optional(),
  location: z.string().trim().max(150).optional(),
  budget: z.number().min(0).optional(),
  status: z.enum(['active', 'inactive']).optional(),
})

export const projectSchema = z.object({
  name: z.string().trim().min(2, 'Project name is required').max(150),
  code: z.string().trim().min(2, 'Project code is required (min 2 chars)').max(30),
  description: z.string().trim().max(3000).optional(),
  status: z.enum(PROJECT_STATUSES as unknown as [string, ...string[]]),
  priority: z.enum(TASK_PRIORITIES as unknown as [string, ...string[]]),
  department: z.string().optional(),
  manager: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  budget: z.number().min(0).optional(),
  progress: z.number().min(0).max(100).optional(),
})

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200),
  description: z.string().trim().max(5000).optional(),
  status: z.enum(TASK_STATUSES as unknown as [string, ...string[]]),
  priority: z.enum(TASK_PRIORITIES as unknown as [string, ...string[]]),
  project: z.string().optional(),
  assignee: z.string().optional(),
  dueDate: z.string().optional(),
  estimatedHours: z.number().min(0).optional(),
  loggedHours: z.number().min(0).optional(),
})

export const workflowSchema = z.object({
  name: z.string().trim().min(2, 'Workflow name is required').max(150),
  description: z.string().trim().max(2000).optional(),
  triggerType: z.enum(WORKFLOW_TRIGGER_TYPES as unknown as [string, ...string[]]),
  triggerConfigJson: z.string().optional(),
  conditions: z.array(
    z.object({
      field: z.string().trim().min(1, 'Field required').max(100),
      operator: z.enum(WORKFLOW_CONDITION_OPERATORS as unknown as [string, ...string[]]),
      value: z.string().trim(),
    }),
  ),
  actions: z
    .array(
      z.object({
        type: z.enum(WORKFLOW_ACTION_TYPES as unknown as [string, ...string[]]),
        configJson: z.string().optional(),
        stopOnError: z.boolean().optional(),
      }),
    )
    .min(1, 'Add at least one action'),
})
