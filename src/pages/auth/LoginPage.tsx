import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { z } from 'zod'
import { AuthShell } from './AuthShell'
import { loginSchema } from '@/schemas/auth.schema'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { normalizeApiError } from '@/utils/apiError'
import { applyServerErrors } from '@/utils/formErrors'

type LoginFormValues = z.infer<typeof loginSchema>

export function LoginPage() {
  const { login, sessionExpired } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [showOrgSlug, setShowOrgSlug] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard'

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
  })

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null)
    try {
      const user = await login({
        email: values.email,
        password: values.password,
        organizationSlug: values.organizationSlug || undefined,
      })
      toast.success('Welcome back', `Signed in as ${user.name}`)
      navigate(from, { replace: true })
    } catch (err) {
      const apiErr = normalizeApiError(err)
      const result = applyServerErrors(err, setError, ['email', 'password', 'organizationSlug'])
      if (
        apiErr.code === 'MULTIPLE_ORGANIZATIONS' ||
        apiErr.message.toLowerCase().includes('multiple organization')
      ) {
        setShowOrgSlug(true)
      }
      if (result.messages.length > 0) {
        setServerError(result.messages.join(' '))
      } else {
        setServerError(null)
      }
    }
  }

  return (
    <AuthShell
      title="Sign in to WorkSphere"
      subtitle="Enterprise Resource & Workflow Management"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}
        {!serverError && sessionExpired && (
          <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
            Your session has expired. Please sign in again.
          </div>
        )}

        <Input
          label="Work Email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@company.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="••••••••"
            error={errors.password?.message}
            className="pr-10"
            {...register('password')}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-pressed={showPassword}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute top-[30px] right-2.5 rounded p-1 text-slate-400 hover:text-slate-600"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>

        {showOrgSlug ? (
          <Input
            label="Organization Slug"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="e.g. acme-corp"
            hint="Required if your email belongs to multiple organizations."
            error={errors.organizationSlug?.message}
            {...register('organizationSlug')}
          />
        ) : (
          <button
            type="button"
            onClick={() => setShowOrgSlug(true)}
            className="text-xs text-slate-500 hover:text-indigo-600"
          >
            Sign in to a specific organization slug
          </button>
        )}

        <div className="flex items-center justify-between text-xs">
          <Link to="/verify-email" className="text-slate-500 hover:text-indigo-600">
            Verify email token
          </Link>
          <Link to="/forgot-password" className="font-medium text-indigo-600 hover:text-indigo-700">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Sign in
        </Button>

        <p className="text-center text-xs text-slate-500">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Create workspace account
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
