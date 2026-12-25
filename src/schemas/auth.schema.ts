import { z } from 'zod'

const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/[0-9]/, 'Include at least one number')

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid work email address'),
  password: z.string().min(1, 'Password is required'),
  organizationSlug: z.string().trim().optional(),
})

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required').max(80),
    lastName: z.string().trim().min(1, 'Last name is required').max(80),
    email: z.string().trim().email('Enter a valid work email address'),
    mode: z.enum(['create_org', 'join_org']),
    organizationName: z.string().trim().optional(),
    organizationSlug: z.string().trim().optional(),
    phone: z.string().trim().max(30).optional(),
    designation: z.string().trim().max(100).optional(),
    password: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .refine(
    (v) =>
      v.mode === 'create_org'
        ? Boolean(v.organizationName && v.organizationName.length >= 2)
        : Boolean(v.organizationSlug && v.organizationSlug.length >= 2),
    {
      path: ['organizationName'],
      message: 'Provide an organization name (new workspace) or organization slug (join existing)',
    },
  )

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  organizationSlug: z.string().trim().optional(),
})

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(1, 'Reset token is required'),
    password: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(1, 'Verification token is required'),
})
