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
import { normalizeApiError } from '@/utils/apiError'

type FormValues = z.infer<typeof forgotPasswordSchema>

export function ResendVerificationPage() {
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(forgotPasswordSchema),
  })

  const onSubmit = async (values: FormValues) => {
    setServerError(null)
    setStatusMessage(null)
    try {
      const res = await authService.resendVerification(values.email)
      setStatusMessage(res.message || 'Verification email sent. Please check your inbox.')
    } catch (err) {
      setServerError(normalizeApiError(err).message)
    }
  }

  return (
    <AuthShell
      title="Resend verification email"
      subtitle="Request a fresh verification token for your account"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}
        {statusMessage && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {statusMessage}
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
          Send Verification Email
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
