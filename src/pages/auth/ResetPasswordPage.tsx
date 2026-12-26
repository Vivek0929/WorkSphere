import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AuthShell } from './AuthShell'
import { resetPasswordSchema } from '@/schemas/auth.schema'
import { authService } from '@/services/auth.service'
import { useToast } from '@/context/ToastContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { applyServerErrors } from '@/utils/formErrors'

type FormValues = z.infer<typeof resetPasswordSchema>

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: searchParams.get('token') || '',
      password: '',
      confirmPassword: '',
    },
    mode: 'onTouched',
  })

  const onSubmit = async (values: FormValues) => {
    setServerError(null)
    try {
      await authService.resetPassword({ token: values.token, password: values.password })
      toast.success('Password reset', 'You can now sign in with your new password.')
      navigate('/login', { replace: true })
    } catch (err) {
      const result = applyServerErrors(err, setError, ['token', 'password', 'confirmPassword'])
      setServerError(result.messages.length > 0 ? result.messages.join(' ') : null)
    }
  }

  return (
    <AuthShell title="Reset password" subtitle="Set a new password for your account">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}

        <Input
          label="Reset Token"
          placeholder="Paste reset token"
          error={errors.token?.message}
          {...register('token')}
        />

        <Input
          label="New Password"
          type="password"
          autoComplete="new-password"
          placeholder="Minimum 8 characters"
          error={errors.password?.message}
          {...register('password')}
        />

        <Input
          label="Confirm Password"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Reset password
        </Button>

        <p className="text-center text-xs text-slate-500">
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Return to sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  )
}
