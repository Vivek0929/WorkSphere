import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { z } from 'zod'
import { AuthShell } from './AuthShell'
import { registerSchema } from '@/schemas/auth.schema'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { applyServerErrors } from '@/utils/formErrors'

type RegisterFormValues = z.infer<typeof registerSchema>

export function RegisterPage() {
  const { register: registerAccount } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      mode: 'create_org',
    },
    mode: 'onTouched',
  })

  const mode = watch('mode')

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null)
    try {
      const res = await registerAccount({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        password: values.password,
        organizationName:
          values.mode === 'create_org' ? values.organizationName || undefined : undefined,
        organizationSlug:
          values.mode === 'join_org' ? values.organizationSlug || undefined : undefined,
        phone: values.phone || undefined,
        designation: values.designation || undefined,
      })
      toast.success('Account created', res.message || 'Welcome to WorkSphere.')
      if (res.user) {
        navigate('/dashboard', { replace: true })
      } else {
        navigate('/verify-email', { replace: true })
      }
    } catch (err) {
      const result = applyServerErrors(err, setError, [
        'firstName',
        'lastName',
        'email',
        'password',
        'confirmPassword',
        'organizationName',
        'organizationSlug',
        'phone',
        'designation',
      ])
      setServerError(result.messages.length > 0 ? result.messages.join(' ') : null)
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Create a new organization workspace or join an existing one"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="First Name"
            autoComplete="given-name"
            placeholder="Jane"
            error={errors.firstName?.message}
            {...register('firstName')}
          />
          <Input
            label="Last Name"
            autoComplete="family-name"
            placeholder="Doe"
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </div>

        <Input
          label="Work Email"
          type="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="jane@company.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-slate-700">Workspace Setup</legend>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
              <input type="radio" value="create_org" {...register('mode')} />
              <span>Create Organization</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
              <input type="radio" value="join_org" {...register('mode')} />
              <span>Join Existing</span>
            </label>
          </div>
        </fieldset>

        {mode === 'create_org' ? (
          <Input
            label="Organization Name"
            autoComplete="organization"
            placeholder="Acme Corp"
            error={errors.organizationName?.message}
            {...register('organizationName')}
          />
        ) : (
          <Input
            label="Organization Slug"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="acme-corp"
            hint="Requires self-registration enabled on the target organization."
            error={errors.organizationName?.message || errors.organizationSlug?.message}
            {...register('organizationSlug')}
          />
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Designation (optional)"
            placeholder="Operations Lead"
            {...register('designation')}
          />
          <Input
            label="Phone (optional)"
            type="tel"
            autoComplete="tel"
            placeholder="+1 555 0100"
            {...register('phone')}
          />
        </div>

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Min 8 chars with letter & number"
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

        <Input
          label="Confirm Password"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="••••••••"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Create account
        </Button>

        <p className="text-center text-xs text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
