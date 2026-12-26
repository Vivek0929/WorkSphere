import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AuthShell } from './AuthShell'
import { forgotPasswordSchema } from '@/schemas/auth.schema'
import { authService } from '@/services/auth.service'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { applyServerErrors } from '@/utils/formErrors'

type FormValues = z.infer<typeof forgotPasswordSchema>

export function ForgotPasswordPage() {
  const [sentMessage, setSentMessage] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
  })

  const onSubmit = async (values: FormValues) => {
    setServerError(null)
    setSentMessage(null)
    try {
      const res = await authService.forgotPassword(values.email)
      setSentMessage(
        res.message || 'If an account matches that email, a password reset link has been sent.',
      )
    } catch (err) {
      const result = applyServerErrors(err, setError, ['email', 'organizationSlug'])
      setServerError(result.messages.length > 0 ? result.messages.join(' ') : null)
    }
  }

  return (
    <AuthShell
      title="Forgot your password?"
      subtitle="Enter your email to receive a password reset token"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}
        {sentMessage && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {sentMessage}
          </div>
        )}

        <Input
          label="Email Address"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Send reset link
        </Button>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <Link to="/login" className="hover:text-indigo-600">
            Back to sign in
          </Link>
          <Link to="/reset-password" className="font-medium text-indigo-600 hover:text-indigo-700">
            Have a reset token?
          </Link>
        </div>
      </form>
    </AuthShell>
  )
}
