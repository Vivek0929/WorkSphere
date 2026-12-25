import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AuthShell } from './AuthShell'
import { verifyEmailSchema } from '@/schemas/auth.schema'
import { authService } from '@/services/auth.service'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { normalizeApiError } from '@/utils/apiError'

type FormValues = z.infer<typeof verifyEmailSchema>

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams()
  const initialToken = searchParams.get('token') || ''
  const [verifiedMessage, setVerifiedMessage] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(verifyEmailSchema),
    defaultValues: { token: initialToken },
  })

  const onSubmit = async (values: FormValues) => {
    setServerError(null)
    setVerifiedMessage(null)
    try {
      const res = await authService.verifyEmail(values.token)
      setVerifiedMessage(res.message || 'Your email address has been verified.')
    } catch (err) {
      setServerError(normalizeApiError(err).message)
    }
  }

  useEffect(() => {
    if (!initialToken) return
    let active = true
    authService
      .verifyEmail(initialToken)
      .then((res) => {
        if (active) {
          setVerifiedMessage(res.message || 'Your email address has been verified.')
        }
      })
      .catch((err) => {
        if (active) {
          setServerError(normalizeApiError(err).message)
        }
      })
    return () => {
      active = false
    }
  }, [initialToken])

  return (
    <AuthShell
      title="Email verification"
      subtitle="Confirm your email address to activate your WorkSphere account"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {serverError && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}
        {verifiedMessage && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {verifiedMessage}
          </div>
        )}

        <Input
          label="Verification Token"
          placeholder="Paste verification token"
          error={errors.token?.message}
          {...register('token')}
        />

        <Button type="submit" className="w-full" isLoading={isSubmitting}>
          Verify Email
        </Button>

        <div className="flex items-center justify-between text-xs text-slate-500">
          <Link to="/resend-verification" className="hover:text-indigo-600">
            Resend email
          </Link>
          <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-700">
            Back to sign in
          </Link>
        </div>
      </form>
    </AuthShell>
  )
}
